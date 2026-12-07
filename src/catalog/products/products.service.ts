
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, QueryFailedError, Repository } from 'typeorm';

import { Product } from './entities/product.entity.js';
import { Category } from '../categories/entities/category.entity.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';

import {
  BadRequestException,
} from '@nestjs/common';

import { unlink } from 'node:fs/promises';
import { ProductImage } from './entities/product-image.entity.js';
import { access } from 'node:fs/promises';
import { basename, extname, resolve } from 'node:path';


@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,

    @InjectRepository(Category)
    private readonly categoriesRepository: Repository<Category>,

      @InjectRepository(ProductImage)
  private readonly productImagesRepository: Repository<ProductImage>,

  private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateProductDto): Promise<Product> {
    const category = await this.categoriesRepository.findOne({
      where: {
        id: dto.categoryId,
        isActive: true,
      },
    });

    if (!category) {
      throw new NotFoundException(
        'Active category not found',
      );
    }

    const product = this.productsRepository.create({
      name: dto.name,
      description: dto.description ?? null,
      basePrice: dto.basePrice,
      material: dto.material ?? null,
      isAvailable: dto.isAvailable ?? true,
      isActive: dto.isActive ?? true,
      category,
    });

    const savedProduct = await this.productsRepository.save(product);

    return this.findOne(savedProduct.id);
  }

  async findAll(): Promise<Product[]> {
    return this.productsRepository.find({
      where: {
        isActive: true,
        category: {
          isActive: true,
        },
      },
      relations: {
        category: true,
        images: true,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.productsRepository.findOne({
      where: {
        id,
        isActive: true,
        category: {
          isActive: true,
        },
      },
      relations: {
        category: true,
        images: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  async update(
    id: number,
    dto: UpdateProductDto,
  ): Promise<Product> {
    const product = await this.productsRepository.findOne({
      where: { id },
      relations: {
        category: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (dto.categoryId !== undefined) {
      const category = await this.categoriesRepository.findOne({
        where: {
          id: dto.categoryId,
          isActive: true,
        },
      });

      if (!category) {
        throw new NotFoundException(
          'Active category not found',
        );
      }

      product.category = category;
    }

    if (dto.name !== undefined) product.name = dto.name;
    if (dto.description !== undefined) {
      product.description = dto.description;
    }
    if (dto.basePrice !== undefined) {
      product.basePrice = dto.basePrice;
    }
    if (dto.material !== undefined) {
      product.material = dto.material;
    }
    if (dto.isAvailable !== undefined) {
      product.isAvailable = dto.isAvailable;
    }
    if (dto.isActive !== undefined) {
      product.isActive = dto.isActive;
    }

    await this.productsRepository.save(product);

    return this.findOneIncludingInactive(id);
  }

  async remove(id: number): Promise<{ message: string }> {
    const product = await this.productsRepository.findOne({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    try {
      await this.productsRepository.remove(product);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        ['ER_ROW_IS_REFERENCED_2', 'ER_ROW_IS_REFERENCED'].includes(
          (error.driverError as { code?: string }).code ?? '',
        )
      ) {
        throw new ConflictException(
          'Cannot delete a product that is referenced by existing orders',
        );
      }

      throw error;
    }

    return { message: 'Product deleted successfully' };
  }

  private async findOneIncludingInactive(
    id: number,
  ): Promise<Product> {
    const product = await this.productsRepository.findOne({
      where: { id },
      relations: {
        category: true,
        images: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  async addImages(
  productId: number,
  files: Express.Multer.File[],
): Promise<{ message: string; images: ProductImage[] }> {
  if (!files || files.length === 0) {
    throw new BadRequestException('Please upload at least one image.');
  }

  try {
    return await this.dataSource.transaction(async (manager) => {
      const productRepository = manager.getRepository(Product);
      const imageRepository = manager.getRepository(ProductImage);

      // Lock the product to prevent concurrent primary-image assignment.
      const product = await productRepository.findOne({
        where: { id: productId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!product) {
        throw new NotFoundException('Product not found.');
      }

      const existingPrimary = await imageRepository.findOne({
        where: {
          product: { id: productId },
          isPrimary: true,
        },
      });

      const images = files.map((file, index) =>
        imageRepository.create({
          imageUrl: `uploads/products/${productId}/${file.filename}`,
          isPrimary: !existingPrimary && index === 0,
          product,
        }),
      );

      const savedImages = await imageRepository.save(images);

      return {
        message: 'Product images uploaded successfully.',
        images: savedImages,
      };
    });
  } catch (error) {
    // Remove uploaded files if database operations fail.
    await Promise.all(
      files.map((file) => unlink(file.path).catch(() => undefined)),
    );

    throw error;
  }
}
async getImages(productId: number): Promise<ProductImage[]> {
  const product = await this.productsRepository.findOne({
    where: { id: productId },
  });

  if (!product) {
    throw new NotFoundException('Product not found.');
  }

  return this.productImagesRepository.find({
    where: {
      product: { id: productId },
    },
    order: {
      isPrimary: 'DESC',
      createdAt: 'ASC',
    },
  });
}
async getImageFile(
  productId: number,
  imageId: number,
): Promise<{ filePath: string; mimeType: string }> {
  const image = await this.productImagesRepository.findOne({
    where: {
      id: imageId,
      product: { id: productId },
    },
  });

  if (!image) {
    throw new NotFoundException('Product image not found.');
  }

  const filename = basename(image.imageUrl);
  const extension = extname(filename).toLowerCase();

  const mimeTypes: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
  };

  const mimeType = mimeTypes[extension];

  if (!mimeType) {
    throw new BadRequestException('Unsupported image format.');
  }

  const filePath = resolve(
    process.cwd(),
    'uploads',
    'products',
    String(productId),
    filename,
  );

  try {
    await access(filePath);
  } catch {
    throw new NotFoundException('Image file not found on server.');
  }

  return { filePath, mimeType };
}

async setPrimaryImage(
  productId: number,
  imageId: number,
): Promise<{ message: string; image: ProductImage }> {
  return this.dataSource.transaction(async (manager) => {
    const productRepository = manager.getRepository(Product);
    const imageRepository = manager.getRepository(ProductImage);

    // Lock the product to prevent concurrent updates.
    const product = await productRepository.findOne({
      where: { id: productId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!product) {
      throw new NotFoundException('Product not found.');
    }

    const image = await imageRepository.findOne({
      where: {
        id: imageId,
        product: { id: productId },
      },
    });

    if (!image) {
      throw new NotFoundException('Product image not found.');
    }

    // Remove primary status from all current images.
    await imageRepository.update(
      { product: { id: productId } },
      { isPrimary: false },
    );

    // Set the selected image as primary.
    image.isPrimary = true;
    const savedImage = await imageRepository.save(image);

    return {
      message: 'Primary image updated successfully.',
      image: savedImage,
    };
  });
}

async removeImage(
  productId: number,
  imageId: number,
): Promise<{ message: string }> {
  let filePath: string | null = null;

  await this.dataSource.transaction(async (manager) => {
    const productRepository = manager.getRepository(Product);
    const imageRepository = manager.getRepository(ProductImage);

    // Lock product to prevent concurrent image changes.
    const product = await productRepository.findOne({
      where: { id: productId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!product) {
      throw new NotFoundException('Product not found.');
    }

    const image = await imageRepository.findOne({
      where: {
        id: imageId,
        product: { id: productId },
      },
    });

    if (!image) {
      throw new NotFoundException('Product image not found.');
    }

    const wasPrimary = image.isPrimary;

    const filename = basename(image.imageUrl);

    filePath = resolve(
      process.cwd(),
      'uploads',
      'products',
      String(productId),
      filename,
    );

    await imageRepository.remove(image);

    // If the deleted image was primary, promote another image.
    if (wasPrimary) {
      const nextImage = await imageRepository.findOne({
        where: {
          product: { id: productId },
        },
        order: {
          createdAt: 'ASC',
          id: 'ASC',
        },
      });

      if (nextImage) {
        nextImage.isPrimary = true;
        await imageRepository.save(nextImage);
      }
    }
  });

  // Delete physical file after successful DB transaction.
  if (filePath) {
    try {
      await unlink(filePath);
    } catch (error) {
      const fsError = error as NodeJS.ErrnoException;

      if (fsError.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  return {
    message: 'Product image deleted successfully.',
  };
}


}
