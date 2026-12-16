CREATE TYPE "ExpenseCategory_new" AS ENUM ('treatment_supplies', 'laundry', 'room_hire', 'equipment', 'insurance', 'membership_cpd', 'advertising', 'software', 'bank_charges', 'accountancy', 'parking_tolls', 'phone_internet', 'use_of_home', 'travel');

ALTER TABLE "Expense" ALTER COLUMN "category" TYPE "ExpenseCategory_new" USING ("category"::text::"ExpenseCategory_new");

DROP TYPE "ExpenseCategory";

ALTER TYPE "ExpenseCategory_new" RENAME TO "ExpenseCategory";
