-- AlterTable
ALTER TABLE "User" ADD COLUMN     "addressLine1" TEXT,
ADD COLUMN     "addressLine2" TEXT,
ADD COLUMN     "businessName" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "defaultHourlyRatePence" INTEGER NOT NULL DEFAULT 2500,
ADD COLUMN     "postcode" TEXT;
