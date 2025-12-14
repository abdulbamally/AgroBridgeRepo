// types/request.types.ts

export interface SignupRequest {
  // Basic User Info - Required
  email: string;
  password: string;
  firstName: string;
  middleName?: string;
  surName: string;
  mobileNumber: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  state: string;
  lga: string;
  nin: string;
  bvn?: string;
  accountType: string; // This should match your Prisma UserRole enum

  // Farmer Specific Fields
  farmingType?: string;
  cropTypes?: string[];
  livestockTypes?: string[];
  farmSize?: string;
  farmLocation?: string;
  farmState?: string;
  farmLga?: string;
  farmVillage?: string;

  // Business/Organization Fields
  businessName?: string;
  website?: string;
  businessEmail?: string;
  businessPhone?: string;
  contactPerson?: string;
  yearsOfOperation?: string;
  businessState?: string;
  businessLga?: string;

  // Supplier Specific
  supplierType?: string;

  // Labor Worker Specific
  labourServices?: string[];

  // Delivery Person Specific
  deliveryType?: string;
}