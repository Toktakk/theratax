# Build plan for TheraTax

**Pass this step, then continue.** [Step 1](03_step01_understand_the_running_app.md) makes Nest answer `TheraTax. Calm books. Clear mind.` on port 3000.

This file is the map of the work. Build by opening one step file at a time. A step is done when the check command or the Postman request matches what that file writes. The lesson teaches the build order. It does not change the app by itself.

The order starts from an empty folder. The contract is [`api-spec.md`](api-spec.md). The user path is [`01_user_flow.md`](01_user_flow.md).

## Order

Follow the order below. Open one file at a time. Step 10 needs step 9, because a treatment row sits on a work day that has already been saved.

```mermaid
flowchart TD
  s1[Step1 TheraTax]
  s2[Step2 Postgres]
  s3[Step3 Prisma]
  s4[Step4 ValidationPipe]
  s5[Step5 DayPayAndTax]
  s6[Step6 Auth]
  s7[Step7 BusinessSettings]
  s8[Step8 Directory]
  s9[Step9 WorkDay]
  s10[Step10 TreatmentLog]
  s11[Step11 Expenses]
  s12[Step12 Receipts]
  s13[Step13 TaxSummary]
  s14[Step14 Invoices]
  s15[Step15 ReactShell]
  s1 --> s2 --> s3 --> s4 --> s5 --> s6 --> s7 --> s8 --> s9 --> s10 --> s11 --> s12 --> s13 --> s14 --> s15
```

1. [Understand the running app](03_step01_understand_the_running_app.md) so Nest answers `TheraTax. Calm books. Clear mind.` on port 3000
2. [Open the database](04_step02_open_the_database.md) Start Postgres and MinIO, then point `.env` at them. There are no tables yet.
3. [Add Prisma](05_step03_add_prisma.md) so the app can reach Postgres. `GET /` is still `TheraTax. Calm books. Clear mind.` There is still no business table.
4. [Enable ValidationPipe](06_step04_enable_validation_pipe.md) Prove that an unknown field is rejected, then delete the probe route.
5. [Day pay and tax](07_step05_day_pay_and_tax.md) Lock the figures with tests. There is still no HTTP route.
6. [Register and sign in](08_step06_register_and_login.md) A token, Remember me, and password reset on this machine.
7. [Business settings](09_step07_business_settings.md) Name, address, and the default rate.
8. [Directory](10_step08_directory.md) Workplaces, clients, treatment types, guarantees, and extras.
9. [Work day](11_step09_work_setting.md) One day, one workplace, several clients in order.
10. [Treatment log](12_step10_treatment_log.md) One person at a time, and the day's received total.
11. [Expenses](13_step11_expenses.md) Save one row per request.
12. [Receipts](14_step12_receipts.md) Attach one file, then hand out a 15-minute link.
13. [Tax summary](15_step13_tax_summary.md) Load the year's totals, then call the tax function.
14. [Invoices and PDF](16_step14_invoices_and_pdf.md) Built from saved rows. Download a PDF. Mark it paid.
15. [React shell](17_step15_react_shell.md) Page frames from [`01_user_flow.md`](01_user_flow.md). The page index is [`20_plan_pages.md`](20_plan_pages.md).

Step 6 is the first step with a real product route. Calling `PATCH /users/me/business` before step 7 is not the job of the file you have open. A request without an `Authorization: Bearer` header gets `401` and the message `Unauthorized`. That means the request has no user identity. It does not mean the route is broken, and it is not a reason to skip ahead and write another route.

## Gate rules

Finish the step you have open, until the check command matches what that file writes, before you open the next file.

"Checkable" means a command or a Postman request you send and can see. A file existing is not enough. If there is no check command yet, the step is not done, and you do not open the next file.

Each step owns its own files. The line **Pass this step, then continue** is at the top and the bottom of every file in this folder, and it links to the next file. If the result does not match, stop at that step's "If this fails" section.

## Contract the whole lesson uses

Money is an integer number of pence. £20 is `2000` pence. £20,000 is `2_000_000` pence. A decimal makes the total ambiguous when it has to be rounded to pence.

Civil dates (`occurredOn`, `issuedOn`, `dueOn`, `paidOn`, the invoice period bounds, the work-day date, and the tax-year bounds) are `DD-MM-YYYY` strings. Clock times (`expiresAt`, `createdAt`, `updatedAt`) are ISO 8601. "Today" and the start of the tax year use the date in the `Europe/London` zone. The UK tax year starts on 6 April. A UTC date picks the wrong day around midnight.

