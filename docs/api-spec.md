# TheraTax HTTP contract

This file is the contract every step refers to. Routes have no `/api` prefix. The port is `3000`. Money is an integer number of pence. Civil dates are `DD-MM-YYYY`. Clock times are ISO 8601.

A request that must know the user uses the header `Authorization: Bearer <token>`. No token, an unknown token, or an expired token gets `401` and `message` is `Unauthorized`.

`taxYear` is the calendar year of 6 April. `taxYear=2026` means 6 April 2026 to 5 April 2027, and any integer year uses the same rule. A supported year runs from the first rate card (2026) through the tax year that contains today's date in `Europe/London`. A value that is not an integer is rejected by `ValidationPipe`, so `message` is an array of strings. An integer outside that range gets `400` and `message` is `Tax year is not supported`. A civil date belongs to the tax year that contains it: on or after 6 April, that calendar year; before 6 April, the previous calendar year. A date whose tax year is outside the supported range gets `400` and `message` is `Date is outside a supported tax year`. Responses name the year as `YYYY-YY`, for example `2026-27`. `periodStart` and `periodEnd` are the window of the requested year, as `DD-MM-YYYY`.

Errors have two shapes.

- `ValidationPipe` rejects the body: status `400` and `message` is an array of strings
- The code rejects it itself: `message` is a single string

A field the contract does not list in the body is rejected, because the pipe sets `forbidNonWhitelisted`. The client cannot send a money total the server must calculate itself.

## User in the response

```json
{
  "id": 1,
  "email": "emma@theratax.co.uk",
  "name": "Emma Harris",
  "businessName": null,
  "addressLine1": null,
  "addressLine2": null,
  "city": null,
  "postcode": null,
  "defaultHourlyRatePence": 2500,
  "weekdayGuaranteePence": 10000,
  "weekendGuaranteePence": 15000,
  "taxSetAsidePence": 0
}
```

There is no `passwordHash` in JSON. Business fields are `null` until they are saved. The default rate is born with the account at `2500`. The guarantees are born at `10000` and `15000`, even though the route that edits those values arrives in a later step. A column is added in the step that owns it. Before that step, the `GET /users/me` response still has no key for a column that does not exist yet. Step 6 has only `id`, `email`, and `name`. Step 7 adds the business fields and `defaultHourlyRatePence`. Step 8 adds the two guarantee fields. Step 13 adds `taxSetAsidePence`.

## Route table

| Method | Path | Step | Meaning |
| --- | --- | --- | --- |
| GET | `/` | 1 | The process is alive. The body is `TheraTax. Calm books. Clear mind.` |
| POST | `/auth/register` | 6 | Register, then receive a 7-day token |
| POST | `/auth/login` | 6 | Sign in |
| POST | `/auth/logout` | 6 | Delete the current session |
| POST | `/auth/forgot-password` | 6 | Email a reset link when the account exists |
| POST | `/auth/reset-password` | 6 | Set a new password with the token from that link |
| GET | `/users/me` | 6 | The user of the token |
| PATCH | `/users/me/business` | 7 | Name, address, and the default rate |
| GET | `/directory` | 8 | Workplaces, clients, treatment types, extras, and guarantees in one payload |
| POST | `/workplaces` | 8 | Add a workplace |
| GET | `/workplaces` | 8 | My workplaces |
| PATCH | `/workplaces/:id` | 8 | Edit the name |
| DELETE | `/workplaces/:id` | 8 | Delete when no work day refers to it |
| POST | `/clients` | 8 | Add a client |
| GET | `/clients` | 8 | My clients |
| PATCH | `/clients/:id` | 8 | Edit the name |
| DELETE | `/clients/:id` | 8 | Delete when no work day or treatment row refers to it |
| POST | `/treatment-types` | 8 | Add a treatment type with a rate |
| GET | `/treatment-types` | 8 | List treatment types |
| PATCH | `/treatment-types/:id` | 8 | Edit the name or the rate |
| DELETE | `/treatment-types/:id` | 8 | Delete when no treatment row refers to it |
| POST | `/additional-fees` | 8 | Add a fixed-amount extra |
| GET | `/additional-fees` | 8 | List extras |
| PATCH | `/additional-fees/:id` | 8 | Edit the name or the amount |
| DELETE | `/additional-fees/:id` | 8 | Delete when no treatment row refers to it |
| GET | `/pay-rules` | 8 | The two guarantees |
| PATCH | `/pay-rules` | 8 | Edit the guarantees |
| PUT | `/work-days` | 9 | Set or overwrite a work day |
| GET | `/work-days?date=` | 9 | Read one work day |
| POST | `/work-days/:date/logs` | 10 | Log one person's treatment |
| PATCH | `/work-days/:date/logs/:id` | 10 | Change the hours and minutes of a saved row |
| GET | `/work-days/:date/summary` | 10 | The day's rows and money received |
| GET | `/income?taxYear=2026` | 10 | The year's income, from treatment rows |
| POST | `/expenses` | 11 | Log an expense |
| GET | `/expenses?taxYear=2026` | 11 | The year's expenses |
| GET | `/expenses/:id` | 11 | One row |
| POST | `/expenses/:id/receipt` | 12 | Attach one file |
| GET | `/expenses/:id/receipt` | 12 | A 15-minute link |
| GET | `/tax/summary?taxYear=2026` | 13 | The estimate |
| PATCH | `/users/me/tax-set-aside` | 13 | Money already set aside |
| GET | `/dashboard` | 13 | Totals for the dashboard |
| POST | `/invoices/preview` | 14 | See the lines before saving |
| POST | `/invoices` | 14 | Issue an invoice |
| GET | `/invoices` | 14 | List invoices |
| GET | `/invoices/:id` | 14 | One invoice |
| GET | `/invoices/:id/pdf` | 14 | The PDF file |
| POST | `/invoices/:id/pay` | 14 | Mark it paid |

