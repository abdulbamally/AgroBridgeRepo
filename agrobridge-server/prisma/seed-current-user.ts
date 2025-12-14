import { PrismaClient, UserRole, WalletType } from '@prisma/client';

const prisma = new PrismaClient();

async function seedCurrentUser() {
  // The Firebase UID from the logged-in user
  const firebaseUid = '9sGSJhOiq5gpjTP0wgnYpknxmnW2';
  const email = 'admin@agrobridge.com';

  try {
    // Check if user already exists
    let user = await prisma.user.findUnique({
      where: { firebaseUid },
    });

    if (user) {
      console.log('✅ User already exists:', user.id);
    } else {
      // Create the user
      user = await prisma.user.create({
        data: {
          firebaseUid,
          email,
          firstName: 'Admin',
          middleName: 'Test',
          surName: 'User',
          role: UserRole.ADMIN_LEVEL_1,
          phoneNumber: '08012345678',
          isVerified: true,
          isProfileComplete: true,
          accountStatus: 'ACTIVE',
        },
      });
      console.log('✅ User created:', user.id);
    }

    // Ensure wallet exists
    let wallet = await prisma.wallet.findUnique({
      where: { userId: user.id },
    });

    if (!wallet) {
      wallet = await prisma.wallet.create({
        data: {
          userId: user.id,
          type: WalletType.USER,
          Balance: 10000, // Give initial balance for testing
        },
      });
      console.log('✅ Wallet created:', wallet.id);
    } else {
      console.log('✅ Wallet already exists:', wallet.id);
    }

    console.log('\n✅ Seeding complete!');
    console.log('User ID:', user.id);
    console.log('Firebase UID:', firebaseUid);
    console.log('Email:', email);
  } catch (error) {
    console.error('❌ Error seeding user:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

seedCurrentUser();
