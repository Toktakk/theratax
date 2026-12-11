-- CreateTable
CREATE TABLE "TreatmentLog" (
    "id" SERIAL NOT NULL,
    "hours" INTEGER NOT NULL,
    "minutes" INTEGER NOT NULL,
    "basePence" INTEGER NOT NULL,
    "feePence" INTEGER NOT NULL,
    "amountPence" INTEGER NOT NULL,
    "clientNumber" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "workDayId" INTEGER NOT NULL,
    "clientId" INTEGER NOT NULL,
    "treatmentTypeId" INTEGER,
    "additionalFeeId" INTEGER,

    CONSTRAINT "TreatmentLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TreatmentLog_userId_workDayId_idx" ON "TreatmentLog"("userId", "workDayId");

-- CreateIndex
CREATE UNIQUE INDEX "TreatmentLog_workDayId_clientNumber_key" ON "TreatmentLog"("workDayId", "clientNumber");

-- AddForeignKey
ALTER TABLE "TreatmentLog" ADD CONSTRAINT "TreatmentLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TreatmentLog" ADD CONSTRAINT "TreatmentLog_workDayId_fkey" FOREIGN KEY ("workDayId") REFERENCES "WorkDay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TreatmentLog" ADD CONSTRAINT "TreatmentLog_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TreatmentLog" ADD CONSTRAINT "TreatmentLog_treatmentTypeId_fkey" FOREIGN KEY ("treatmentTypeId") REFERENCES "TreatmentType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TreatmentLog" ADD CONSTRAINT "TreatmentLog_additionalFeeId_fkey" FOREIGN KEY ("additionalFeeId") REFERENCES "AdditionalFee"("id") ON DELETE SET NULL ON UPDATE CASCADE;
