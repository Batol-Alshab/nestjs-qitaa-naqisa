
import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

import { CreateRequestDto } from './dto/create-request.dto.js';
import { CustomRequest } from './entities/custom-request.entity.js';
import { RequestStatusHistory } from './entities/request-status-history.entity.js';
import { User } from '../../users/entities/user.entity.js';

import { CustomRequestStatus } from '../../common/enums/custom-request-status.enum.js';


import { unlink } from 'node:fs/promises';

import { RequestAttachmentType } from '../../common/enums/request-attachment-type.enum.js';
import { RequestAttachment } from './entities/request-attachment.entity.js';
import { UserRole } from '../../common/enums/user-role.enum.js';
import { resolve, basename } from 'node:path';
import { access } from 'node:fs/promises';
import { AddMeasurementsDto } from './dto/add-measurements.dto.js';
import { RequestMeasurement } from './entities/request-measurement.entity.js';
import { UpdateRequestStatusDto } from './dto/update-request-status.dto.js';

@Injectable()
export class RequestsService {
  constructor(private readonly dataSource: DataSource) {}

  async create(dto: CreateRequestDto, customerId: number) {
    return this.dataSource.transaction(async (manager) => {
      const userRepository = manager.getRepository(User);
      const requestRepository = manager.getRepository(CustomRequest);
      const historyRepository = manager.getRepository(RequestStatusHistory);

      // 1. Verify customer
      const customer = await userRepository.findOne({
        where: {
          id: customerId,
          isActive: true,
        },
      });

      if (!customer || customer.role !== UserRole.CUSTOMER) {
        throw new ForbiddenException(
          'Only active customers can create manufacturing requests.',
        );
      }

      // 2. Create request
      const request = requestRepository.create({
        title: dto.title,
        description: dto.description,
        status: CustomRequestStatus.PENDING,
        adminNotes: null,
        customer,
      });

      const savedRequest = await requestRepository.save(request);

      // 3. Record initial status history
      const history = historyRepository.create({
        oldStatus: null,
        newStatus: CustomRequestStatus.PENDING,
        note: 'Manufacturing request created.',
        request: savedRequest,
        changedBy: customer,
      });

      await historyRepository.save(history);

      return {
        message: 'Manufacturing request created successfully.',
        request: savedRequest,
      };
    });
  }

