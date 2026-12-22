# Expenses page

Index: [Screen plan](18_plan_pages.md). Route `/expenses`. File `client/src/pages/ExpensesPage.tsx`.

The API is `POST /expenses`, `GET /expenses?taxYear=` for the selected start year, `POST /expenses/:id/receipt`, and `GET /expenses/:id/receipt`. The screen starts on the tax year that contains today in London. A year picker lists every supported year from 2026 through that year.

## On the screen

Heading `Expenses`. Year range for the selected year, such as `6 Apr 2026 – 5 Apr 2027`. A tax-year picker.

A form to add a row: date, payee, detail, and an amount as a pounds field and a pence field. A save button. This form is not a separate page in the sketch. It lives on this page, because without it the list has no way to appear.

Cards:

- Year total, from the sum of the rows.
- This month, from the rows whose month matches today in London.
- Receipts: `count where hasReceipt is true / row count`.

Table: date, payee, detail, status, amount as a negative. Status is `Receipt filed` when `hasReceipt` is true, and `Receipt needed` when there is no file yet.

Each row has an attach-file button. It accepts `.jpg`, `.png`, `.webp`, and `.pdf`, but the real type is decided by the API. After success, reload the list. A row that has a file has an open button. Call the link `GET` and open `url` in a new tab. An image may be shown on the page from the same URL. A PDF opens from that link.

## Checks

An empty payee or detail is not sent. An amount whose pounds and pence are both zero is not sent. Pence over 99 is not sent.

A file the API rejects shows `Receipt must be a JPEG, PNG, WebP, or PDF`. The expense form is not cleared if the user has not pressed save on the expense again. A failed attach does not make the row disappear.

## Pass check

Save The Linen Co. at £86.40 on 16 November 2026, and see −£86.40 with status `Receipt needed`.

Attach a real PDF and the status becomes `Receipt filed`. Opening the link shows the file. Attach a `.txt` file and the status stays `Receipt filed` if a previous file succeeded, or stays `Receipt needed` if none has succeeded yet, and the amount is still £86.40.

The income page does not increase because of this expense.

**Pass this step, then continue.** [Invoices](26_page_invoices.md) issues an invoice and downloads the PDF at `/invoices`.
