# TheraTax

[ภาษาไทย](README.th.md)

TheraTax is a bookkeeping app for a self-employed massage therapist in the United Kingdom. It records treatment income one client at a time, logs expenses with an optional receipt, issues an invoice from rows already saved, and estimates Income Tax and Class 4 National Insurance for the tax year that contains today, from 2026–27 onward.

The figures are for planning. They are an estimate, not a tax return and not advice.

## What you can do

- Register and sign in. Remember me keeps the session for 7 days. Leave it unticked and the session lasts 1 day. Forgot password emails a reset link. The API does not return the token.
- Save the business name, the address printed on an invoice, and a default hourly rate. A new account starts at £25.
- Keep workplaces, clients, treatment types with an hourly rate, weekday and weekend guarantees, and fixed extras. A new account starts at a £100 weekday guarantee and a £150 weekend guarantee.
- Set one work day: one date, one workplace, and any number of clients. The order in the list is that day's client number.
- Log a treatment one person at a time. Hours may be left empty for a visit under one hour. A saved row can have its time changed later. The row total is the time charge plus any extra. With no treatment type, the default hourly rate is used.
- Money received on a day with at least one treatment is the treatment total or that day's guarantee, whichever is higher. A date with no treatment row stays at zero.
- Log an expense with a date, payee, detail, amount, and category. Attach one JPEG, PNG, WebP, or PDF, up to 10 MiB. The link that opens the file lasts 15 minutes.
- Issue an invoice to a workplace or a client for one day, one week, or one month, from rows already saved. Download a PDF and mark it paid. Paying does not create a second income row, and it does not change the tax totals.
- Read this month on the dashboard, and the estimate for a supported tax year. Income, Expenses, and Tax summary can switch among the supported years. Money set aside is a figure you type. It is stored, and it is not part of the estimate.

## Screens

The client runs at http://localhost:5173. With no session, the only screens are sign in, register, and forgot password.

| Path | Screen |
| --- | --- |
| `/` | Sign in |
| `/register` | Create an account. After that, the app opens Business settings. |
| `/forgot-password` | Ask for a reset email, then set a new password from the link. |
| `/work-setting` | Set the date, the workplace, and the clients for that day. |
| `/dashboard` | This month's totals, tax-year profit, and recent activity. |
| `/log` | Log a treatment one person at a time. |
| `/income` | Treatment rows for a supported tax year. |
| `/expenses` | Expenses, categories, and a receipt on a row when there is a file. |
| `/invoices` | Preview, issue, mark paid, and download a PDF. |
| `/tax` | Estimated tax for a supported tax year, and money already set aside. |
| `/directory` | Workplaces, clients, treatment types, guarantees, and extras. |
| `/settings` | Account, business name, address, and the default hourly rate. |

## Screenshots

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/sign-in.png" alt="Sign in screen">
      <br><strong>Sign in</strong>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/register.png" alt="Create an account screen">
      <br><strong>Create an account</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/forgot-password.png" alt="Reset password screen">
      <br><strong>Reset a password</strong>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/work-setting.png" alt="Work setting screen">
      <br><strong>Work setting</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/dashboard.png" alt="Dashboard">
      <br><strong>Dashboard</strong>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/add-transaction.png" alt="Add a treatment">
      <br><strong>Add a treatment</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/income.png" alt="Income screen">
      <br><strong>Income</strong>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/expenses.png" alt="Expenses screen">
      <br><strong>Expenses</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/invoices.png" alt="Invoices screen">
      <br><strong>Invoices</strong>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/invoice-preview.png" alt="Invoice preview for a workplace">
      <br><strong>Invoice preview</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/directory.png" alt="Workplaces and clients">
      <br><strong>Workplaces and clients</strong>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/business-settings.png" alt="Business settings">
      <br><strong>Business settings</strong>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/tax-summary.png" alt="Tax summary">
      <br><strong>Tax summary</strong>
    </td>
    <td width="50%"></td>
  </tr>
  <tr>
    <td colspan="2" align="center" valign="top">
      <img src="docs/screenshots/invoice-pdf.png" alt="Sample invoice PDF for Harbour Clinic" width="70%">
      <br><strong>Invoice PDF</strong>
    </td>
  </tr>
