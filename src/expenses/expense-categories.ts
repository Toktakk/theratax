export const EXPENSE_TREATMENTS = [
  'allowable',
  'business_share',
  'not_allowable',
] as const;

export type ExpenseTreatment = (typeof EXPENSE_TREATMENTS)[number];

export type ExpenseCategoryInfo = {
  id: string;
  label: string;
  treatment: ExpenseTreatment;
  hint: string;
};

export const EXPENSE_CATEGORIES = [
  {
    id: 'treatment_supplies',
    label: 'Treatment supplies',
    treatment: 'allowable',
    hint: 'Oils, creams, towels, and couch roll used with clients count in full.',
  },
  {
    id: 'laundry',
    label: 'Laundry',
    treatment: 'allowable',
    hint: 'Washing linen and towels used for treatments counts in full.',
  },
  {
    id: 'cleaning_and_waste',
    label: 'Cleaning and waste',
    treatment: 'allowable',
    hint: 'Cleaning products for the treatment room, and waste disposal from massage, count in full.',
  },
  {
    id: 'room_hire',
    label: 'Room hire',
    treatment: 'allowable',
    hint: 'Rent for a treatment room or clinic space counts in full.',
  },
  {
    id: 'equipment',
    label: 'Equipment',
    treatment: 'allowable',
    hint: 'A massage couch, stool, bolsters, or similar kit bought for the work counts in full.',
  },
  {
    id: 'uniform',
    label: 'Uniform',
    treatment: 'allowable',
    hint: 'A uniform or apron with a logo, and gloves used with clients, count in full. Ordinary clothes do not.',
  },
  {
    id: 'insurance',
    label: 'Insurance',
    treatment: 'allowable',
    hint: 'Public liability and professional indemnity insurance count in full.',
  },
  {
    id: 'staff_and_cover',
    label: 'Staff and cover',
    treatment: 'allowable',
    hint: 'Pay for an assistant, or for a therapist who covers your clients, counts in full, including employer National Insurance. Do not add National Insurance taken from their pay again on top of gross pay.',
  },
  {
    id: 'membership_cpd',
    label: 'Membership and CPD',
    treatment: 'allowable',
    hint: 'Professional membership, and training that keeps your existing skills up to date, count in full.',
  },
  {
    id: 'dbs_check',
    label: 'DBS check',
    treatment: 'allowable',
    hint: 'A DBS check this work requires counts in full. Do not enter a check the work does not require.',
  },
  {
    id: 'advertising',
    label: 'Advertising',
    treatment: 'allowable',
    hint: 'A website, cards, and advertising to find clients count in full.',
  },
  {
    id: 'music_licence',
    label: 'Music licence',
    treatment: 'allowable',
    hint: 'A licence to play music for clients in the room counts in full. A personal streaming subscription does not.',
  },
  {
    id: 'software',
    label: 'Software',
    treatment: 'allowable',
    hint: 'Booking software and other tools used for the business count in full.',
  },
  {
    id: 'bank_charges',
    label: 'Bank charges',
    treatment: 'allowable',
    hint: 'Charges on a business bank account count in full.',
  },
  {
    id: 'loan_interest',
    label: 'Loan interest',
    treatment: 'allowable',
    hint: 'Enter only the interest on a loan used for this work. Repayments of the amount borrowed do not count. If the loan is also for personal spending, enter only the business share of the interest.',
  },
  {
    id: 'accountancy',
    label: 'Accountancy',
    treatment: 'allowable',
    hint: 'Accountancy fees and help with Self Assessment count in full.',
  },
  {
    id: 'parking_tolls',
    label: 'Parking and tolls',
    treatment: 'allowable',
    hint: 'Parking and tolls on a business journey count in full.',
  },
  {
    id: 'overnight_stay',
    label: 'Overnight stay',
    treatment: 'allowable',
    hint: 'A hotel and meals while you stay away overnight for this work count in full. Coffee, lunch at your usual clinic, and meals at home do not.',
  },
  {
    id: 'phone_internet',
    label: 'Phone and internet',
    treatment: 'business_share',
    hint: 'Enter only the business share of the phone or broadband bill. That amount is what reduces the tax estimate.',
  },
  {
    id: 'use_of_home',
    label: 'Use of home',
    treatment: 'business_share',
    hint: 'Flat rate for hours worked at home in a month: £10 for 25–50 hours, £18 for 51–100, £26 for 101 or more. Or enter the business share of household costs. Phone and internet stay in their own type.',
  },
  {
    id: 'travel',
    label: 'Travel',
    treatment: 'business_share',
    hint: 'Enter travel to a client or a temporary workplace. Car mileage for 2026–27 is 55p a mile for the first 10,000 miles, then 25p. The regular journey to your usual clinic is not this type. Coffee and ordinary meals are not travel.',
  },
] as const satisfies readonly ExpenseCategoryInfo[];

export const EXPENSE_CATEGORY_IDS = EXPENSE_CATEGORIES.map(
  (category) => category.id,
);

export type ExpenseCategoryId = (typeof EXPENSE_CATEGORIES)[number]['id'];

export function expenseCategory(
  id: string,
): (typeof EXPENSE_CATEGORIES)[number] | null {
  const found = EXPENSE_CATEGORIES.find((category) => category.id === id);
  return found ?? null;
}

export function countsTowardTax(id: string): boolean {
  return expenseCategory(id) != null;
}
