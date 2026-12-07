import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get<string>('database.host'),
        port: configService.get<number>('database.port'),
        username: configService.get<string>('database.username'),
        password: configService.get<string>('database.password'),
        database: configService.get<string>('database.database'),

        autoLoadEntities: true,

        // لن ننشئ أو نعدل الجداول تلقائياً
        synchronize: false,

        // دعم UTF-8 الكامل
        charset: 'utf8mb4',

        // إظهار استعلامات SQL أثناء التطوير
        logging: true,

        retryAttempts: 3,
        retryDelay: 3000,


// اختبار الاتصال عند التشغيل
afterConnect: () => {
  console.log('MySQL connected successfully!');
},
      }),
    }),
  ],
})
export class DatabaseModule {}