Someone else's row gets `404`, not `403`. A duplicate name inside the same account gets `409`.

## Register and sign in

`POST /auth/register`

```json
{ "name": "Emma Harris", "email": "emma@theratax.co.uk", "password": "correct-horse" }
```

`name` is not empty after trimming. `email` is an email. `password` is at least 8 characters. A duplicate email gets `409` and `message` is `Email is already registered`. Success is `201`.

```json
{
  "user": { "id": 1, "email": "emma@theratax.co.uk", "name": "Emma Harris" },
  "accessToken": "hex",
  "expiresAt": "2026-12-08T02:00:00.000Z"
}
```

The session from register lasts 7 days.

`POST /auth/login`

```json
{ "email": "emma@theratax.co.uk", "password": "correct-horse", "rememberMe": true }
```

`rememberMe` is a boolean. If it is `true`, the session lasts 7 days. If it is `false`, it lasts 1 day. A wrong email or password gets `401` and `message` is `Email or password is wrong`. Success is `200`, in the same shape as register.

`POST /auth/logout` has no body. Success is `204`. That token cannot be used again.

`POST /auth/forgot-password`

```json
{ "email": "emma@theratax.co.uk" }
```

It returns `200` whenever the email passes validation and reset mail is configured. The body is the same whether or not the account exists. There is no `resetToken` in the response.

```json
{ "message": "If that email is registered, a reset link is on its way." }
```

If the account exists, the API stores a SHA-256 hash of a new token, then emails a link `{CLIENT_ORIGIN}/forgot-password?token=...`. The raw token lasts 30 minutes and can be used once. If `RESEND_API_KEY`, `MAIL_FROM`, or `CLIENT_ORIGIN` is missing, the status is `503` and `message` is `Password reset email is not configured`. If Resend cannot send the message, the status is `503` and `message` is `Could not send the reset email`.

`POST /auth/reset-password`

```json
{ "token": "hex", "password": "new-password" }
```

An unknown, expired, or already used token gets `400` and `message` is `Reset token is not valid`. Success is `200` and `{ "ok": true }`. The new password is at least 8 characters. That account's old sessions are deleted.

## Business

`PATCH /users/me/business` sends only the fields to change.

```json
{
  "businessName": "Emma Harris Massage",
  "addressLine1": "12 Quiet Lane",
  "addressLine2": "",
  "city": "Bristol",
  "postcode": "BS1 4ST",
  "defaultHourlyRatePence": 2500
}
```

A string that is sent must not be empty after trimming, except `addressLine2`, which may be empty. `defaultHourlyRatePence` is an integer greater than 0. Success is `200`, as the full user for the steps reached so far.

## Directory

Names of workplaces, clients, treatment types, and extras are unique inside one account. Compare after trimming, and ignore letter case. A duplicate gets `409` and `message` is `Name is already saved`.

`POST /workplaces` returns `201`.

```json
{ "name": "Solace Spa" }
```

```json
{ "id": 1, "name": "Solace Spa" }
```

