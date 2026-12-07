
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { readFileSync } from 'node:fs';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const sslCaPath = configService.get<string>(
          'database.sslCaPath',
        );

        const isProduction =
          configService.get<string>('NODE_ENV') === 'production';

        return {
          type: 'mysql' as const,
          host: configService.get<string>('database.host'),
          port: configService.get<number>('database.port'),
          username: configService.get<string>('database.username'),
          password: configService.get<string>('database.password'),
          database: configService.get<string>('database.database'),

          ...(isProduction
            ? {
                ssl: {
                  ca: readFileSync(sslCaPath!, 'utf8'),
                  rejectUnauthorized: true,
                },
              }
            : {}),

          autoLoadEntities: true,
          synchronize: false,
          charset: 'utf8mb4',
          logging: false,
          retryAttempts: 3,
          retryDelay: 3000,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
