
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { ProductsService } from './products.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { UserRole } from '../../common/enums/user-role.enum.js';
import { Roles } from '../../common/decorators/roles.decorator.js';



import {
  BadRequestException,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';

import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';

import { randomUUID } from 'node:crypto';
import { extname, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

import type { Request } from 'express';
import type { Multer } from 'multer';
import { StreamableFile } from '@nestjs/common';
import { createReadStream } from 'node:fs';

const allowedImages: Record<string, string[]> = {
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.png': ['image/png'],
  '.webp': ['image/webp'],
};

const uploadDirectory = (productId: number) =>
  resolve(process.cwd(), 'uploads', 'products', String(productId));


@Controller('products')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
  ) { }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  @Get()
  findAll() {
    return this.productsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return this.productsService.update(id, updateProductDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.remove(id);
  }

  @Post(':id/images')
@Roles(UserRole.ADMIN)
@UseInterceptors(
  FilesInterceptor('files', 5, {
    storage: diskStorage({
      destination: (req: Request, file, callback) => {
        const productId = Number(req.params.id);

        if (!Number.isInteger(productId) || productId <= 0) {
          return callback(
            new BadRequestException('Invalid product ID.'),
            '',
          );
        }

        const directory = uploadDirectory(productId);
        mkdirSync(directory, { recursive: true });

        callback(null, directory);
      },

      filename: (req, file, callback) => {
        const extension = extname(file.originalname).toLowerCase();
        callback(null, `${randomUUID()}${extension}`);
      },
    }),

    limits: {
      fileSize: 5 * 1024 * 1024,
      files: 5,
    },

    fileFilter: (req, file, callback) => {
      const extension = extname(file.originalname).toLowerCase();
      const allowedMimeTypes = allowedImages[extension];

      if (!allowedMimeTypes || !allowedMimeTypes.includes(file.mimetype)) {
        return callback(
          new BadRequestException(
            'Only JPG, JPEG, PNG and WEBP images are allowed.',
          ),
          false,
        );
      }

      callback(null, true);
    },
  }),
)
async addImages(
  @Param('id', ParseIntPipe) id: number,
  @UploadedFiles() files: Express.Multer.File[],
) {
  return this.productsService.addImages(id, files);
}

@Get(':id/images')
async getImages(
  @Param('id', ParseIntPipe) id: number,
) {
  return this.productsService.getImages(id);
}
@Get(':id/images/:imageId/file')
async getImageFile(
  @Param('id', ParseIntPipe) id: number,
  @Param('imageId', ParseIntPipe) imageId: number,
): Promise<StreamableFile> {
  const { filePath, mimeType } =
    await this.productsService.getImageFile(id, imageId);

  return new StreamableFile(createReadStream(filePath), {
    type: mimeType,
    disposition: 'inline',
  });
}

@Patch(':id/images/:imageId/primary')
@Roles(UserRole.ADMIN)
async setPrimaryImage(
  @Param('id', ParseIntPipe) id: number,
  @Param('imageId', ParseIntPipe) imageId: number,
) {
  return this.productsService.setPrimaryImage(id, imageId);
}

@Delete(':id/images/:imageId')
@Roles(UserRole.ADMIN)
async removeImage(
  @Param('id', ParseIntPipe) id: number,
  @Param('imageId', ParseIntPipe) imageId: number,
) {
  return this.productsService.removeImage(id, imageId);
}
}
