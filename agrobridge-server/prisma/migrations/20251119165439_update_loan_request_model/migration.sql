-- AlterTable
ALTER TABLE "public"."LoanRequest" ADD COLUMN     "disbursedDate" TIMESTAMP(3),
ADD COLUMN     "dueDate" TIMESTAMP(3),
ADD COLUMN     "monthlyPayment" DOUBLE PRECISION,
ADD COLUMN     "progressPercentage" DOUBLE PRECISION,
ADD COLUMN     "repaidAmount" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "public"."MarketTrend" (
    "id" TEXT NOT NULL,
    "category" "public"."ProductCategory" NOT NULL,
    "averagePrice" DOUBLE PRECISION NOT NULL,
    "demandIndex" DOUBLE PRECISION NOT NULL,
    "supplyIndex" DOUBLE PRECISION NOT NULL,
    "trendDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MarketTrend_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SeasonalPattern" (
    "id" TEXT NOT NULL,
    "cropType" "public"."CropType" NOT NULL,
    "plantingMonth" INTEGER NOT NULL,
    "harvestingMonth" INTEGER NOT NULL,
    "averageYield" DOUBLE PRECISION NOT NULL,
    "patternYear" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SeasonalPattern_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WeatherData" (
    "id" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "temperature" DOUBLE PRECISION NOT NULL,
    "rainfall" DOUBLE PRECISION NOT NULL,
    "humidity" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeatherData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SoilHealthRecord" (
    "id" TEXT NOT NULL,
    "farmLocation" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "pHLevel" DOUBLE PRECISION NOT NULL,
    "nutrientLevels" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SoilHealthRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."CropDiseaseIncident" (
    "id" TEXT NOT NULL,
    "cropType" "public"."CropType" NOT NULL,
    "location" TEXT NOT NULL,
    "incidentDate" TIMESTAMP(3) NOT NULL,
    "severity" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CropDiseaseIncident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PestInfestationRecord" (
    "id" TEXT NOT NULL,
    "cropType" "public"."CropType" NOT NULL,
    "location" TEXT NOT NULL,
    "recordDate" TIMESTAMP(3) NOT NULL,
    "pestType" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PestInfestationRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AgriculturalNews" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "publishDate" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgriculturalNews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."FarmingTips" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "cropType" "public"."CropType",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FarmingTips_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MarketPriceAlert" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productCategory" "public"."ProductCategory" NOT NULL,
    "targetPrice" DOUBLE PRECISION NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MarketPriceAlert_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MarketTrend_category_trendDate_key" ON "public"."MarketTrend"("category", "trendDate");

-- CreateIndex
CREATE UNIQUE INDEX "SeasonalPattern_cropType_patternYear_key" ON "public"."SeasonalPattern"("cropType", "patternYear");

-- CreateIndex
CREATE UNIQUE INDEX "WeatherData_location_date_key" ON "public"."WeatherData"("location", "date");

-- CreateIndex
CREATE UNIQUE INDEX "SoilHealthRecord_farmLocation_date_key" ON "public"."SoilHealthRecord"("farmLocation", "date");

-- CreateIndex
CREATE INDEX "CropDiseaseIncident_cropType_idx" ON "public"."CropDiseaseIncident"("cropType");

-- CreateIndex
CREATE INDEX "CropDiseaseIncident_location_idx" ON "public"."CropDiseaseIncident"("location");

-- CreateIndex
CREATE INDEX "PestInfestationRecord_cropType_idx" ON "public"."PestInfestationRecord"("cropType");

-- CreateIndex
CREATE INDEX "PestInfestationRecord_location_idx" ON "public"."PestInfestationRecord"("location");

-- CreateIndex
CREATE INDEX "AgriculturalNews_publishDate_idx" ON "public"."AgriculturalNews"("publishDate");

-- CreateIndex
CREATE INDEX "FarmingTips_cropType_idx" ON "public"."FarmingTips"("cropType");

-- CreateIndex
CREATE INDEX "MarketPriceAlert_productCategory_idx" ON "public"."MarketPriceAlert"("productCategory");

-- AddForeignKey
ALTER TABLE "public"."MarketPriceAlert" ADD CONSTRAINT "MarketPriceAlert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