`PATCH /workplaces/:id` accepts `{ "name": "Stillpoint Clinic" }` and returns `200` in the same shape. `DELETE` returns `204`. If a work day refers to it, the result is `409` and `message` is `Workplace is used by a work day`.

Clients use the same shape at `/clients`. Delete is refused when the client is selected on a work day or has a treatment row. Once referenced, the result is `409` and `message` is `Client is used by a work day`.

`POST /treatment-types`

```json
{ "name": "Deep tissue", "hourlyRatePence": 2500 }
```

`hourlyRatePence` is an integer greater than 0. The response adds `hourlyRatePence`. Delete is refused when a treatment row refers to it. The result is `409` and `message` is `Treatment type is used by a log`.

`POST /additional-fees`

```json
{ "name": "Pregnancy massage", "amountPence": 200 }
```

`amountPence` is an integer greater than or equal to 0. The response adds `amountPence`. Delete is refused when a treatment row refers to it. The result is `409` and `message` is `Additional fee is used by a log`.

`GET /pay-rules`

```json
{ "weekdayGuaranteePence": 10000, "weekendGuaranteePence": 15000 }
```

`PATCH /pay-rules` accepts these two fields. Both are integers greater than or equal to 0.

`GET /directory`

```json
{
  "workplaces": [{ "id": 1, "name": "Solace Spa" }],
  "clients": [{ "id": 4, "name": "Maya Collins" }],
  "treatmentTypes": [{ "id": 1, "name": "Deep tissue", "hourlyRatePence": 2500 }],
  "additionalFees": [{ "id": 1, "name": "Pregnancy massage", "amountPence": 200 }],
  "payRules": { "weekdayGuaranteePence": 10000, "weekendGuaranteePence": 15000 }
}
```

Lists are ordered by `id` ascending.

## Work day

`PUT /work-days`

```json
{
  "occurredOn": "18-11-2026",
  "workplaceId": 1,
  "clientIds": [4, 5]
}
```

`workplaceId` may be omitted. `clientIds` may be an empty array. At least one of them is required: a workplace, one or more clients, or both. `clientIds` has no duplicate ids. The order in the array is the client number: the first item is number 1. A workplace or client that does not belong to this account gets `404`. Sending neither gets `400` and `message` is `Choose a workplace or at least one client`.

One user can have one work day per `occurredOn`. Calling again overwrites the workplace and the client list. The result is `200`. `workplace` is `null` when the day has clients only.

```json
{
  "occurredOn": "18-11-2026",
  "workplace": { "id": 1, "name": "Solace Spa" },
  "clients": [
    { "clientNumber": 1, "id": 4, "name": "Maya Collins" },
    { "clientNumber": 2, "id": 5, "name": "Nora Ellis" }
  ]
}
```

If a treatment row on that day points at a client who is not in the new list, the result is `409` and `message` is `A saved treatment still uses that client`. If an invoice covers this day and the previous workplace, or a client who has a row on this day, the result is `409` and `message` is `That day is already on an invoice`.

`GET /work-days?date=18-11-2026` returns the same shape when that day exists. If it does not, the result is `404` and `message` is `Work day was not found`.

## Treatment rows

`POST /work-days/18-11-2026/logs`

```json
{
  "clientNumber": 1,
  "hours": 1,
  "minutes": 30,
  "treatmentTypeId": 1,
  "additionalFeeId": 1
}
```

`hours` is an integer greater than or equal to 0. `minutes` is an integer from 0 to 59. Total minutes must be greater than 0. `treatmentTypeId` and `additionalFeeId` may be omitted. When the treatment type is omitted, the user's `defaultHourlyRatePence` is used. `clientNumber` may be omitted when the work day has a workplace. The server then assigns the next number, `Client 1`, `Client 2`, and so on. `clientId` may be sent instead of `clientNumber` on that same day. The client must be on the work day, and the next number is saved under that name. A client who already has a row gets `409` and `message` is `That client is already logged`. A `clientId` that is not on the day gets `404`. Omitting `clientNumber` on a day with no workplace gets `400` and `message` is `Enter a client number.`

When `clientNumber` is sent, it must match the order set on that day. Otherwise the result is `400` and `message` is `Client number is not on this work day`. The same number on the same day gets `409` and `message` is `That client number is already logged`. No work day gets `404`.

The server calculates the money. The client cannot send `amountPence`.

Total minutes are `hours * 60 + minutes`. The rate is the treatment type's rate, or the default rate. `basePence` is half-away-from-zero rounding of `ratePence * totalMinutes / 60`. The rounding method: take the quotient with the fraction cut off. If the remainder is greater than or equal to half the divisor, add one penny. `feePence` is the extra's amount, or 0. `amountPence` is `basePence + feePence`.

