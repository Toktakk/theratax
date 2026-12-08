# Step 10 — Treatment log

Map: [Build plan](02_project_plans.md) Previous: [Step 9](11_step09_work_setting.md) Next: [Step 11 — Expenses](13_step11_expenses.md)

**Pass this step, then continue.** [Step 11](13_step11_expenses.md) saves one expense row per request.

## Why this step comes first

This is the request the user sends most often. One person per request. The money must be born on the server from the rate and the minutes, and the day's pay must call `calculateDayPay` from step 5 without writing the formula again.

## Not in this step

Do not create expenses, receipts, or invoices. Do not open `GET /tax/summary`.

## The idea

The client number must exist on that work day. The same number on the same day gets `409`. Total minutes must be greater than 0, and `minutes` is between 0 and 59.

With no treatment type, use `defaultHourlyRatePence`. With no extra, `feePence` is 0. `basePence` comes from `treatmentBasePence`. `amountPence` is the sum. Both values are stored on the row so a later invoice reads the picture from the moment it was saved, even if the rate is edited afterwards.

The day's summary sends `earnedPence`, the row count, `isWeekend(occurredOn)`, and the user's guarantees into `calculateDayPay`. Do not add the guarantee yourself in the controller.

`GET /income` sums the year's treatment rows. It does not include the guarantee top-up line. The top-up lives in the day's summary.

## Files for this step

```prisma
model TreatmentLog {
  id               Int            @id @default(autoincrement())
  hours            Int
  minutes          Int
  basePence        Int
  feePence         Int
  amountPence      Int
  clientNumber     Int
  userId           Int
  user             User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  workDayId        Int
  workDay          WorkDay        @relation(fields: [workDayId], references: [id], onDelete: Cascade)
  clientId         Int
  client           Client         @relation(fields: [clientId], references: [id])
  treatmentTypeId  Int?
  treatmentType    TreatmentType? @relation(fields: [treatmentTypeId], references: [id])
  additionalFeeId  Int?
  additionalFee    AdditionalFee? @relation(fields: [additionalFeeId], references: [id])

  @@unique([workDayId, clientNumber])
  @@index([userId, workDayId])
}
```

Add the reverse relations on `User`, `WorkDay`, `Client`, `TreatmentType`, and `AdditionalFee`.

```bash
npx prisma migrate dev --name treatment_logs
npx prisma generate
```

Fill in the query in the step 9 check: a client who has a `TreatmentLog` on that day must not be removed from the list.

Fill in `assertUnused` for treatment types and extras so it counts `TreatmentLog`.

`src/treatments/dto/create-treatment-log.dto.ts` has `clientNumber`, `hours`, and `minutes` as integers. `treatmentTypeId` and `additionalFeeId` are optional. `minutes` uses `@Min(0)` and `@Max(59)`. `hours` uses `@Min(0)`. Do not accept `amountPence`.

`src/treatments/treatments.service.ts`

- Find this user's work day from the date in the path. If there is none, throw `NotFoundException` with the message `Work day was not found`.
- Find the `WorkDayClient` whose `clientNumber` matches. If there is none, throw `BadRequestException` with the message `Client number is not on this work day`.
- If a row with that number already exists, throw `ConflictException` with the message `That client number is already logged`.
- If `treatmentTypeId` is present, find it in this account. Otherwise `404`. The rate comes from that row. If there is no id, the rate comes from `defaultHourlyRatePence`.
- An extra works the same way. Otherwise `feePence` is 0.
- If total minutes are 0, throw `BadRequestException` with the message `Treatment time is empty`.
- Call `treatmentBasePence`, then store the three amounts.

`GET /work-days/:date/summary` loads the rows ordered by `clientNumber`, sums `amountPence` into `earnedPence`, sums the minutes, then calls `calculateDayPay`. The response shape follows the contract. `weekend` is the result of `isWeekend`.

`GET /income?taxYear=2026` returns the rows whose work day falls in that year, ordered by day from newest to oldest, then by client number. A year before 2026, or a year after the tax year that contains today in London, gets `400` and the message `Tax year is not supported`.

The routes live in `src/treatments/treatments.controller.ts`. They use the guard. Put `TreatmentsModule` in `AppModule`.

## Commands you run

Set the work day `18-11-2026` at Solace Spa with Maya as number 1. Deep tissue at 2500 and the extra of 200 must already exist.

```text
POST {{baseUrl}}/work-days/18-11-2026/logs
{
  "clientNumber": 1,
  "hours": 1,
  "minutes": 30,
  "treatmentTypeId": 1,
  "additionalFeeId": 1
}
```

Send it again without changing the number. Then send another request with `hours` of 0 and `minutes` of 1, with no treatment type. Use a client number that is still free. Then:

```text
GET {{baseUrl}}/work-days/18-11-2026/summary
GET {{baseUrl}}/income?taxYear=2026
```

## What you should see

The first request gets `201`. `basePence` is `3750`, `feePence` is `200`, `amountPence` is `3950`. There is no `passwordHash`.

The same number gets `409` and the message `That client number is already logged`.

One minute with no treatment type gets `201` and `basePence` is `42` while the default rate is still `2500`. `treatmentType` is `null`.

The day's summary with these two rows: `earnedPence` is `3992`, `guaranteePence` is `10000` because 18 November 2026 is a Wednesday, `receivedPence` is `10000`, `topUpPence` is `6008`, `massageMinutes` is `91`.

`GET /income` has two rows and no `Guarantee top-up` line.

A body that includes `amountPence` gets `400` and `message` is an array.

## If this fails

- `basePence` is `3751` or `3749`: you did not call `treatmentBasePence`, or you rounded a different way. Use the function from step 5.
- `receivedPence` is `3992`: you still have not called `calculateDayPay`, or you sent `logCount` as 0.
- `receivedPence` is `10000` even when there is no row yet: `logCount` does not match the real length of the list.
- Number 1 on another day is rejected: the constraint was placed on the whole user. The correct constraint is `workDayId` with `clientNumber`.

**Pass this step, then continue.** [Step 11](13_step11_expenses.md) saves one expense row per request.
