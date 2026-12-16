-- Add the therapist costs that are allowable in full. Exclusions stay in the type hint, not as separate values.
CREATE TYPE "ExpenseCategory_new" AS ENUM (
  'treatment_supplies',
  'laundry',
  'cleaning_and_waste',
  'room_hire',
  'equipment',
  'uniform',
  'insurance',
  'staff_and_cover',
  'membership_cpd',
  'dbs_check',
  'advertising',
  'music_licence',
  'software',
  'bank_charges',
  'loan_interest',
  'accountancy',
  'parking_tolls',
  'overnight_stay',
  'phone_internet',
  'use_of_home',
  'travel'
);

ALTER TABLE "Expense" ALTER COLUMN "category" TYPE "ExpenseCategory_new" USING ("category"::text::"ExpenseCategory_new");

DROP TYPE "ExpenseCategory";

ALTER TYPE "ExpenseCategory_new" RENAME TO "ExpenseCategory";
