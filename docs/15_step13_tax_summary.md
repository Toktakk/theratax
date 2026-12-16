# Step 13 — Tax summary

Map: [Build plan](02_project_plans.md) Previous: [Step 12](14_step12_receipts.md) Next: [Step 14 — Invoices and PDF](16_step14_invoices_and_pdf.md)

## Why this step comes first

The formula has been locked since step 5. The work left is to pick the rows in that year, sum them into two numbers, then call `calculateTaxSummary` once. The dashboard uses the same totals, so it lives in this step. Do not split off a second formula.

## Not in this step

Do not create invoices. Do not let paying an invoice change income, because that route does not exist yet, and when it does exist it must not change these two totals.

## The idea

Income is the sum of `receivedPence` for each work day in the tax year that has at least one treatment row. A date with no row is not added, even if the user already set a work day. Expenses are the sum of `amountPence` on `Expense` rows in that year.

The correct way to sum a day: load the year's treatment rows, group them by work day, then call `calculateDayPay` per day. Do not add `amountPence` of the treatment rows directly and stop, because the guarantee top-up disappears. Do not add `amountPence` again on top of `receivedPence`.

`taxSetAsidePence` is the number the user typed for how much they have already set aside. It does not enter the tax formula. It only comes back in the summary and is used on the screen.

The dashboard reads today from London. The six months of `cashflow` are the calendar months that overlap the tax year that contains today. A month's income is `receivedPence` of the days in that month. `taxYearProgress` counts from 6 April of that year up to today, divided by the length of that window. If today is before 6 April 2026, it is `0`.

## Files for this step

```prisma
taxSetAsidePence Int @default(0)
```

Put it on `User`, then:

```bash
npx prisma migrate dev --name tax_set_aside
npx prisma generate
```

Add this field on the public user.

`src/tax-engine/tax-summary.service.ts` may live in the formula folder, because it is the loader and not the formula itself, or put it next to `src/tax-engine/tax-summary.controller.ts` with the service in the same folder. The service sums the totals, then calls `calculateTaxSummary`. Put `taxSetAsidePence` on the object it returns. Do not change the pure function so that it reads the database.

`GET /tax/summary?taxYear=2026` returns `200` in the contract shape. A year before 2026, or a year after the tax year that contains today in London, gets `400` and `message` is `Tax year is not supported`. The service calls `calculateTaxSummary` with the requested start year.

`PATCH /users/me/tax-set-aside` accepts `taxSetAsidePence` as an integer with `@Min(0)`. It returns `200` and `{ "taxSetAsidePence": ... }`.

`GET /dashboard` returns the contract shape. `recent` may have ten rows. Automatic clients at a workplace are one row per workplace per day: `title` is the workplace name, `detail` is the client count such as `5 clients`, and `amountPence` is the sum of those treatment charges. A named client is its own row, including on a day that also has a workplace. An expense uses `kind` of `expense`. Order by day from newest to oldest. Build the grouped rows before keeping the ten newest, so a workplace total includes every automatic client that day.

Declare the module and put it in `AppModule`. Every route uses the guard.

## Commands you run

Use the account that has rows from step 10 and the expense from step 11. If that day's total is still `receivedPence` `10000` and the expense is `8640`, expect the following.

Year income is at least `10000`. If you also ran the one-minute case, the same day still has a single `receivedPence` of `10000`, because the guarantee is still higher than the treatment total. The expense is `8640`.

```text
GET {{baseUrl}}/tax/summary?taxYear=2026
```

`incomePence` must equal the sum of daily `receivedPence`, not the sum of `amountPence` on treatment rows. `netProfitPence` is income minus expenses. Then compare `incomeTaxPence` with the calculator in the step 5 tests by calling the function with these two numbers and start year `2026`. A temporary test is not required. If the figures do not match, check the grouping first.

```text
PATCH {{baseUrl}}/users/me/tax-set-aside
{ "taxSetAsidePence": 370000 }

GET {{baseUrl}}/dashboard
GET {{baseUrl}}/tax/summary?taxYear=2024
```

Create a work day with no treatment row, then open the summary again. Income must not increase.

## What you should see

`GET /tax/summary?taxYear=2026` gets `200`, with `assumptions` of length 5 and the full `disclaimer` sentence. `taxSetAsidePence` is `370000` after the patch.

`estimatedTaxOwedPence` equals `incomeTaxPence + class4NationalInsurancePence`. Class 2 is not added in.

2024 gets `400` and the message `Tax year is not supported`.

The dashboard has `receiptsFiled` equal to the number of expenses that have a receipt, and `receiptsTotal` equal to the number of expenses in the year. `today` is `DD-MM-YYYY`.

A work day with no row does not increase `incomePence`.

## If this fails

- Income equals the sum of treatment-row `amountPence` even though that is below the guarantee: you did not call `calculateDayPay` per day.
- Income is double: you added both `earnedPence` and `topUpPence` separately from `receivedPence`. Add `receivedPence` only.
- An empty day adds £100: you sent `logCount` greater than 0 when there is no row.
- The formula is in the controller: move the rate multiplication back into `calculateTaxSummary`. The service only loads and calls.

**Pass this step, then continue.** [Step 14](16_step14_invoices_and_pdf.md) builds an invoice from saved rows, downloads a PDF, and marks it paid.
