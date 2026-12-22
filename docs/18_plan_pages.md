# TheraTax screen plan

This file is the map of the React pages. Each page has its own file for fields, checks, and the pass check. This file does not change the app by itself.

The screens follow [`01_user_flow.md`](01_user_flow.md). The API build order is [`02_project_plans.md`](02_project_plans.md). [Step 15](17_step15_react_shell.md) builds the shell, the menu, and the empty pages. The contract is [`api-spec.md`](api-spec.md).

## Screens

```mermaid
flowchart TD
  login[Login]
  register[Register]
  settings[BusinessSettings]
  directory[Directory]
  work[WorkSetting]
  log[AddTransaction]
  dash[Dashboard]
  income[Income]
  expenses[Expenses]
  invoices[Invoices]
  tax[TaxSummary]
  login --> register
  login --> work
  register --> settings
  work --> log
  directory --> work
  log --> dash
  dash --> income
  dash --> expenses
  dash --> invoices
  dash --> tax
```

1. [Sign in](19_page_login.md) at `/`, including the path to forgot password
2. [Register](20_page_register.md) at `/register`
3. [Work day](21_page_work_setting.md) at `/work-setting`
4. [Dashboard](22_page_dashboard.md) at `/dashboard`
5. [Log a treatment](23_page_add_transaction.md) at `/log`
6. [Income](24_page_income.md) at `/income`
7. [Expenses](25_page_expenses.md) at `/expenses`
8. [Invoices](26_page_invoices.md) at `/invoices`
9. [Tax](27_page_tax_summary.md) at `/tax`
10. [Directory](28_page_directory.md) at `/directory`
11. [Business settings](29_page_business_settings.md) at `/settings`

Open one page file at a time, after the step 15 shell has passed. A page is done when the check at the end of that file passes in the browser.

## Navigation

With no token, the only screens are sign in, register, and forgot password. With a token, the sidebar leads to the nine routes. A `401` while a token is present means delete the token and go back to `/`. That is an expired or unknown session. It is not the wrong-password message.

## Shared pieces

- `client/src/api.ts` from step 15 sends the token and joins a `message` that is an array
- `client/src/format.ts` is created on the first page that has to show money. It converts pence to pounds with two decimal places. Read a pounds field and a pence field of 0 to 99 as integers: `pounds * 100 + pence`. Do not use `Number("65.10") * 100`. Convert the browser date field to `DD-MM-YYYY`
- `client/src/FormError.tsx` shows the message from a failed request
- Colours are the variables in `client/src/styles.css`, from [Periwinkle & Apricot](../design/periwinkle-apricot/palette.css). Friendly Periwinkle `#5B6AD0` is the primary button, the selected menu item, and links. Cloud Lavender `#EEF0FB` is the sidebar. Soft Apricot `#FB923C` is a small brand mark, including the lower piece of the logo. Fresh Mint `#10B981` is a success or income. Danger `#9D2C2C` is an error or an expense. Snow Mist `#F8FAFC` is the page background. Midnight Ink `#1E293B` is the text.

Money on screen is pounds. Money in the API is pence. £20 is `2000`. A date on screen may be shown as `18 Nov 2026`, but the value you send is `DD-MM-YYYY`. An empty date field at create time uses today in `Europe/London`. Income, Expenses, and Tax start on the tax year that contains today in London, and offer a picker for every supported year from 2026–27 through that year.

## Rules that cross pages

- The client number is the order on the work day. It is not a name typed again on the log page.
- The rate lives on the treatment type. The log page does not let you type the rate again.
- An extra is an item you select. Empty means do not add it.
- Money received for the day, the tax summary, and a workplace invoice count the guarantee top-up once. A client invoice has no top-up.
- A date with no treatment row does not show money received as the guarantee amount. The guarantee may still be shown as the floor.
- One income row does not create a copy of a workplace or client name.
- Saving an expense does not require a file. The file is the next request on that row.
- A new invoice is a picture of the rows that match. Creating it or paying it does not add a treatment row.

## What a page file does not own

The HTTP shape, status codes, and pure functions live in the step files and [`api-spec.md`](api-spec.md). A page file calls them. It does not keep a second formula.

**Pass this step, then continue.** [Sign in](19_page_login.md) is the first page, at `/`.