  async addAttachments(
  requestId: number,
  files: Express.Multer.File[],
  customerId: number,
) {
  if (!files || files.length === 0) {
    throw new BadRequestException('Please upload at least one image.');
  }

  try {
    return await this.dataSource.transaction(async (manager) => {
      const requestRepository = manager.getRepository(CustomRequest);
      const attachmentRepository = manager.getRepository(RequestAttachment);

      // 1. Find request and verify ownership
      const request = await requestRepository.findOne({
        where: {
          id: requestId,
          customer: { id: customerId },
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!request) {
        throw new NotFoundException('Manufacturing request not found.');
      }

      // 2. Allow uploads only before quotation is sent
      const allowedStatuses = [
        CustomRequestStatus.PENDING,
        CustomRequestStatus.UNDER_REVIEW,
      ];

      if (!allowedStatuses.includes(request.status)) {
        throw new BadRequestException(
          'Images cannot be uploaded at this stage of the request.',
        );
      }

      // 3. Enforce maximum of 5 images per request
      const existingAttachments = await attachmentRepository.count({
        where: {
          request: { id: requestId },
          fileType: RequestAttachmentType.CUSTOMER_UPLOAD,
        },
      });

      if (existingAttachments + files.length > 5) {
        throw new BadRequestException(
          'A request can have a maximum of 5 images.',
        );
      }

      // 4. Save attachment records
      const attachments = files.map((file) =>
        attachmentRepository.create({
          fileUrl: `uploads/requests/${file.filename}`,
          fileType: RequestAttachmentType.CUSTOMER_UPLOAD,
          description: null,
          request,
        }),
      );

      const savedAttachments = await attachmentRepository.save(attachments);

      return {
        message: 'Images uploaded successfully.',
        attachments: savedAttachments,
      };
    });
  } catch (error) {
    // Remove uploaded files if database operation fails
    await Promise.all(
      files.map((file) =>
        unlink(resolve(file.path)).catch(() => undefined),
      ),
    );

    throw error;
  }
}

async getAttachments(
  requestId: number,
  userId: number,
  userRole: UserRole,
) {
  const requestRepository = this.dataSource.getRepository(CustomRequest);
  const attachmentRepository = this.dataSource.getRepository(RequestAttachment);

  const request = await requestRepository.findOne({
    where: { id: requestId },
    relations: { customer: true },
  });

  if (!request) {
    throw new NotFoundException('Manufacturing request not found.');
  }

  if (
    userRole !== UserRole.ADMIN &&
    request.customer.id !== userId
  ) {
    throw new NotFoundException('Manufacturing request not found.');
  }

  const attachments = await attachmentRepository.find({
    where: { request: { id: requestId } },
    order: { createdAt: 'ASC' },
  });

  return {
    requestId,
    total: attachments.length,
    attachments,
  };
}

async getAttachmentFile(
  requestId: number,
  attachmentId: number,
  userId: number,
  userRole: UserRole,
) {
  const attachmentRepository = this.dataSource.getRepository(RequestAttachment);

  const attachment = await attachmentRepository.findOne({
    where: {
      id: attachmentId,
      request: { id: requestId },
    },
    relations: {
      request: {
        customer: true,
      },
    },
  });

  if (!attachment) {
    throw new NotFoundException('Attachment not found.');
  }

  if (
    userRole !== UserRole.ADMIN &&
    attachment.request.customer.id !== userId
  ) {
    throw new NotFoundException('Attachment not found.');
  }

  const filename = basename(attachment.fileUrl);
  const filePath = resolve(
    process.cwd(),
    'uploads',
    'requests',
    filename,
  );

  const mimeTypes: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
  };

  const extension = filename.substring(filename.lastIndexOf('.')).toLowerCase();
  const mimeType = mimeTypes[extension];

  if (!mimeType) {
    throw new BadRequestException('Unsupported attachment format.');
  }

  try {
    await access(filePath);
  } catch {
    throw new NotFoundException('Attachment file not found on server.');
  }

  return { filePath, mimeType };
}

async addMeasurements(
  requestId: number,
  userId: number,
  dto: AddMeasurementsDto,
) {
  return this.dataSource.transaction(async (manager) => {
    const requestRepository = manager.getRepository(CustomRequest);
    const measurementRepository =
      manager.getRepository(RequestMeasurement);

    // التأكد من أن الطلب موجود ويخص العميل الحالي
    const request = await requestRepository.findOne({
      where: {
        id: requestId,
        customer: { id: userId },
      },
    });

    if (!request) {
      throw new NotFoundException(
        'Manufacturing request not found.',
      );
    }

    // السماح بإضافة القياسات قبل إرسال الطلب لمرحلة التسعير
    const allowedStatuses = [
      CustomRequestStatus.PENDING,
      CustomRequestStatus.UNDER_REVIEW,
    ];

    if (!allowedStatuses.includes(request.status)) {
      throw new BadRequestException(
        'Measurements cannot be added at this stage.',
      );
    }

    const measurements = dto.measurements.map((item) =>
      measurementRepository.create({
        name: item.name,
        value: item.value,
        unit: item.unit,
        request,
      }),
    );

    const savedMeasurements =
      await measurementRepository.save(measurements);

    return {
      message: 'Measurements added successfully.',
      total: savedMeasurements.length,
      measurements: savedMeasurements,
    };
  });
}

async getMyRequests(customerId: number) {
  const requestRepository = this.dataSource.getRepository(CustomRequest);

  const requests = await requestRepository.find({
    where: {
      customer: { id: customerId },
    },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
    order: {
      createdAt: 'DESC',
    },
  });

  return {
    total: requests.length,
    requests,
  };
}

async getRequestById(
  requestId: number,
  userId: number,
  userRole: UserRole,
) {
  const requestRepository = this.dataSource.getRepository(CustomRequest);

  const request = await requestRepository.findOne({
    where: { id: requestId },
    relations: {
      customer: true,
      attachments: true,
      measurements: true,
      statusHistory: {
        changedBy: true,
      },
      quotations: {
        createdBy: true,
      },
    },
    order: {
      statusHistory: {
        createdAt: 'ASC',
      },
      quotations: {
        version: 'DESC',
      },
    },
  });

  if (!request) {
    throw new NotFoundException('Manufacturing request not found.');
  }

  // العميل يستطيع مشاهدة طلباته فقط، بينما Admin يستطيع مشاهدة الجميع
  if (
    userRole !== UserRole.ADMIN &&
    request.customer.id !== userId
  ) {
    throw new NotFoundException('Manufacturing request not found.');
  }

  return request;
}

async getAllRequests() {
  const requestRepository =
    this.dataSource.getRepository(CustomRequest);

  const [requests, total] = await requestRepository.findAndCount({
    relations: {
      customer: true,
    },
    order: {
      createdAt: 'DESC',
    },
  });

  return {
    total,
    requests,
  };
}

async updateRequestStatus(
  requestId: number,
  adminId: number,
  dto: UpdateRequestStatusDto,
) {
  return this.dataSource.transaction(async (manager) => {
    const requestRepository = manager.getRepository(CustomRequest);
    const userRepository = manager.getRepository(User);
    const historyRepository = manager.getRepository(RequestStatusHistory);

    // Verify admin
    const admin = await userRepository.findOne({
      where: {
        id: adminId,
        isActive: true,
        role: UserRole.ADMIN,
      },
    });

    if (!admin) {
      throw new ForbiddenException('Only active admins can update requests.');
    }

    // Find request with a write lock
    const request = await requestRepository.findOne({
      where: { id: requestId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!request) {
      throw new NotFoundException('Manufacturing request not found.');
    }

    const currentStatus = request.status;
    const newStatus = dto.status;

    // Validate allowed transitions
    const allowedTransitions: Partial<
  Record<CustomRequestStatus, CustomRequestStatus[]>
> = {
  [CustomRequestStatus.PENDING]: [
    CustomRequestStatus.UNDER_REVIEW,
    CustomRequestStatus.REJECTED,
  ],

  [CustomRequestStatus.UNDER_REVIEW]: [
    CustomRequestStatus.QUOTATION_SENT,
    CustomRequestStatus.REJECTED,
  ],
};

    if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot change request status from ${currentStatus} to ${newStatus}.`,
      );
    }

    // Update request
    request.status = newStatus;

    if (dto.note !== undefined) {
      request.adminNotes = dto.note;
    }

    const savedRequest = await requestRepository.save(request);

    // Record status history
    const history = historyRepository.create({
      oldStatus: currentStatus,
      newStatus,
      note: dto.note ?? null,
      request: savedRequest,
      changedBy: admin,
    });

    await historyRepository.save(history);

    return {
      message: 'Request status updated successfully.',
      request: savedRequest,
    };
  });
}
}
