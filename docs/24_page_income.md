# Income page

Index: [Screen plan](18_plan_pages.md). Route `/income`. File `client/src/pages/IncomePage.tsx`.

The API is `GET /income?taxYear=` for the selected start year, `GET /tax/summary?taxYear=` for the same year, and `GET /dashboard` for this month's card. The screen starts on the tax year that contains today in London. A year picker lists every supported year from 2026 through that year. If this month's total is calculated from income rows alone, the guarantee top-up is missed. Use `incomeThisMonthPence` from the dashboard as the month card, and use the rows from `/income` as the table.

## On the screen

Heading `Income`. Range line for the selected year, such as `6 Apr 2026 – 5 Apr 2027`. A tax-year picker. A button to `/log`.

Cards:

- Year income comes from `incomePence` of `GET /tax/summary?taxYear=` for the selected year. This total includes each day's guarantee top-up. The table from `/income` has only each person's treatment charge, so it cannot be summed into the year card.
- This month, from `incomeThisMonthPence`.
- Total time, from the sum of hours and minutes of the rows in that year. This can come from the table, because a guarantee top-up has no time.

Table columns: date, client, detail, amount as a positive. Automatic clients at one workplace on the same day are one row. The client column is the workplace name, the detail is the client count such as `5 clients`, and the amount is the sum of those treatment charges. A named client stays its own row, including on a day that also has a workplace. For that row, detail is the treatment type name, or `Default rate` when `treatmentType` is `null`. Keep the order the API sent. Fold later automatic clients of that workplace into the first row for the day. Do not re-sort so that the same day's numbers swap.

With no rows, show a sentence that there is no income this year yet, and a button to go and log.

## Pass check

On a date whose treatment total is below the guarantee, the year card equals the money received for that day. It does not equal the table sum alone. A small line under the year card says the guarantee top-up is already included in this total. A workplace row is the sum of that day's automatic clients. A named client row is still that person's treatment charge.

The table has no row named `Guarantee top-up`.

The log button goes to `/log`.

**Pass this step, then continue.** [Expenses](25_page_expenses.md) lists expenses and receipts at `/expenses`.
