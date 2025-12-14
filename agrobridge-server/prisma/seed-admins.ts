import { faker } from '@faker-js/faker';
import bcrypt from 'bcryptjs';
import prisma from '../src/utils/prisma';
import { UserRole, Status, WalletType } from '@prisma/client';

interface SeedAdminOptions {
  superAdmin?: boolean;
  level1?: number;
  level2?: number;
  level3?: number;
}

const DEFAULT_SUPER_ADMIN_EMAIL = process.env.DEFAULT_ADMIN_EMAIL ?? 'super@agrobridge.test';
const DEFAULT_SUPER_ADMIN_PASSWORD = process.env.DEFAULT_ADMIN_PASSWORD ?? 'ChangeMe123!';

async function createAdmin({
  role,
  firstName,
  lastName,
  email,
  phone,
  password,
}: {
  role: UserRole;
  firstName: string; 
  lastName: string;
  email: string;
  phone?: string;
  password: string;
}) {
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      firebaseUid: `seed-${faker.string.uuid()}`,
      email,
      firstName,
      surName: lastName,
      middleName: '',
      role,
      phoneNumber: phone ?? faker.phone.number(),
      isVerified: true,
      isProfileComplete: true,
      accountStatus: Status.ACTIVE,
      auth: {
        create: { password: hashedPassword },
      },
      wallet: {
        create: { Balance: 0, type: WalletType.WITHDRAWABLE_WALLET }, // Use WalletType.ADMIN for type safety
      },
    },
  });

  return user;
}

export async function seedAdmins({
  superAdmin = true,
  level1 = 5,
  level2 = 12,
  level3 = 23,
}: SeedAdminOptions = {}) {
  if (superAdmin) {
    const existingSuper = await prisma.user.findFirst({ where: { role: UserRole.ADMIN } });
    if (!existingSuper) {
      await createAdmin({
        role: UserRole.ADMIN,
        firstName: 'Default',
        lastName: 'SuperAdmin',
        email: DEFAULT_SUPER_ADMIN_EMAIL,
        password: DEFAULT_SUPER_ADMIN_PASSWORD,
        phone: faker.phone.number(),
      });
    }
  }

  const createBatch = async (count: number, role: UserRole) => {
    for (let i = 0; i < count; i++) {
      await createAdmin({
        role,
        firstName: faker.person.firstName(),
        lastName: faker.person.lastName(),
        email: faker.internet.email({ provider: 'agriplatform.test' }),
        password: faker.internet.password({ length: 12 }),
        phone: faker.phone.number(),
      });
    }
  };

  await createBatch(level1, UserRole.ADMIN_LEVEL_1);
  await createBatch(level2, UserRole.ADMIN_LEVEL_2);
  await createBatch(level3, UserRole.ADMIN_LEVEL_3);
}

if (require.main === module) {
  seedAdmins()
    .then(() => {
      console.log('Admin seeding complete');
      return prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error('Admin seeding failed', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}