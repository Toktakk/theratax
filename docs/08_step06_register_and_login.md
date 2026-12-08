# Step 6 — Register and sign in

Map: [Build plan](02_project_plans.md) Previous: [Step 5](07_step05_day_pay_and_tax.md) Next: [Step 7 — Business settings](09_step07_business_settings.md)

**Pass this step, then continue.** [Step 7](09_step07_business_settings.md) saves the business name, address, and the default rate.

## Why this step comes first

This is the first set of product routes. Every route after this must know which user it is. The token lives here, not in a domain that does not exist yet.

## Not in this step

Do not add business, address, or rate fields. Do not create a workplace. Do not open `PATCH /users/me/business`. The `GET /users/me` response in this step has only `id`, `email`, and `name`.

## The idea

Passwords are stored as a bcrypt hash at cost 12. There is no raw-password column, and the hash does not appear in JSON. A token is 32 random bytes as hex, from `node:crypto`.

Register gets a 7-day session. Sign-in with `rememberMe` set to `true` gets 7 days. If it is `false`, it gets 1 day. Sign-out deletes that session row.

Forgot password sends no email. If the account exists, put `resetToken` in the JSON of the `200`. The token lasts 30 minutes and can be used once. Setting a new password deletes every session of that account. If the account does not exist, answer `200` with the same message and no `resetToken` key.

A duplicate email gets `409`. A wrong email or password gets `401` and the message `Email or password is wrong`. It does not say which one is wrong.

## Files for this step

```bash
npm install bcrypt@^6.0.0
npm install --save-dev @types/bcrypt@^6.0.0
```

Add this to the end of `prisma/schema.prisma`:

```prisma
model User {
  id           Int             @id @default(autoincrement())
  email        String          @unique
  passwordHash String
  name         String
  createdAt    DateTime        @default(now())
  sessions     Session[]
  resets       PasswordReset[]
}

model Session {
  id        Int      @id @default(autoincrement())
  token     String   @unique
  expiresAt DateTime
  userId    Int
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model PasswordReset {
  id        Int       @id @default(autoincrement())
  token     String    @unique
  expiresAt DateTime
  usedAt    DateTime?
  userId    Int
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

```bash
npx prisma migrate dev --name auth
npx prisma generate
```

`src/auth/dto/register.dto.ts` has `name`, `email`, and `password`. Use `@IsString`, `@IsEmail`, `@MinLength(8)`, and `@IsNotEmpty` on the name. Trimming happens in the service.

`src/auth/dto/login.dto.ts` has `email`, `password`, and `rememberMe` with `@IsBoolean()`.

`src/auth/dto/forgot-password.dto.ts` has `email`. `src/auth/dto/reset-password.dto.ts` has `token` and a `password` of at least 8 characters.

`src/auth/auth.service.ts` injects `PrismaService`.

- `register` trims the name. If it is empty, throw `BadRequestException` with the message `Name is required`. Find a duplicate email and throw `ConflictException` with the message `Email is already registered`. Create the user, then a 7-day session.
- `login` finds the user by email, then `bcrypt.compare`. If there is no user or the password does not match, throw `UnauthorizedException` with the message `Email or password is wrong`. The session lasts 7 days when `rememberMe` is true, and 1 day when it is false.
- `logout` deletes the row whose token matches. No row still gets `204` from the controller.
- `forgotPassword` if the user exists, creates a `PasswordReset` that expires in 30 minutes and returns the token. If not, it returns only the message in the contract.
- `resetPassword` finds a token whose `usedAt` is still empty and whose `expiresAt` has not passed. Otherwise `BadRequestException` with the message `Reset token is not valid`. Update the password, set `usedAt`, then delete that user's `Session` rows.
- `userForToken` returns the user when the token exists and has not expired. Otherwise it returns `null`.

Creating a token:

```ts
import { randomBytes } from 'node:crypto';

function newToken(): string {
  return randomBytes(32).toString('hex');
}
```

Session lifetime:

```ts
function expiry(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}
```

The shape returned from register and sign-in is `{ user: { id, email, name }, accessToken, expiresAt }`. `expiresAt` is `toISOString()`.

`src/auth/session.guard.ts` reads the `authorization` header. It must start with `Bearer ` and then the token. Call `userForToken`. If there is no user, throw `UnauthorizedException` with the message `Unauthorized`. Put `userId` on the request so the next handler can read it.

`src/auth/current-user.decorator.ts` reads `userId` from the request. It is a parameter decorator whose type is declared.

`src/auth/auth.controller.ts`

- `POST auth/register` returns `201`
- `POST auth/login` returns `200`
- `POST auth/logout` uses the guard and returns `204`
- `POST auth/forgot-password` returns `200`
- `POST auth/reset-password` returns `200` and `{ ok: true }`
- `GET users/me` uses the guard and returns the user with three fields

`src/auth/auth.module.ts` declares the controller, the service, and the guard, then exports the service and the guard. Put `AuthModule` in `imports` of `AppModule`.

## Commands you run

Restart `start:dev`.

```text
POST {{baseUrl}}/auth/register
{ "name": "Emma Harris", "email": "emma@theratax.co.uk", "password": "correct-horse" }
```

Store the token with the script in the [build plan](02_project_plans.md).

```text
GET {{baseUrl}}/users/me
POST {{baseUrl}}/auth/login
{ "email": "emma@theratax.co.uk", "password": "nope", "rememberMe": false }
POST {{baseUrl}}/auth/register
{ "name": "Emma Harris", "email": "emma@theratax.co.uk", "password": "correct-horse" }
POST {{baseUrl}}/auth/forgot-password
{ "email": "emma@theratax.co.uk" }
```

Take `resetToken` and send it:

```text
POST {{baseUrl}}/auth/reset-password
{ "token": "<resetToken>", "password": "new-password-1" }
```

Then sign in with the new password and `rememberMe: false`, and compare `expiresAt` with the case where `rememberMe` is `true`.

```text
POST {{baseUrl}}/auth/logout
GET {{baseUrl}}/users/me
```

The last request uses the token you just signed out.

## What you should see

Register gets `201`. The body has no `passwordHash`. `GET /users/me` gets the name, email, and user id.

A wrong password gets `401` and the message `Email or password is wrong`. Registering the same email gets `409`.

Forgot password gets `200` and includes `resetToken`. Setting a new password gets `200`. The old password no longer signs in. The same reset token used again gets `400`.

Sign-in without remember lasts about 1 day. Sign-in with remember lasts about 7 days. Measure from `expiresAt` against the time you sent the request. The difference does not have to land on the second.

Sign-out gets `204`, then `GET /users/me` with the old token gets `401`.

A body with an unknown field, such as `role`, gets `400` and `message` is an array.

## If this fails

- `passwordHash` appears in JSON: do not return the whole `prisma.user.create` result. Build the three-field object yourself.
- Every sign-in lasts 7 days: you did not read `rememberMe` before choosing the number of days.
- After reset, the old session still works: you did not delete that user's `Session` rows after setting the password.
- An email with different letter case creates two rows: store the email after `toLowerCase()` both when registering and when finding.
- `DATABASE_URL` breaks after migrate: run `npx prisma generate` again and import the client from the same path.

**Pass this step, then continue.** [Step 7](09_step07_business_settings.md) saves the business name, address, and the default rate.