</table>

## Tech stack

- API: NestJS 12, TypeScript, Node.js 24
- Database: PostgreSQL 16 through Prisma 7
- Receipt files: S3-compatible storage (MinIO in Docker)
- Invoice PDF: pdf-lib
- Password reset email: Resend
- Client: React 19, React Router 7, Vite

The API listens on http://localhost:3000. The client calls that origin, and CORS allows http://localhost:5173 only. There is no `/api` prefix. The HTTP contract is [docs/api-spec.md](docs/api-spec.md).

The client is a web app for a current desktop browser and a phone-width browser. The layout changes at 980px and 640px. Open http://localhost:5173.

Acceptance criteria and test results are in [docs/capstone.md](docs/capstone.md).

## Prerequisites

- Node.js 24
- Docker, for PostgreSQL and MinIO

## Getting started

From the repository root:

```bash
docker compose up -d
npm install
npm install --prefix client
```

Create `.env` in the repository root. Do not commit it. These values match `docker-compose.yml` and are for this machine only.

```
DATABASE_URL=postgresql://theratax:theratax@localhost:5432/theratax_dev
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=theratax
S3_SECRET_KEY=theratax-secret
S3_BUCKET=receipts
CLIENT_ORIGIN=http://localhost:5173
RESEND_API_KEY=re_your_key
MAIL_FROM=TheraTax <beth.t@example.com>
```

`RESEND_API_KEY` comes from Resend. Until a domain is verified there, Resend delivers only to the email of the account owner. Do not put the real key in git.

Apply the schema and generate the Prisma client. The generated client is not in git.

```bash
npx prisma migrate dev
npx prisma generate
```

Start the API and the client in two terminals:

```bash
npm run start:dev
```

```bash
npm run dev --prefix client
```

`GET http://localhost:3000/` returns `TheraTax. Calm books. Clear mind.` Open http://localhost:5173 and create an account.

On startup the API creates the receipts bucket if it is missing. MinIO's console is http://localhost:9001 (user `theratax`, password `theratax-secret`).

A dummy receipt for trying the expense upload is [docs/samples/receipt-demo.pdf](docs/samples/receipt-demo.pdf). Use sample data only.

To wipe local Docker data, including the database and receipt files:

```bash
docker compose down -v
```

Then run `docker compose up -d` and `npx prisma migrate dev` again before starting the API.

## Tests

```bash
npm test
```

`npm test` runs the unit tests for the day's pay, the tax estimate, and the invoice lines. Those functions do not talk to the database.

## Project layout

```
src/auth/            register, sign in, session, password reset
src/mail/            password reset email
src/business/        name, address, default hourly rate
src/directory/       workplaces, clients, treatment types, guarantees, extras
src/work-days/       one day, one workplace, clients in order
src/treatments/      one person at a time, and the day's received total
src/expenses/        expenses and categories
src/upload/          receipt files and 15-minute links
src/invoices/        invoices from saved rows, and the PDF
src/tax-engine/      day's pay, tax, and tax-year dates
src/prisma/          the only place that constructs the Prisma client
prisma/schema.prisma
client/src/pages/    the screens above
docs/api-spec.md     HTTP contract
docs/samples/        dummy receipt and notes for a demo
```

A tax year runs from 6 April to 5 April. Supported years run from 2026 through the tax year that contains today in London. The rate card used here is for England, Wales, and Northern Ireland.

## Known limitations

- Tax figures are an estimate for planning. They are not a tax return and not advice. Tax summary names the selected year, for example `This is an estimate for 2026-27.`
- Sample files for a demo live in `docs/samples/`. Use dummy data only.
- Password reset needs `RESEND_API_KEY`, `MAIL_FROM`, and `CLIENT_ORIGIN`. Until a Resend domain is verified, mail goes only to the Resend account owner's address.