The example the tests lock: 90 minutes at 2500 pence an hour gives `basePence` of `3750`. Plus an extra of `200`, `amountPence` is `3950`.

Success is `201`.

```json
{
  "id": 1,
  "occurredOn": "18-11-2026",
  "clientNumber": 1,
  "client": { "id": 4, "name": "Maya Collins", "automatic": false },
  "workplace": { "id": 1, "name": "Solace Spa" },
  "treatmentType": { "id": 1, "name": "Deep tissue", "hourlyRatePence": 2500 },
  "additionalFee": { "id": 1, "name": "Pregnancy massage", "amountPence": 200 },
  "hours": 1,
  "minutes": 30,
  "basePence": 3750,
  "feePence": 200,
  "amountPence": 3950
}
```

When there is no treatment type, `treatmentType` is `null`. When there is no extra, `additionalFee` is `null`. `client.automatic` is true when the server numbered that person at a workplace. The income table collapses those rows by workplace and day. A named client has `automatic` false and stays a separate row.

`PATCH /work-days/18-11-2026/logs/1`

```json
{
  "hours": 0,
  "minutes": 30
}
```

`hours` and `minutes` follow the same rules as `POST`. The server recalculates `basePence` and `amountPence` from the row's existing treatment type and extra. Success is `200` in the treatment-row shape. A missing row, or a row that is not on that day, gets `404`. If that day is already on an invoice, the result is `409` and `message` is `That day is already on an invoice`.

`GET /work-days/18-11-2026/summary`

```json
{
  "occurredOn": "18-11-2026",
  "weekend": false,
  "logs": [],
  "earnedPence": 3950,
  "guaranteePence": 10000,
  "receivedPence": 10000,
  "topUpPence": 6050,
  "massageMinutes": 90
}
```

`logs` are ordered by `clientNumber`. `earnedPence` is the sum of `amountPence`. `guaranteePence` is always the guarantee that applies to that day, so the screen can show the floor. Saturday and Sunday in `Europe/London` use `weekendGuaranteePence`. Other days use `weekdayGuaranteePence`.

If `logs` is empty, `receivedPence` and `topUpPence` are 0. If there is at least one row, `receivedPence` is the higher of `earnedPence` and `guaranteePence`, and `topUpPence` is `receivedPence - earnedPence`.

`GET /income?taxYear=2026` returns `{ "taxYear": "2026-27", "rows": [ ... ] }`. Each row is the treatment-row shape above. Order by `occurredOn` from newest to oldest, then by `clientNumber`. The guarantee top-up is not included. The top-up lives in the day's summary and in tax.

## Expenses

`POST /expenses`

```json
{
  "occurredOn": "16-11-2026",
  "payee": "The Linen Co.",
  "detail": "Towels and oils",
  "amountPence": 8640
}
```

`payee` and `detail` are not empty. `amountPence` is an integer greater than 0. Success is `201`.

```json
{
  "id": 1,
  "occurredOn": "16-11-2026",
  "payee": "The Linen Co.",
  "detail": "Towels and oils",
  "amountPence": 8640,
  "hasReceipt": false
}
```

`GET /expenses?taxYear=2026` returns `{ "taxYear": "2026-27", "rows": [] }`. Order by date from newest to oldest, then by `id` descending. `GET /expenses/:id` returns one row. Otherwise `404`.

## Receipts

`POST /expenses/:id/receipt` is `multipart/form-data`. The file field is named `file`. It accepts a complete JPEG, PNG, WebP, or PDF, at most 10 MiB. The extension is not enough. The leading bytes must be checked.

- JPEG starts with `FF D8 FF`
- PNG starts with the eight-byte PNG signature
- WebP has `RIFF` at the start and `WEBP` at byte 8
- PDF starts with `%PDF-` and contains `%%EOF` in the file

Any other file gets `400` and `message` is `Receipt must be a JPEG, PNG, WebP, or PDF`. The expense row stays. The next upload overwrites the previous file.

Success is `201`.

```json
{ "expenseId": 1, "contentType": "image/jpeg", "byteSize": 12034 }
```

`GET /expenses/:id/receipt` returns `200`.

```json
{ "url": "http://localhost:9000/...", "expiresAt": "2026-12-01T02:15:00.000Z" }
```

The link lasts 15 minutes. No file gets `404` and `message` is `Receipt was not found`. After this step, `hasReceipt` on an expense is `true` when a file exists.

