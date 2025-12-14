import {
  PrismaClient,
  UserRole,
  FarmingSpecialization,
  LabourSkills,
  Status,
} from '@prisma/client';
import { faker } from '@faker-js/faker';

// Initialize Prisma Client
const prisma = new PrismaClient();

// --- 1. Helper Functions for Profile Data ---

/** Generates basic User data */
const generateUserData = (role: UserRole) => {
  const firstName = faker.person.firstName();
  const surName = faker.person.lastName();
  const email = faker.internet.email({ firstName, lastName: surName }).toLowerCase();
  const phoneNumber = faker.phone.number('##########');

  return {
    firebaseUid: faker.string.uuid(),
    email: email,
    firstName: firstName,
    middleName: faker.person.middleName(),
    surName: surName,
    role: role,
    phoneNumber: phoneNumber,
    nin: faker.string.numeric(11),
    bvn: faker.string.numeric(11),
    gender: faker.person.gender(),
    state: faker.location.state(),
    lga: faker.location.county(),
    isVerified: faker.datatype.boolean(0.8), // 80% chance of being verified
    isProfileComplete: true,
    profilePicUrl: faker.image.avatar(),
    dateOfBirth: faker.date.birthdate({ min: 18, max: 65, mode: 'age' }),
    address: faker.location.streetAddress(true),
    accountStatus: Status.ACTIVE,
    creditScore: faker.number.int({ min: 300, max: 850 }),
    rating: faker.number.float({ min: 1, max: 5, precision: 0.1 }),
  };
};

/** Generates Farmer Profile data */
const generateFarmerProfile = () => ({
  farmingSpecialization: faker.helpers.arrayElement(Object.values(FarmingSpecialization)),
  farmSize: faker.number.int({ min: 1, max: 50 }), // Hectares
  farmLocation: faker.location.city(),
  farmState: faker.location.state(),
  farmLga: faker.location.county(),
  farmVillage: faker.location.county(),
  // Note: cropTypes and livestockTypes are handled during the 'create' operation
});

/** Generates Supplier Profile data */
const generateSupplierProfile = () => ({
  companyName: faker.company.name(),
  contactPerson: faker.person.fullName(),
  phoneNumber: faker.phone.number('##########'),
  address: faker.location.streetAddress(true),
  supplyCategories: faker.helpers.arrayElements([
    'FERTILIZERS',
    'FARM_TOOLS',
    'EQUIPMENT',
    'SEEDS',
  ]),
});

/** Generates Labor Worker Profile data */
const generateLaborWorkerProfile = () => ({
  skills: faker.helpers.arrayElements(Object.values(LabourSkills), { min: 1, max: 5 }),
  availability: faker.helpers.arrayElement(['Full-Time', 'Part-Time', 'Seasonal']),
  contactNumber: faker.phone.number('##########'),
  bio: faker.lorem.sentence(),
});


// --- 2. Main Seeder Function ---

async function main() {
  console.log('Starting database seeding...');
  const userCount = 500;
  const rolesToSeed: UserRole[] = [
    UserRole.FARMER,
    UserRole.CUSTOMER,
    UserRole.SUPPLIER,
    UserRole.INVESTOR,
    UserRole.DELIVERY_PARTNER,
    UserRole.LABOR_WORKER,
  ];
  
  // Define distribution ratio (adjust these percentages as needed)
  const roleDistribution: { [key in UserRole]?: number } = {
    [UserRole.FARMER]: Math.floor(userCount * 0.4), // 40%
    [UserRole.CUSTOMER]: Math.floor(userCount * 0.3), // 30%
    [UserRole.SUPPLIER]: Math.floor(userCount * 0.1), // 10%
    [UserRole.INVESTOR]: Math.floor(userCount * 0.05), // 5%
    [UserRole.DELIVERY_PARTNER]: Math.floor(userCount * 0.05), // 5%
    [UserRole.LABOR_WORKER]: Math.floor(userCount * 0.1), // 10%
  };

  const usersCreated: number = 0;

  for (const role of rolesToSeed) {
    const count = roleDistribution[role] || 0;
    
    for (let i = 0; i < count; i++) {
      const userData = generateUserData(role);
      
      try {
        const user = await prisma.user.create({
          data: {
            ...userData,
            // Create the corresponding profile and wallet records simultaneously
            wallet: {
                create: {
                    Balance: faker.number.float({ min: 100, max: 50000, precision: 2 }),
                    type: 'WITHDRAWABLE_WALLET'
                }
            },
            // Note: The NonWithdrawableWallet is only for farmers receiving loans, so we'll add it conditionally.
            
            // Create role-specific profiles
            ...(role === UserRole.FARMER && {
              farmerProfile: {
                create: generateFarmerProfile(),
              },
              // Create the NonWithdrawableWallet for a Farmer
              NonWithdrawableWallet: {
                create: {
                  Balance: faker.number.float({ min: 0, max: 100000, precision: 2 }),
                  type: 'UNWITHDRAWABLE_WALLET', // Important: Use UNWITHDRAWABLE_WALLET
                },
              },
            }),

            ...(role === UserRole.SUPPLIER && {
              supplierProfile: {
                create: generateSupplierProfile(),
              },
            }),
            
            ...(role === UserRole.LABOR_WORKER && {
              laborWorkerProfile: {
                create: generateLaborWorkerProfile(),
              },
            }),
            
            // Minimal profiles for other types
            ...(role === UserRole.CUSTOMER && {
              customerProfile: {
                create: {},
              },
            }),
            ...(role === UserRole.INVESTOR && {
              investorProfile: {
                create: {
                    investmentInterests: faker.helpers.arrayElements(['CROPS', 'LIVESTOCK', 'EQUIPMENT']),
                    bio: faker.lorem.sentence(5)
                },
              },
            }),
            ...(role === UserRole.DELIVERY_PARTNER && {
                deliveryPartnerProfile: {
                  create: {
                    companyName: faker.company.name() + ' Logistics',
                    contactPerson: faker.person.fullName(),
                    baseAddress: faker.location.streetAddress(),
                    vehicleTypes: faker.helpers.arrayElements(['BIKE', 'TRUCK', 'VAN']),
                  },
                },
            }),
            
          },
        });
        
        // Note: You can add more complex seeding logic here (e.g., creating Products for Suppliers, creating LoanRequests for Farmers)
        // For simplicity, we only create the User and its primary profile/wallet records.
        
      } catch (e) {
        console.error(`Error creating user with role ${role}:`, e);
      }
    }
    console.log(`✅ Created ${count} ${role} users.`);
  }

  console.log(`Database seeding complete. Total users targeted: ${userCount}`);
}

main()
  .catch(async (e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });