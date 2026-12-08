# TheraTax

TheraTax is a bookkeeping app for a self-employed massage therapist in the UK. It logs massage income one client at a time on a working day, logs an expense with a receipt when there is a file, issues an invoice from rows already saved, then estimates Income Tax and Class 4 National Insurance for the tax year that contains today, from 2026–27 onward.

Repository: https://github.com/Toktakk/theratax

The figures are for planning. They are not a tax return and they are not advice.

## What you can do

1. Register and sign in. Remember me keeps the session for 7 days. Leave it unticked and the session lasts 1 day. Forgot password returns a token from the API on this machine, because email is not sent.
2. Save the business name, the address for the invoice header, and a default hourly rate. A new account starts at £25. Change them later from Business settings.
3. Keep workplaces, clients, treatment types with an hourly rate, weekday and weekend guarantees, and fixed-amount extras. A new account starts at a £100 weekday guarantee and a £150 weekend guarantee.
4. Set a work day once: one date, one workplace, and any number of clients. The order in the list is that day's client number. Every row saved that day uses the same workplace.
5. Log a treatment one person at a time. Enter the client number, hours, minutes, a treatment type if there is one, and extras if there are any. The row total is the time charge plus the extras. The time charge is the minutes times the treatment type's rate. With no treatment type, the default rate is used. The log page does not ask for the rate again.
6. Money received that day is the treatment total, or that day's guarantee, whichever is higher. Monday to Friday uses the weekday guarantee. Saturday and Sunday use the weekend guarantee. A date with no treatment row does not count the guarantee as income.
7. Log an expense with a date, a payee, a detail, and an amount. Attach one JPEG, PNG, WebP, or PDF later, at most 10 MiB. The link that opens the file lasts 15 minutes. A later upload replaces the previous file. Income does not take a file.
8. Issue an invoice to a workplace or a client for one day, one week, or one month, from rows already saved. A workplace invoice adds a guarantee top-up line when that day's treatment total is below the floor. A client invoice has no guarantee line. Download a PDF and mark it paid. Paying does not create a second income row, and it does not change the tax totals.
9. Read the estimate for the tax year that contains today in London, from 6 April 2026 onward. Income is the money received on each day that has a treatment row, including the guarantee top-up. Expenses count when they are logged. Money already set aside is a figure the user types. It is stored, and it is not part of the estimate.

Money on the API is an integer number of pence. £20 is `2000`. Civil dates are `DD-MM-YYYY` in `Europe/London`. Clock times are ISO 8601.

## Screens

The client runs at http://localhost:5173.

| Path | Screen |
| --- | --- |
| `/` | Sign in, including Remember me and the path to forgot password. |
| `/register` | Create an account. After that, the app opens Business settings. |
| `/forgot-password` | Ask this machine for a reset token, then set a new password. |
| `/work-setting` | Set the date, the workplace, and the clients for that day. |
| `/dashboard` | This month's totals, tax-year profit, and recent activity. |
| `/log` | Log a treatment one person at a time. |
| `/income` | Treatment rows for the requested tax year. The guarantee top-up is not a row here. |
| `/expenses` | Expenses, and a receipt on a row when there is a file. |
| `/invoices` | Preview, issue, mark paid, and download a PDF. |
| `/tax` | Estimated tax for the requested tax year, and money already set aside. |
| `/directory` | Workplaces, clients, treatment types, guarantees, and extras. |
| `/settings` | Account, business name, address, and the default hourly rate. |

With no token, the only screens are sign in, register, and forgot password. With a token, the sidebar leads to the other screens.

Screenshots will be added under `docs/screenshots/`. The slots below are empty for now.

<table>
  <tr>
    <td align="center" width="50%">
      <!-- docs/screenshots/loginPage.png -->
      <br>
      <strong>Sign in</strong>
    </td>
    <td align="center" width="50%">
      <!-- docs/screenshots/registerPage.png -->
      <br>
      <strong>Create an account</strong>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <!-- docs/screenshots/workDayPage.png -->
      <br>
      <strong>Work day</strong>
    </td>
    <td align="center" width="50%">
      <!-- docs/screenshots/logPage.png -->
      <br>
      <strong>Log a treatment</strong>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <!-- docs/screenshots/dashboardPage.png -->
      <br>
      <strong>Dashboard</strong>
    </td>
    <td align="center" width="50%">
      <!-- docs/screenshots/directoryPage.png -->
      <br>
      <strong>Workplaces and clients</strong>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <!-- docs/screenshots/invoicesPage.png -->
      <br>
      <strong>Invoices</strong>
    </td>
    <td align="center" width="50%">
      <!-- docs/screenshots/taxPage.png -->
      <br>
      <strong>Estimated tax</strong>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <!-- docs/screenshots/invoiceExample.png -->
      <br>
      <strong>Invoice PDF</strong><br>
      A workplace invoice built from the treatment rows in that period, with a guarantee top-up line when the day's total is below the floor.
    </td>
  </tr>
</table>

A signed-in session is a bearer token sent as `Authorization: Bearer <token>`. Remember me stores it in `localStorage` for 7 days. Leave it unticked and it stays in `sessionStorage` for 1 day. Register stores a 7-day token. Log out deletes that session, so the token stops working. Resetting the password deletes that account's old sessions.

## Stack

- API: NestJS 12, TypeScript, Node.js 24, ESM (`"type": "module"`)
- Database: PostgreSQL 16 through Prisma 7
- Receipt files: S3-compatible storage (MinIO in Docker)
- PDF: pdf-lib
- Client: React 19, React Router 7, Vite

Nest fits a small API that checks every request: validation on the body, a session on the route, and one folder per job. Prisma is the only way the app talks to PostgreSQL. Receipt bytes stay in MinIO, outside the money rows, and the API hands out a link that lasts 15 minutes. The day's pay, the tax, and the invoice lines are pure functions, so those figures can be tested without HTTP.

A spreadsheet can hold the same rows. This API keeps each therapist's rows on their own account, rejects a date outside the tax year, and leaves the logged treatment in place when an invoice is issued or paid. Keeping the books only in the browser would drop them with that browser profile. Docker on this machine avoids a paid host for the build. The client calls `http://localhost:3000`, and CORS allows `http://localhost:5173` only.

There is no `/api` prefix. The HTTP contract is [`docs/api-spec.md`](docs/api-spec.md). The user path is [`docs/01_user_flow.md`](docs/01_user_flow.md).

## Prerequisites

- Node.js 24
- Docker, for Postgres and MinIO

## Run it locally

From the repository root:

```bash
docker compose up -d
npm install
npm install --prefix client
```

Create `.env` in the repository root. Do not commit it.

```
DATABASE_URL=postgresql://theratax:theratax@localhost:5432/theratax_dev
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=theratax
S3_SECRET_KEY=theratax-secret
S3_BUCKET=receipts
```

Those database and MinIO passwords match `docker-compose.yml`. They are for this machine only.

Apply the schema and generate the Prisma client. The generated client is not in git.

```bash
npx prisma migrate dev
npx prisma generate
```

Start the API (port 3000) and the client (port 5173) in two terminals:

```bash
npm run start:dev
```

```bash
npm run dev --prefix client
```

`GET http://localhost:3000/` returns `TheraTax. Calm books. Clear mind.` That is the process check. Product routes are listed in the API spec. The browser allows the client origin `http://localhost:5173` only.

On startup the API creates the receipts bucket if it is missing. MinIO's console is http://localhost:9001 (user `theratax`, password `theratax-secret`).

## Tests

```bash
npm test
```

`npm test` runs the day-pay and tax unit tests. Those functions do not talk to the database. HTTP checks are the requests in each step file, sent to `http://localhost:3000`.

| Group | Input | Expected |
| --- | --- | --- |
| Normal use | Register, then sign in with Remember me | 201 and 200. The body has no `passwordHash`. Remember me lasts 7 days. Unticked lasts 1 day. |
| Normal use | One work day, then one treatment, then the day's summary | The row total is the time charge plus extras. With at least one row, money received is the treatment total or that day's guarantee, whichever is higher. |
| Normal use | Preview and issue a workplace invoice, then mark it paid | The PDF stays available. No second treatment row. A second bill for that recipient and period is 409. Paying again is 409. |
| Normal use | Tax summary before and after that invoice is paid | The totals do not change. Income is the day's received amount, including any guarantee top-up. |
| Important rule | A date with no treatment row | Money received is 0. The guarantee may still be shown as the floor. |
| Important rule | Upload a JPEG, PNG, WebP, or PDF, then a text file | A complete file up to 10 MiB is stored. Anything else is 400 and the expense row stays. The link lasts 15 minutes. |
| Bad input | An unknown field, an empty payee, or an amount that is not a positive integer | 400 with the field message. |
| Bad input | A date in an unsupported tax year, or a tax year before 2026 or after the London current year | 400. |
| Boundary | Save the same workplace name twice, then open that id as another user | The duplicate is 409. The other user gets 404. |
| Install | `docker compose up -d`, install, migrate, generate, start the API and the client | `GET /` is `TheraTax. Calm books. Clear mind.` and the client opens at port 5173. |

## Layout

