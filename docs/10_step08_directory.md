# Step 8 — Directory

Map: [Build plan](02_project_plans.md) Previous: [Step 7](09_step07_business_settings.md) Next: [Step 9 — Work day](11_step09_work_setting.md)

**Pass this step, then continue.** [Step 9](11_step09_work_setting.md) saves one day, one workplace, and several clients in order.

## Why this step comes first

A work day refers to a workplace and a client by id. A treatment row refers to a treatment type and an extra by id. If the directory does not exist yet, there is nothing to pick, and the rate gets typed again on every row.

## Not in this step

Do not create a work day. Do not calculate the money on a treatment row. Guarantees are stored in this step, but they are not used until step 10.

## The idea

A name is unique inside one account. Compare after trimming, and ignore letter case. Someone else's row gets `404`. The guarantee is two columns on the user, because one account can have one pair. A weekday of £100 is `10000`. A weekend of £150 is `15000`.

Delete is allowed when no row refers to it yet. This step still has no work days and no treatment rows, so a delete still succeeds whenever the row is ours. The reference check must already be written, so steps 9 and 10 do not have to come back and open a hole.

## Files for this step

Add these on `User`:

```prisma
weekdayGuaranteePence Int @default(10000)
weekendGuaranteePence Int @default(15000)
workplaces            Workplace[]
clients               Client[]
treatmentTypes        TreatmentType[]
additionalFees        AdditionalFee[]
```

```prisma
model Workplace {
  id     Int    @id @default(autoincrement())
  name   String
  userId Int
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, name])
}

model Client {
  id     Int    @id @default(autoincrement())
  name   String
  userId Int
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, name])
}

model TreatmentType {
  id              Int    @id @default(autoincrement())
  name            String
  hourlyRatePence Int
  userId          Int
  user            User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, name])
}

model AdditionalFee {
  id          Int    @id @default(autoincrement())
  name        String
  amountPence Int
  userId      Int
  user        User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, name])
}
```

Prisma's `@unique` constraint is case-sensitive, so the service must block `Solace Spa` and `solace spa` itself. Before creating, find that user's rows and compare the trimmed, lower-cased name. If it collides, throw `ConflictException` with the message `Name is already saved`. Store the name the user typed, after trimming. Do not store the lower-cased copy.

```bash
npx prisma migrate dev --name directory
npx prisma generate
```

`src/directory/` has one controller that declares every route in the directory table of the [contract](api-spec.md). Split DTOs into files by body: name only, treatment type, extra, and guarantee.

`hourlyRatePence` is greater than 0. `amountPence` on an extra and on a guarantee is greater than or equal to 0.

The delete method calls a helper `assertUnused`. In this step it may skip a relation that has no table yet, and only when that model has not been created. Do not skip quietly. Write the method, and when step 9 adds `WorkDay`, come back and put the count in this method. The `409` message follows the contract.

`GET /pay-rules` and `PATCH /pay-rules` read and write the two columns on the user. `GET /directory` returns the five lists, ordered by `id` ascending.

Add the two guarantee fields in `public-user.ts` so `GET /users/me` matches the user section of the contract after this step.

Put `DirectoryModule` in `AppModule`. Every route uses `SessionGuard`.

## Commands you run

Use Emma's token.

```text
POST {{baseUrl}}/workplaces
{ "name": "Solace Spa" }

POST {{baseUrl}}/workplaces
{ "name": " solace spa " }

POST {{baseUrl}}/clients
{ "name": "Maya Collins" }

POST {{baseUrl}}/treatment-types
{ "name": "Deep tissue", "hourlyRatePence": 2500 }

POST {{baseUrl}}/additional-fees
{ "name": "Pregnancy massage", "amountPence": 200 }

GET {{baseUrl}}/directory
GET {{baseUrl}}/pay-rules
```

Register a second user, `bee@example.com`, then open Emma's workplace id with Bee's token.

```text
GET {{baseUrl}}/workplaces/1
```

There is no single-item `GET` for a workplace. Use `PATCH {{baseUrl}}/workplaces/1` with a new name under Bee's token.

## What you should see

The first workplace gets `201`. A duplicate name that ignores letter case gets `409` and the message `Name is already saved`.

`GET /directory` has the four groups and `payRules` at `10000` and `15000`. A treatment-type rate of `0` gets `400` and `message` is an array.

Bee's patch of Emma's id gets `404`.

Emma's `GET /users/me` has `weekdayGuaranteePence` and `weekendGuaranteePence`.

## If this fails

- A name with leading or trailing spaces is a different row from the trimmed name: you did not `trim` before comparing and before storing.
- Bee gets `200`: the query that finds the row has no `userId` from the token. Not found must be `NotFoundException`, not an update of someone else's row.
- A negative guarantee is saved: the DTO still has no `@Min(0)`.

**Pass this step, then continue.** [Step 9](11_step09_work_setting.md) saves one day, one workplace, and several clients in order.
