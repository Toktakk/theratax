# Step 9 — Work day

Map: [Build plan](02_project_plans.md) Previous: [Step 8](10_step08_directory.md) Next: [Step 10 — Treatment log](12_step10_treatment_log.md)

**Pass this step, then continue.** [Step 10](12_step10_treatment_log.md) logs one person at a time, and the day's received total.

## Why this step comes first

One treatment is tied to one day and one workplace. The client number is not a name typed again. It is the position in the list chosen for that day. If there is no work day yet, step 10 has nowhere to put a row.

## Not in this step

Do not create a treatment row. Do not calculate `receivedPence`. The rule that blocks editing a date already on an invoice can be written as a check, but it takes effect when the invoice table exists in step 14. Put one short comment in the method that the invoice check is filled in at step 14. Do not create the invoice table in this step.

## The idea

One user can have one row per civil date. The date is stored as `@db.Date`. A repeated `PUT` overwrites the workplace and the list. The order in `clientIds` is `clientNumber`, starting at 1.

Someone else's client or workplace gets `404`. An empty list or a duplicate id gets `400`. A date whose tax year is outside the supported range gets `400` and the message `Date is outside a supported tax year`. Use `isSupportedDate` from step 5.

Once treatment rows exist, removing a client that is still referenced gets `409` and the message `A saved treatment still uses that client`. This step still has no treatment rows. Write a check function, and have it report that nothing is referenced until the model arrives in the next step. Then put the real query in the same function. Do not copy the rule into the controller.

## Files for this step

```prisma
model WorkDay {
  id          Int             @id @default(autoincrement())
  occurredOn  DateTime        @db.Date
  userId      Int
  user        User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  workplaceId Int
  workplace   Workplace       @relation(fields: [workplaceId], references: [id])
  clients     WorkDayClient[]

  @@unique([userId, occurredOn])
}

model WorkDayClient {
  workDayId    Int
  clientId     Int
  clientNumber Int
  workDay      WorkDay @relation(fields: [workDayId], references: [id], onDelete: Cascade)
  client       Client  @relation(fields: [clientId], references: [id])

  @@id([workDayId, clientId])
  @@unique([workDayId, clientNumber])
}
```

Add the relation `workDays WorkDay[]` on `User` and on `Workplace`, and `workDayClients WorkDayClient[]` on `Client`.

```bash
npx prisma migrate dev --name work_days
npx prisma generate
```

Go back to `assertUnused` from step 8. Count `WorkDay` before deleting a workplace, and count `WorkDayClient` before deleting a client. The messages follow the contract.

`src/work-days/dto/put-work-day.dto.ts` has `occurredOn` as a string matching `/^\d{2}-\d{2}-\d{4}$/` with `@Matches`, `workplaceId` as an integer, and `clientIds` as a non-empty array of integers with `@ArrayNotEmpty` and `@IsInt({ each: true })`.

`src/work-days/dates.ts` converts `DD-MM-YYYY` to a `Date` at noon UTC so it stores into `@db.Date` without shifting the day, and converts back to `DD-MM-YYYY` on the way out. Use this every time you read or write a civil date. Do not send a `Date` in JSON.

`src/work-days/work-days.service.ts`, inside a transaction: find or create the `WorkDay`, delete the old `WorkDayClient` rows after the check passes, then create new ones in order. Read the workplace and the clients with the token's `userId` only.

`PUT /work-days` returns `200` in the contract shape. `GET /work-days?date=18-11-2026` returns the same shape, or `404` with the message `Work day was not found`.

Put `WorkDaysModule` in `AppModule`.

## Commands you run

Use the ids from Emma's `GET /directory`. The date in the example is a Wednesday inside the tax year.

```text
PUT {{baseUrl}}/work-days
{
  "occurredOn": "18-11-2026",
  "workplaceId": 1,
  "clientIds": [1]
}
```

Send it again, swapping in a second client, then:

```text
GET {{baseUrl}}/work-days?date=18-11-2026
PUT {{baseUrl}}/work-days
{
  "occurredOn": "01-01-2026",
  "workplaceId": 1,
  "clientIds": [1]
}
```

Open Emma's workplace id with Bee's token.

## What you should see

The first call gets `200`, and the first client has `clientNumber` `1`. The second call overwrites the list and gets `200`, while the database still has a single work-day row. Prove it with:

```bash
docker compose exec postgres psql -U theratax -d theratax_dev -c 'SELECT COUNT(*) FROM "WorkDay"'
```

1 January 2026 gets `400` and the message `Date is outside a supported tax year`.

Bee gets `404` when using Emma's workplace id. An empty list gets `400` and `message` is an array.

Deleting a workplace that already has a work day gets `409` and the message `Workplace is used by a work day`.

## If this fails

- The date in JSON is a full ISO string: you are still returning a `Date` from Prisma. Convert it to `DD-MM-YYYY` before answering.
- The same day becomes two rows: you did not find the existing row from `userId` and the date before creating, or you compared `Date` values from different times of day so they missed the constraint. Store and look up with the same noon-UTC date.
- The second client also gets number 1: use the array index plus one as `clientNumber`, not the client id.

**Pass this step, then continue.** [Step 10](12_step10_treatment_log.md) logs one person at a time, and the day's received total.
