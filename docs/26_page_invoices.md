# Invoices page

Index: [Screen plan](18_plan_pages.md). Route `/invoices`. File `client/src/pages/InvoicesPage.tsx`.

The API is the `/invoices` set from [step 14](16_step14_invoices_and_pdf.md). The recipient list comes from `GET /directory`.

## On the screen

Heading `Invoices`. The sentence `Turn your income logs into professional invoices.`

A create form. The sketch only has a button.

- Recipient kind: a workplace or a client.
- Recipient, from the list that matches the kind.
- Period: a day, a week, or a month.
- The period start date.
- A preview button that calls `POST /invoices/preview`, then shows the lines and the total, without adding an invoice to the table.
- An issue button that calls `POST /invoices`, then reloads the list.

Cards come from the list that was loaded, not from figures in the sketch.

- Outstanding is the sum of invoices whose returned status is `sent` or `overdue`.
- Paid this month is the sum of invoices that are `paid` and whose `paidOn` falls in today's month.
- Overdue is the sum of invoices whose returned status is `overdue`.

Table: number, recipient, issued date, due date, status, amount. A `sent` row has a mark-paid button. Every row has a download-PDF button that opens `GET /invoices/:id/pdf` as a file, not through a MinIO link.

Status `overdue` uses the word Overdue in Danger `#9D2C2C`. Status `paid` uses the word Paid in Fresh Mint `#10B981`. Status `sent` uses the word Sent in Friendly Periwinkle `#5B6AD0`. These come from [Periwinkle & Apricot](../design/periwinkle-apricot/palette.css).

## Checks

With no recipient, issue cannot be pressed. A preview the API answers with `No treatments in that period` shows that message and does not call `POST /invoices`.

A duplicate invoice shows `An invoice already exists for that recipient and period`. The existing list does not gain a row.

## Pass check

Preview Solace Spa for 18 November 2026. You see the treatment line, and you see `Guarantee top-up` when that day is below the floor. The total equals that day's `You receive`.

Pick the week period for 18 November 2026, and the preview uses `16-11-2026` to `22-11-2026`.

Issuing gives number `INV-0001` in the table. After paying, the status is Paid. The income page and `incomePence` on the tax page do not increase.

Download the PDF and open it. You see the invoice number, the name Solace Spa, and the total.

Press issue again for the same period and you get the `409` message, and there is still one invoice.

**Pass this step, then continue.** [Tax summary](27_page_tax_summary.md) shows the year's estimate at `/tax`.
