import {
  Body,
  Controller,
  Post,
  Get,
  UseGuards,
  Req,
  Param,
  ParseIntPipe,
  UploadedFiles,
  UseInterceptors,
  BadRequestException,
  StreamableFile,
  Patch,
} from '@nestjs/common';

import { createReadStream } from 'node:fs';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { randomUUID } from 'node:crypto';
import { extname, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

import { RequestsService } from './requests.service.js';
import { CreateRequestDto } from './dto/create-request.dto.js';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/user-role.enum.js';
import { AddMeasurementsDto } from './dto/add-measurements.dto.js';
import { UpdateRequestStatusDto } from './dto/update-request-status.dto.js';

interface AuthenticatedRequest {
  user: {
    id: number;
    role: UserRole;
  };
}

const uploadDirectory = resolve(process.cwd(), 'uploads', 'requests');

const allowedImages: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('requests')
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Post()
  @Roles(UserRole.CUSTOMER)
  create(
    @Body() createRequestDto: CreateRequestDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.requestsService.create(createRequestDto, req.user.id);
  }

  

  @Post(':id/attachments')
  @Roles(UserRole.CUSTOMER)
  @UseInterceptors(
    FilesInterceptor('files', 5, {
      storage: diskStorage({
        destination: (_req, _file, callback) => {
          mkdirSync(uploadDirectory, { recursive: true });
          callback(null, uploadDirectory);
        },
        filename: (_req, file, callback) => {
          const extension = extname(file.originalname).toLowerCase();
          callback(null, `${randomUUID()}${extension}`);
        },
      }),
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5,
      },
      fileFilter: (_req, file, callback) => {
        const extension = extname(file.originalname).toLowerCase();
        const expectedMimeType = allowedImages[extension];

        if (!expectedMimeType || file.mimetype !== expectedMimeType) {
          return callback(
            new BadRequestException(
              'Only JPG, PNG, and WEBP images are allowed.',
            ),
            false,
          );
        }

        callback(null, true);
      },
    }),
  )
  uploadAttachments(
    @Param('id', ParseIntPipe) requestId: number,
    @UploadedFiles() files: Express.Multer.File[],
    @Req() req: AuthenticatedRequest,
  ) {
    return this.requestsService.addAttachments(
      requestId,
      files ?? [],
      req.user.id,
    );
  }

  @Get(':id/attachments')
  @Roles(UserRole.CUSTOMER, UserRole.ADMIN)
  getAttachments(
    @Param('id', ParseIntPipe) requestId: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.requestsService.getAttachments(
      requestId,
      req.user.id,
      req.user.role,
    );
  }

  @Get(':id/attachments/:attachmentId')
  @Roles(UserRole.CUSTOMER, UserRole.ADMIN)
  async getAttachment(
    @Param('id', ParseIntPipe) requestId: number,
    @Param('attachmentId', ParseIntPipe) attachmentId: number,
    @Req() req: AuthenticatedRequest,
  ) {
    const file = await this.requestsService.getAttachmentFile(
      requestId,
      attachmentId,
      req.user.id,
      req.user.role,
    );

    return new StreamableFile(createReadStream(file.filePath), {
      type: file.mimeType,
      disposition: 'inline',
    });
  }

  @Post(':id/measurements')
@Roles(UserRole.CUSTOMER)
addMeasurements(
  @Param('id', ParseIntPipe) id: number,
  @Body() dto: AddMeasurementsDto,
  @Req() req: AuthenticatedRequest,
) {
  return this.requestsService.addMeasurements(
    id,
    req.user.id,
    dto,
  );
}


@Get('my')
@Roles(UserRole.CUSTOMER)
getMyRequests(@Req() req: AuthenticatedRequest) {
  return this.requestsService.getMyRequests(req.user.id);
}

@Get('admin')
@Roles(UserRole.ADMIN)
getAllRequests() {
  return this.requestsService.getAllRequests();
}

@Get(':id')
@Roles(UserRole.CUSTOMER, UserRole.ADMIN)
getRequestById(
  @Param('id', ParseIntPipe) id: number,
  @Req() req: AuthenticatedRequest,
) {
  return this.requestsService.getRequestById(
    id,
    req.user.id,
    req.user.role,
  );
}

@Patch(':id/status')
@Roles(UserRole.ADMIN)
updateRequestStatus(
  @Param('id', ParseIntPipe) id: number,
  @Body() dto: UpdateRequestStatusDto,
  @Req() req: AuthenticatedRequest,
) {
  return this.requestsService.updateRequestStatus(
    id,
    req.user.id,
    dto,
  );
}
}