## Tax and dashboard

Year income is the sum of `receivedPence` for every work day in that year. A date with no treatment row is not added. Expenses are the sum of `amountPence` in that year. Paying an invoice does not change these two totals.

`GET /tax/summary?taxYear=2026`

The function receives totals that are already summed, and the `taxYear` start year. It does not receive the list of rows. The window comes from that year: 6 April through 5 April. The band bounds and the percentages come from the rate card for that year. The table below is the 2026 card. A later open year with no card of its own uses the latest card whose start year is not after the requested year.

| Band of taxable profit | Income Tax | Class 4 |
| --- | --- | --- |
| £0 to £12,570 | 0% | 0% |
| above £12,570 to £50,270 | 20% | 6% |
| above £50,270 to £125,140 | 40% | 2%, continuing as one slice above £50,270 |
| above £125,140 | 45% | the same 2% slice |

The bounds in pence are `1_257_000`, `5_027_000`, and `12_514_000`. Round each band: multiply by the rate, divide by 100, then round half away from zero when the remainder is greater than or equal to 50, then add the bands. Class 4 at 2% is not split at £125,140.

The example the tests lock. Profit of £20,000 is `2_000_000` pence, with no expenses.

- The basic-rate slice is `743_000` long
- Income Tax is `148_600`
- Class 4 is `44_580`
- The estimated total `193_180` is £1,931.80
- Class 2 is treated as paid, because it is above £7,105 (`710_500` pence), but it is not added into `estimatedTaxOwedPence`

Another example. Profit of `5_027_025` pence gives Income Tax `754_010`, Class 4 `226_201`, and an estimated total of `980_211`. A loss is still shown as negative. Tax is 0.

The response:

```json
{
  "taxYear": "2026-27",
  "periodStart": "06-04-2026",
  "periodEnd": "05-04-2027",
  "incomePence": 2000000,
  "allowableExpensesPence": 0,
  "netProfitPence": 2000000,
  "taxableProfitPence": 2000000,
  "incomeTaxPence": 148600,
  "class4NationalInsurancePence": 44580,
  "estimatedTaxOwedPence": 193180,
  "class2": { "treatedAsPaid": true, "voluntaryWeeklyPence": 365 },
  "taxSetAsidePence": 0,
  "assumptions": [],
  "disclaimer": "TheraTax produces estimated tax figures for planning purposes only and is not a substitute for formal accounting or tax advice."
}
```

`assumptions` has these five paragraphs, in this order. When the requested year has its own card, the characters match, including the dash `–` in `2026–27`. Paragraphs 1, 2, and 5 are built from the card that was used. Paragraphs 3 and 4 stay as written here.

1. `Rates are for England, Wales, and Northern Ireland for 2026–27. Scottish Income Tax is not applied.`
2. `Trading profit is treated as the user's only income. The personal allowance of £12,570 is applied in full and is not tapered.`
3. `Income counts when a work day has at least one treatment log, including any guarantee top-up. Expenses count when they are logged. Marking an invoice paid does not change these totals.`
4. `Student loans, pension contributions, Marriage Allowance, and other reliefs are not applied.`
5. `Class 2 National Insurance is not included in estimated tax owed. At or above £7,105 it is treated as paid. Below that, voluntary Class 2 is £3.65 a week and is not added here.`

When the requested year is open and has no card of its own, paragraph 1 names both years. For a 2027 request that still uses the 2026 card, paragraph 1 is `Rates are for England, Wales, and Northern Ireland for 2026–27, used because 2027–28 rates are not loaded. Scottish Income Tax is not applied.` Paragraphs 2 and 5 use the amounts on the card that was used.

`PATCH /users/me/tax-set-aside` accepts `{ "taxSetAsidePence": 370000 }`, an integer greater than or equal to 0. It returns `200` as `{ "taxSetAsidePence": 370000 }`.

`GET /dashboard` uses today's date in `Europe/London`.

```json
{
  "today": "01-12-2026",
  "incomeThisMonthPence": 0,
  "expenseThisMonthPence": 0,
  "incomeLastMonthPence": 0,
  "profitTaxYearPence": 0,
  "estimatedTaxOwedPence": 0,
  "cashflow": [{ "month": "2026-07", "incomePence": 0, "expensePence": 0 }],
  "receiptsFiled": 0,
  "receiptsTotal": 0,
  "taxYearProgress": 0.65,
  "recent": []
}
```

