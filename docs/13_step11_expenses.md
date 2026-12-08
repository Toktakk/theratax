# Step 11 — Expenses

Map: [Build plan](02_project_plans.md) Previous: [Step 10](12_step10_treatment_log.md) Next: [Step 12 — Receipts](14_step12_receipts.md)

**Pass this step, then continue.** [Step 12](14_step12_receipts.md) attaches one file, then hands out a 15-minute link.

## Why this step comes first

Tax needs both income and expenses. An expense counts when it is logged. It does not wait for a receipt, and it does not wait for an invoice. The file is a second request in the next step.

## Not in this step

Do not open file storage. Do not set `hasReceipt` to true from an upload. In this step that field is always `false`. Do not open `GET /tax/summary`.

## The idea

One request is one row. The payee and the detail are not empty. The amount is an integer greater than 0. A date outside the tax year is rejected with the same message as a work day. There is no expense category and no mileage.

`hasReceipt` in JSON is a boolean. This step still has no file row that could make it true. Write it as `false` in the response builder so the shape matches the contract from now on. Step 12 changes it to the result of a receipt row existing.

## Files for this step

```prisma
model Expense {
  id          Int      @id @default(autoincrement())
  occurredOn  DateTime @db.Date
  payee       String
  detail      String
  amountPence Int
  userId      Int
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, occurredOn])
}
```

Add `expenses Expense[]` on `User`.

```bash
npx prisma migrate dev --name expenses
npx prisma generate
```

`src/expenses/dto/create-expense.dto.ts` checks `occurredOn` with the same pattern as a work day. `payee` and `detail` are non-empty strings. `amountPence` is an integer with `@Min(1)`.

`src/expenses/expenses.service.ts` uses `isSupportedDate` on the posted date, then stores the date with the noon-UTC converter from step 9. The list uses `isInTaxYear` for the requested year. Someone else's row, or an id that does not exist, gets `404`.

`POST /expenses` returns `201`. `GET /expenses?taxYear=2026` returns the list ordered by day from newest to oldest, then by `id` descending. `GET /expenses/:id` returns one row. A year before 2026, or a year after the tax year that contains today in London, gets `400` and the message `Tax year is not supported`.

Put `ExpensesModule` in `AppModule`. Every route uses the guard.

## Commands you run

```text
POST {{baseUrl}}/expenses
{
  "occurredOn": "16-11-2026",
  "payee": "The Linen Co.",
  "detail": "Towels and oils",
  "amountPence": 8640
}

GET {{baseUrl}}/expenses?taxYear=2026
GET {{baseUrl}}/expenses?taxYear=2025
POST {{baseUrl}}/expenses
{
  "occurredOn": "16-11-2026",
  "payee": "Studio",
  "detail": "Room hire",
  "amountPence": 0
}
```

Open Emma's row id with Bee's token.

## What you should see

The first row gets `201` and `hasReceipt` is `false`. The 2026 list includes that row. 2025 gets `400` and the message `Tax year is not supported`.

An amount of `0` gets `400` and `message` is an array. Bee gets `404`.

`GET /income` from step 10 still returns the same treatment rows. Expenses do not mix into income.

## If this fails

- The date in JSON contains a `T`: you are still returning the Prisma value directly. Convert it to `DD-MM-YYYY`.
- Bee sees Emma's row: the list `GET` or the single-item `GET` has no `userId` condition.
- A negative amount is stored: the DTO uses `@Min(0)` instead of `@Min(1)`, or the decorator was not applied.

**Pass this step, then continue.** [Step 12](14_step12_receipts.md) attaches one file, then hands out a 15-minute link.
