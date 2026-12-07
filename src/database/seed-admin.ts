import 'dotenv/config';

import * as bcrypt from 'bcrypt';

import dataSource from './data-source.js';
import { User } from '../users/entities/user.entity.js';
import { UserRole } from '../common/enums/user-role.enum.js';

async function seedAdmin() {
  const fullName = process.env.ADMIN_FULL_NAME;
  const phone = process.env.ADMIN_PHONE;
  const password = process.env.ADMIN_PASSWORD;

  if (!fullName || !phone || !password) {
    throw new Error(
      'ADMIN_FULL_NAME, ADMIN_PHONE and ADMIN_PASSWORD must be defined in .env',
    );
  }

  if (password.length < 8) {
    throw new Error('Admin password must contain at least 8 characters');
  }

  await dataSource.initialize();

  try {
    const usersRepository = dataSource.getRepository(User);

    const existingUser = await usersRepository.findOne({
      where: { phone },
    });

    if (existingUser) {
      if (existingUser.role === UserRole.ADMIN) {
        console.log('Admin account already exists.');
        return;
      }

      throw new Error(
        'This phone number already belongs to a non-admin user.',
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const admin = usersRepository.create({
      fullName,
      phone,
      email: null,
      passwordHash,
      role: UserRole.ADMIN,
      isActive: true,
    });

    await usersRepository.save(admin);

    console.log('Admin account created successfully.');
  } finally {
    await dataSource.destroy();
  }
}

seedAdmin().catch((error: unknown) => {
  console.error('Admin seeding failed:', error);
  process.exitCode = 1;
});