// prisma/seed-admins.ts
import admin from '../src/config/firebaseAdmin'; // ensure this is configured using your service account
import { PrismaClient, UserRole, WalletType } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();
 
async function ensureDefaultAdmin() {
  const email = process.env.DEFAULT_ADMIN_EMAIL!;
  const password = process.env.DEFAULT_ADMIN_PASSWORD!; // or generate if not provided
  const firstName = process.env.DEFAULT_ADMIN_FIRSTNAME || 'Abdul';
  const surName = process.env.DEFAULT_ADMIN_SURNAME || 'Bamally';

  if (!email) {
    throw new Error('DEFAULT_ADMIN_EMAIL not set in environment.');
  }

  // 1) Look up Firebase user by email
  let firebaseUser;
  try {
    firebaseUser = await admin.auth().getUserByEmail(email);
    console.log('Found existing firebase user for admin:', firebaseUser.uid);
  } catch (err: any) {
    if (err.code === 'auth/user-not-found' || err.message?.includes('user-not-found')) {
      // create a new firebase user
      const created = await admin.auth().createUser({
        email,
        password: password || undefined,
        displayName: `${firstName} ${surName}`,
        emailVerified: true,
      });
      firebaseUser = created;
      console.log('Created new firebase admin user:', created.uid);
    } else {
      throw err;
    }
  }

  // 2) set custom claims for role
  await admin.auth().setCustomUserClaims(firebaseUser.uid, { role: 'ADMIN' });

  // 3) ensure the Prisma user exists and has firebaseUid
  let dbUser = await prisma.user.findUnique({ where: { firebaseUid: firebaseUser.uid } });

  if (!dbUser) {
    // if there's a user with the same email but no firebaseUid, attach the firebaseUid
    const byEmail = await prisma.user.findUnique({ where: { email } });
    if (byEmail) {
      dbUser = await prisma.user.update({
        where: { email },
        data: { firebaseUid: firebaseUser.uid, role: UserRole.ADMIN, isVerified: true, isProfileComplete: true },
      });
      console.log('Attached firebaseUid to existing DB user.');
    } else {
      // create user in DB
      dbUser = await prisma.user.create({
        data: {
          firebaseUid: firebaseUser.uid,
          email,
          firstName,
          surName,
          middleName: '',
          role: UserRole.ADMIN,
          isVerified: true,
          isProfileComplete: true,
        },
      });
      console.log('Created new DB user for admin.');
    }
  } else {
    // ensure DB user has admin role & verified
    if (dbUser.role !== UserRole.ADMIN || !dbUser.isVerified) {
      await prisma.user.update({ where: { id: dbUser.id }, data: { role: UserRole.ADMIN, isVerified: true } });
      console.log('Updated DB user role/verified status.');
    }
  }

  // 4) create wallet/auth rows if needed
  const wallet = await prisma.wallet.findUnique({ where: { userId: dbUser.id } });
  if (!wallet) {
    await prisma.wallet.create({ data: { userId: dbUser.id, type: WalletType.USER } });
  }

  // optionally create Auth record (if your app uses Prisma Auth table to store hashed password)
  // Use caution: storing app-managed passwords alongside Firebase is redundant — Firebase is the source of truth.
  if (password) {
    const existingAuth = await prisma.auth.findUnique({ where: { userId: dbUser.id }});
    if (!existingAuth) {
      const hashed = await bcrypt.hash(password, 10);
      await prisma.auth.create({ data: { userId: dbUser.id, password: hashed }});
    }
  }

  // 5) create a custom token for quick sign-in (admin console) — print once
  const customToken = await admin.auth().createCustomToken(firebaseUser.uid);
  console.log('DEFAULT ADMIN CUSTOM TOKEN (store/rotate securely):', customToken);

  return { firebaseUid: firebaseUser.uid, dbUserId: dbUser.id };
}

ensureDefaultAdmin()
  .then(r => {
    console.log('Default admin ensured: ', r);
    process.exit(0);
  })
  .catch(err => {
    console.error('Failed to ensure default admin:', err);
    process.exit(1);
  });