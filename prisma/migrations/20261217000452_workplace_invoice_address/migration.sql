-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "recipientAddressLine1" TEXT,
ADD COLUMN     "recipientAddressLine2" TEXT,
ADD COLUMN     "recipientCity" TEXT,
ADD COLUMN     "recipientPostcode" TEXT;

-- AlterTable
ALTER TABLE "Workplace" ADD COLUMN     "addressLine1" TEXT,
ADD COLUMN     "addressLine2" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "postcode" TEXT;