`taxYear` is the calendar year of 6 April. `taxYear=2026` means 6 April 2026 to 5 April 2027, and any integer year uses the same rule. A supported year runs from the first rate card (2026) through the tax year that contains today's date in `Europe/London`. An integer outside that range gets `400` and `message` is `Tax year is not supported`. A civil date belongs to the tax year that contains it: on or after 6 April, that calendar year; before 6 April, the previous calendar year. A date whose tax year is outside the supported range gets `400` and `message` is `Date is outside a supported tax year`. A value that is not an integer is still a `ValidationPipe` error.

Responses are JSON of numbers, strings, arrays, or objects. Do not send a `Date` or a `Decimal`.

Errors the user sees must be a Nest `HttpException` (`BadRequestException`, `UnauthorizedException`, `NotFoundException`, `ConflictException`). There are two shapes, and the client must accept both.

- the pipe rejects the body: `message` is an array of strings
- the code rejects it itself: `message` is a single string

A boot error, such as a missing `DATABASE_URL`, may throw `Error`, because there is no client to answer yet.

## Code rules for every step

- NestJS 12 is an ES module (`"type": "module"`) on strict TypeScript and Node.js 24
- Imports of project files always end in `.js`, even when the file on disk is `.ts`, because Node ESM loads the compiled file
- An HTTP body must be a class with `class-validator`. Do not use an interface as a body
- In a controller, import the DTO class as a value. `import type` removes the class at runtime, and `ValidationPipe` will not check the fields
- In a service whose method has no decorator, use `import type` for types that appear only in the signature
- A parameter with a decorator must always declare a type
- No `any`. Do not use `as` to hide a type error. No `!`
- File names are `kebab-case`, such as `create-treatment-log.dto.ts`
- One domain is one folder under `src/`. The folders are `auth`, `business`, `directory`, `work-days`, `treatments`, `expenses`, `upload`, `invoices`, and `tax-engine`. Inside each are `*.module.ts`, `*.controller.ts`, `*.service.ts`, and `dto/`. The `/users/me` routes stay in `auth` until step 7. After that, business edits and the money already stored use the controller in their own domain
- `src/prisma/` holds a global `PrismaModule` and the single `PrismaService` that may construct `PrismaClient`
- `src/generated/prisma/` is code Prisma generates. Do not edit it by hand
- Do not create an `index.ts` to re-export
- Do not write a comment that only narrates the next line
- A calculator is a pure function with tests. The handler loads data, then calls the function. Do not put a formula in a controller
- Install extra packages when that step says to install them, and install them yourself. Run `docker` and `prisma migrate` / `prisma generate` yourself, in the step that writes those commands
- Outside the lesson is the list at the end of [`api-spec.md`](api-spec.md): VAT, invoice email, an invoice that repeats on its own, Scottish tax, mileage, and other tax years

Routes have no `/api` prefix. Every route matches the table in the contract. The API port is `3000`.

## Check HTTP with Postman

Every HTTP request in the lesson is sent from Postman. The terminal commands you still run yourself are `npm`, `docker compose`, `prisma`, and `psql`.

Create an environment named `local`. Set the variable `baseUrl` to `http://localhost:3000`, then select this environment before every Send. URLs in the lesson are written as `{{baseUrl}}/...`.

For a JSON request, open Body, choose raw, then choose JSON. You do not type the `Content-Type` header yourself.

For a request that must know which user it is, open the Authorization tab, choose Type Bearer Token, and put the variable name, such as `{{token}}`. Postman sends the header `Authorization: Bearer ` with one space after the word Bearer.

After register or sign-in, store `accessToken` on the environment from that request's Tests tab.

```js
pm.environment.set('token', pm.response.json().accessToken);
```

Read the response status, and read the Body against that step's check.

## When it is all done

After step 14 the shape is the block below. Step 15 adds the `client/` folder.

```text
prisma/schema.prisma
prisma.config.ts
src/main.ts
src/app.module.ts
src/prisma/
src/tax-engine/     day's pay formula, tax formula, and dates
src/auth/           register, sign in, current user, password reset
src/business/       name, address, default rate
src/directory/      workplaces, clients, treatment types, guarantees, extras
src/work-days/      one day, one workplace
src/treatments/     treatment rows and the day's received total
src/expenses/       expenses
src/upload/         receipts and the 15-minute link
src/invoices/       invoices and PDF
client/             React shell of the user path
```

`client/src/pages/SignInPage.tsx` is sign-in. `RegisterPage.tsx` is at `/register`. The other pages use the file names [`20_plan_pages.md`](20_plan_pages.md) names. The shell in step 15 has a menu and empty pages that write the page name. Field details live in that page's file.

A step is done when that step's check command gives the result the file writes.

**Pass this step, then continue.** [Step 1](03_step01_understand_the_running_app.md) makes Nest answer `TheraTax. Calm books. Clear mind.` on port 3000.