```
src/auth/            register, sign in, session, password reset
src/business/        name, address, default hourly rate
src/directory/       workplaces, clients, treatment types, guarantees, extras
src/work-days/       one day, one workplace, clients in order
src/treatments/      one person at a time, and the day's received total
src/expenses/        one expense per request
src/upload/          receipt files and 15-minute links
src/invoices/        invoices from saved rows, and the PDF
src/tax-engine/      day's pay, tax, and tax-year dates
src/prisma/          the only place that constructs the Prisma client
prisma/schema.prisma
client/src/pages/    the screens above
docs/api-spec.md     HTTP contract
```

Handlers load rows and call pure functions for the day's pay, the tax, and the invoice lines. Those functions do not talk to the database.

## Tax rules this build uses

A tax year runs from 6 April to 5 April. Supported years run from 2026 through the tax year that contains today in London. An integer outside that range is rejected. A date in an unsupported year is rejected.

The 2026–27 card is for England, Wales, and Northern Ireland. A later year that is already open and has no card of its own uses the latest card loaded, and the estimate says so. Scottish Income Tax is not applied. Trading profit is treated as the only income. On the 2026–27 card the personal allowance is £12,570, applied in full, and it is not tapered.

| Band of taxable profit | Income Tax | Class 4 |
| --- | --- | --- |
| £0 to £12,570 | 0% | 0% |
| above £12,570 to £50,270 | 20% | 6% |
| above £50,270 to £125,140 | 40% | 2%, continuing as one slice above £50,270 |
| above £125,140 | 45% | the same 2% slice |

Each band is rounded half away from zero, then the bands are added. Class 4 at 2% is not split at £125,140.

- Income counts when a work day has at least one treatment log, including any guarantee top-up. Expenses count when they are logged. Marking an invoice paid does not change these totals.
- Class 4 National Insurance is included in the estimate. Class 2 is not. At or above £7,105 it is treated as paid. Below that, voluntary Class 2 is £3.65 a week and is not added here.
- Student loans, pension contributions, Marriage Allowance, and other reliefs are not applied.
- A loss is still shown as negative. Tax on a loss is 0.

The locked example is a profit of £20,000 with no expenses: Income Tax £1,486.00, Class 4 £445.80, estimated total £1,931.80.

## Out of scope

VAT, emailing an invoice, an invoice that repeats on its own, Scottish tax, student loans, mileage and a car-cost method, a bonus typed on a row, and expense categories.

## User stories

1. A therapist registers, and can keep the session for 7 days or for this tab only, so signing in again is a choice.
2. A therapist saves the business name, address, and default rate, and corrects them later, so the invoice header and the fallback rate stay current.
3. A therapist keeps workplaces, clients, treatment rates, guarantees, and extras once, so a later day reuses them.
4. A therapist sets one workplace and an ordered list of clients for a day, so each treatment row uses that day's client number.
5. A therapist logs one person at a time, so the row total is the time charge plus the selected extras, once.
6. A therapist sees the day's money as the treatment total or that day's guarantee, whichever is higher, and a day with no row stays at zero.
7. A therapist logs an expense and attaches one JPEG, PNG, WebP, or PDF, so they can open that receipt later from a short-lived link.
8. A therapist bills a workplace or a client for a day, a week, or a month from rows already saved, downloads the PDF, and marks it paid, so the work is not recorded a second time.
9. A therapist reads the estimate for a supported tax year, so they can plan, knowing the figure is not a tax return.

## Acceptance

- Register, sign in with or without Remember me, reset a password with the token this machine returns, and change the business details later.
- One treatment is one request. The row total is the time charge plus extras. With no treatment type, the default rate is used.
- With at least one treatment row, money received is the higher of the treatment total and that day's guarantee. With no row, money received is 0.
- A receipt is a complete JPEG, PNG, WebP, or PDF up to 10 MiB. Any other file is rejected and the expense row stays. The link lasts 15 minutes.
- An invoice is built from treatment rows already logged for one recipient and one day, week, or month. A workplace bill includes a guarantee top-up when that day is below the floor. A client bill does not. Paying it does not add a treatment row and does not change the tax totals. A second bill for that same recipient and period is rejected.
- The tax summary accepts each year from 2026 through the tax year that contains today in London. Income counts when the day has a treatment row, including the top-up. Expenses count when they are logged.

## AI and sources

Cursor’s coding agent was used to draft, review, and edit parts of the app, the tests, and this README. Generated code was kept where it matched [`docs/api-spec.md`](docs/api-spec.md) and the tests. No `.env` file and no real client records were pasted into a prompt. The author is responsible for the behaviour and for the figures.

Screenshots in `docs/screenshots/` are captures of this app. The day's pay and the tax rules are the ones in the section above, implemented in `src/tax-engine/`. Invoice PDFs are built with pdf-lib. The screens and styles live in `client/src/`. The files under `docs/` that are numbered as steps are the build notes for this project.
