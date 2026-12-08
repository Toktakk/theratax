# Step 7 — Business settings

Map: [Build plan](02_project_plans.md) Previous: [Step 6](08_step06_register_and_login.md) Next: [Step 8 — Directory](10_step08_directory.md)

**Pass this step, then continue.** [Step 8](10_step08_directory.md) saves workplaces, clients, treatment types, guarantees, and extras.

## Why this step comes first

An invoice needs a name and an address on the header. The default rate has to exist before a treatment is logged without a treatment type. All three belong to the account, not to a work day.

## Not in this step

Do not create a workplace, a client, or a guarantee. Do not log a treatment.

## The idea

The new fields are born with defaults, so they do not break users who already registered in step 6. `defaultHourlyRatePence` starts at `2500`, which is £25 an hour. The address can stay empty until the user saves. `addressLine2` may be empty. Every other field that is sent must have characters after trimming.

The `GET /users/me` response from this step is the user with the business fields and the default rate, as in the [contract](api-spec.md). There is still no guarantee, and there is still no `taxSetAsidePence`.

## Files for this step

Add these on the `User` model:

```prisma
businessName           String?
addressLine1           String?
addressLine2           String?
city                   String?
postcode               String?
defaultHourlyRatePence Int     @default(2500)
```

```bash
npx prisma migrate dev --name business_settings
npx prisma generate
```

`src/business/dto/update-business.dto.ts`: every field is optional with `@IsOptional()`. Strings use `@IsString()`. `addressLine2` accepts an empty string. `defaultHourlyRatePence` uses `@IsInt()` and `@Min(1)`. Add `@Type(() => Number)` from `class-transformer`, because JSON may already arrive as a number, but the pipe with `transform: true` needs a type to convert when it arrives as a string.

`src/business/business.service.ts` updates only the keys the body sent. Trim strings. If a field other than `addressLine2` is empty after trimming, throw `BadRequestException` with the message `Business field is empty`. Return the public user through the same function as `GET /users/me`. Move the function that builds the public user to a place both `auth` and `business` can call. Put it in `src/auth/public-user.ts`, and add the new fields there. Do not let the two places build different shapes.

`src/business/business.controller.ts` has `PATCH users/me/business`. It uses `SessionGuard` and returns `200`.

`src/business/business.module.ts`, then put it in `AppModule`.

## Commands you run

```text
PATCH {{baseUrl}}/users/me/business
{
  "businessName": "Emma Harris Massage",
  "addressLine1": "12 Quiet Lane",
  "addressLine2": "",
  "city": "Bristol",
  "postcode": "BS1 4ST",
  "defaultHourlyRatePence": 2500
}
```

```text
GET {{baseUrl}}/users/me
PATCH {{baseUrl}}/users/me/business
{ "defaultHourlyRatePence": 0 }
```

A request with no token must get `401`.

## What you should see

The first patch gets `200`, and `GET /users/me` shows the business name and address. `defaultHourlyRatePence` is `2500` even for a user who registered before the column existed.

A rate of `0` gets `400` and `message` is an array. No token gets `401`.

## If this fails

- An old user gets `500` on read: the migration did not set a default for `defaultHourlyRatePence`. The column must be `@default(2500)` and not `NULL` on existing rows.
- Sending only `city` clears the first address line: you updated the whole row with empty values. Update only the keys present in the body.
- An empty `addressLine2` string gets `400`: this is the only field that may be empty.

**Pass this step, then continue.** [Step 8](10_step08_directory.md) saves workplaces, clients, treatment types, guarantees, and extras.
