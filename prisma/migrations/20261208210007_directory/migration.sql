-- AlterTable
ALTER TABLE "User" ADD COLUMN     "weekdayGuaranteePence" INTEGER NOT NULL DEFAULT 10000,
ADD COLUMN     "weekendGuaranteePence" INTEGER NOT NULL DEFAULT 15000;

-- CreateTable
CREATE TABLE "Workplace" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "Workplace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Client" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TreatmentType" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "hourlyRatePence" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "TreatmentType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdditionalFee" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "amountPence" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "AdditionalFee_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Workplace_userId_name_key" ON "Workplace"("userId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Client_userId_name_key" ON "Client"("userId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "TreatmentType_userId_name_key" ON "TreatmentType"("userId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "AdditionalFee_userId_name_key" ON "AdditionalFee"("userId", "name");

-- AddForeignKey
ALTER TABLE "Workplace" ADD CONSTRAINT "Workplace_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TreatmentType" ADD CONSTRAINT "TreatmentType_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdditionalFee" ADD CONSTRAINT "AdditionalFee_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