This month and last month are clipped to the tax year that contains today in `Europe/London`. A month's income is the sum of `receivedPence` for the days in that month. `cashflow` is the six most recent calendar months that overlap that tax year, from oldest to newest. `taxYearProgress` is the share of days from 6 April of that year up to today, divided by the number of days in the window. If today is before 6 April 2026, it is `0`. `recent` may have ten rows, mixing treatment rows and expenses, ordered by date from newest to oldest. Automatic clients at a workplace collapse to one row for that workplace on that day. `title` is the workplace name, `detail` is the client count, and `amountPence` is the sum of those treatment charges. A named client stays a separate row. The ten rows are chosen after that grouping.

```json
{
  "kind": "treatment",
  "occurredOn": "18-11-2026",
  "title": "Maya Collins",
  "detail": "Deep tissue",
  "amountPence": 3950
}
```

A workplace day uses the same shape. Five automatic clients at Solace Spa on that day:

```json
{
  "kind": "treatment",
  "occurredOn": "18-11-2026",
  "title": "Solace Spa",
  "detail": "5 clients",
  "amountPence": 12500
}
```

An expense uses `kind` of `expense`, `title` as the payee, `detail` as the detail, and `amountPence` as the amount paid.

## Invoices

`POST /invoices/preview` and `POST /invoices` accept the same body.

```json
{
  "recipientType": "workplace",
  "recipientId": 1,
  "periodKind": "day",
  "periodStart": "18-11-2026"
}
```

`recipientType` is `workplace` or `client`. `periodKind` is `day`, `week`, or `month`. The recipient must belong to this account.

A day period: `periodEnd` equals `periodStart`. A week period: the server uses the Monday-to-Sunday calendar week of `periodStart` in `Europe/London`, then clips it to the tax year. The date 18-11-2026 falls in 16-11-2026 to 22-11-2026. 6 April 2026 is a Monday, so that week is the whole week of 6 to 12 April 2026. The week of 5 April 2027 is left with 5 April 2027 alone, because the tax year ends that day. A month period: the server uses the calendar month of `periodStart`, clipped to the tax year. April 2026 is therefore 6 to 30 April 2026, and April 2027 is 1 to 5 April 2027.

Workplace lines are the treatment rows of work days whose workplace matches and whose date is inside the period, ordered by date then by client number. If a day has `topUpPence` greater than 0, append one line after that day's rows. The description is `Guarantee top-up` and the amount is `topUpPence`. Client lines are that client's treatment rows in the same period. There is no guarantee line.

No rows gets `400` and `message` is `No treatments in that period`.

An example line:

```json
{
  "description": "Maya Collins, Deep tissue, 1h 30m",
  "amountPence": 3950,
  "occurredOn": "18-11-2026"
}
```

With no treatment type, write `Default rate` in place of the treatment type name.

`preview` returns `200` and does not save.

```json
{
  "recipientType": "workplace",
  "recipientName": "Solace Spa",
  "periodStart": "18-11-2026",
  "periodEnd": "18-11-2026",
  "lines": [],
  "amountPence": 10000
}
```

`POST /invoices` returns `201` and adds `id`, `number`, `issuedOn`, `dueOn`, and `status`. Numbers start at `INV-0001` and increase by one inside that account. `issuedOn` is today in London. `dueOn` is 14 days after that day. `status` starts at `sent`. The same recipient and the same `periodStart` with `periodEnd` get `409` and `message` is `An invoice already exists for that recipient and period`. Issuing an invoice does not create a new treatment row.

`GET /invoices` orders by `issuedOn` from newest to oldest. The `status` in the response is `sent`, `paid`, or `overdue`. The value `overdue` is calculated when the stored `status` is `sent` and `dueOn` is before today in London. The word overdue is not stored in the database.

`POST /invoices/:id/pay` has no body. It returns `200`. It sets the stored `status` to `paid` and `paidOn` to today in London. Paying again gets `409` and `message` is `Invoice is already paid`. No extra income row is created.

`GET /invoices/:id/pdf` returns `200` and `Content-Type` is `application/pdf`. The bytes contain the invoice number, the recipient name, and the total. The header uses `businessName` and the address when they exist. If there is no business name yet, use the account `name`.

## Outside the contract

There is no VAT. Invoices are not emailed. There is no invoice that appears on its own every month. There is no Scottish tax. There is no student loan. There is no mileage. There is no car-cost method. There is no bonus typed onto a row. There is no expense category.

**Pass this step, then continue.** The build order is the [build plan](02_project_plans.md). [Step 1](03_step01_understand_the_running_app.md) is where the app starts.
