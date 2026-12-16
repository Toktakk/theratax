-- CreateEnum
CREATE TYPE "ExpenseCategory" AS ENUM ('treatment_supplies', 'laundry', 'room_hire', 'equipment', 'insurance', 'membership_cpd', 'advertising', 'software', 'bank_charges', 'accountancy', 'parking_tolls', 'phone_internet', 'use_of_home', 'travel', 'everyday_clothing', 'commute', 'meals', 'client_entertaining', 'fines_drawings', 'new_qualification');

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN "category" "ExpenseCategory";

-- Existing rows were logged before types existed. Treatment supplies keeps them allowable, and the type can be changed afterwards.
UPDATE "Expense" SET "category" = 'treatment_supplies' WHERE "category" IS NULL;

ALTER TABLE "Expense" ALTER COLUMN "category" SET NOT NULL;
