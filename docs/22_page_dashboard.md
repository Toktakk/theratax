# Dashboard page

Index: [Screen plan](18_plan_pages.md). Route `/dashboard`. File `client/src/pages/DashboardPage.tsx`.

The API is `GET /dashboard` and `GET /users/me` from [step 13](15_step13_tax_summary.md). Every figure on the page comes from this response. Do not hard-code sample figures from the Figma sketch.

## On the screen

Greet with the name from `GET /users/me` and the `today` date formatted as `Wednesday, 18 November` when it matches today. An `Add transaction` button goes to `/log`.

Four cards:

- This month's income, from `incomeThisMonthPence`. If `incomeLastMonthPence` is greater than 0, show the percent change against last month as an integer rounded half away from zero. If last month is 0, do not show a percent.
- This month's expenses, from `expenseThisMonthPence`.
- Tax-year profit, from `profitTaxYearPence`. The line under the card is `6 Apr` through today's date.
- Estimated tax, from `estimatedTaxOwedPence`. The line under the card is `Set aside by 31 Jan` of the January after the current tax year ends. For 2026–27 that line is `Set aside by 31 Jan 2028`.

The cash chart is bars from the six months of `cashflow`. Do not install a chart library. Bar height is taken from the largest pence value in that set. If every month is 0, the bars are equally short and you do not divide by zero. Include a colour key for income and expenses. Income is Fresh Mint `#10B981`. Expenses are Danger `#9D2C2C`. Both come from [Periwinkle & Apricot](../design/periwinkle-apricot/palette.css).

Tax readiness:

- Receipts `receiptsFiled / receiptsTotal`. If there are no expenses yet, show `0 / 0`.
- Year progress from `taxYearProgress`, as an integer percent.
- A link to `/tax`.

Recent activity is a table from `recent`. A workplace day with automatic clients is one row: the workplace name, the client count, and the sum of that day's treatment charges. A named client on the same day is a separate row. A `treatment` row is led by a plus sign. An `expense` row is led by a minus sign. A `View all` link on a treatment row goes to `/income`, and on an expense goes to `/expenses`, from the kind of the row you click.

## Pass check

An account with totals from steps 10 and 11 shows November 2026 income as the day's money received, not only the sum of treatment charges, when that day is below the guarantee.

A new account can sit on this page without crashing. The cards are £0.00, and the empty table has a sentence that there are no entries yet.

The log button goes to `/log`.

**Pass this step, then continue.** [Log a treatment](23_page_add_transaction.md) saves one person at `/log`.
