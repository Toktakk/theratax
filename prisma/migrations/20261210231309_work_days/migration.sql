-- CreateTable
CREATE TABLE "WorkDay" (
    "id" SERIAL NOT NULL,
    "occurredOn" DATE NOT NULL,
    "userId" INTEGER NOT NULL,
    "workplaceId" INTEGER NOT NULL,

    CONSTRAINT "WorkDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkDayClient" (
    "workDayId" INTEGER NOT NULL,
    "clientId" INTEGER NOT NULL,
    "clientNumber" INTEGER NOT NULL,

    CONSTRAINT "WorkDayClient_pkey" PRIMARY KEY ("workDayId","clientId")
);

-- CreateIndex
CREATE UNIQUE INDEX "WorkDay_userId_occurredOn_key" ON "WorkDay"("userId", "occurredOn");

-- CreateIndex
CREATE UNIQUE INDEX "WorkDayClient_workDayId_clientNumber_key" ON "WorkDayClient"("workDayId", "clientNumber");

-- AddForeignKey
ALTER TABLE "WorkDay" ADD CONSTRAINT "WorkDay_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkDay" ADD CONSTRAINT "WorkDay_workplaceId_fkey" FOREIGN KEY ("workplaceId") REFERENCES "Workplace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkDayClient" ADD CONSTRAINT "WorkDayClient_workDayId_fkey" FOREIGN KEY ("workDayId") REFERENCES "WorkDay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkDayClient" ADD CONSTRAINT "WorkDayClient_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
