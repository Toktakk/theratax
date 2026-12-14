-- CreateTable
CREATE TABLE "Expense" (
    "id" SERIAL NOT NULL,
    "occurredOn" DATE NOT NULL,
    "payee" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "amountPence" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Expense_userId_occurredOn_idx" ON "Expense"("userId", "occurredOn");

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
