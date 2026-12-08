# Step 14 — Invoices and PDF

Map: [Build plan](02_project_plans.md) Previous: [Step 13](15_step13_tax_summary.md) Next: [Step 15 — React shell](17_step15_react_shell.md)

**Pass this step, then continue.** [Step 15](17_step15_react_shell.md) builds the React shell. The pages are still empty frames.

## Why this step comes first

An invoice is a picture of rows already saved. It is not a new total typed in. Paying is a status on the document. It does not create a treatment row, and it does not change `incomePence` on the tax summary.

## Not in this step

Do not send email. Do not make an invoice that appears on its own every month. Do not add VAT.

## The idea

A pure function builds the lines from rows that have already been loaded. The controller does not assemble the amount sentence itself.

Workplace: every treatment row on a work day whose workplace matches and whose date is inside the period. After each day, append a `Guarantee top-up` line when that day's `topUpPence` is greater than 0. Client: only that client's rows. There is no guarantee line.

No treatment row in that period gets `400` and the message `No treatments in that period`, even when the guarantee is greater than zero. A date with no row has nothing to bill.

Day, week, and month periods are clipped to the tax year as in the contract. `periodKind` is `day`, `week`, or `month`. A week is Monday to Sunday of `periodStart` in `Europe/London`. The date 18-11-2026 gives 16-11-2026 to 22-11-2026. `dueOn` is 14 days after `issuedOn`. `issuedOn` is today in London. Numbers start at `INV-0001` inside each account.

The same recipient and the same `periodStart` with `periodEnd` get `409`. The status `overdue` is calculated when reading, when the stored value is `sent` and `dueOn` is before today. There is no column that says overdue.

Paying sets `paidOn` to today. It gets `409` if it is already paid. Open the tax summary before paying and after paying. Income must be the same.

Go back and fill in the check from step 9: if an invoice's period covers this day, and the recipient is that day's workplace, or a client who has a row on this day, overwriting the work day gets `409` and the message `That day is already on an invoice`.

## Files for this step

```bash
npm install pdf-lib@^1.17.1
```

```prisma
enum InvoiceRecipientType {
  workplace
  client
}

enum InvoiceStatus {
  sent
  paid
}

model Invoice {
  id            Int                  @id @default(autoincrement())
  number        String
  recipientType InvoiceRecipientType
  recipientId   Int
  recipientName String
  periodStart   DateTime             @db.Date
  periodEnd     DateTime             @db.Date
  issuedOn      DateTime             @db.Date
  dueOn         DateTime             @db.Date
  paidOn        DateTime?            @db.Date
  status        InvoiceStatus        @default(sent)
  amountPence   Int
  userId        Int
  user          User                 @relation(fields: [userId], references: [id], onDelete: Cascade)
  lines         InvoiceLine[]

  @@unique([userId, number])
  @@unique([userId, recipientType, recipientId, periodStart, periodEnd])
}

model InvoiceLine {
  id          Int     @id @default(autoincrement())
  position    Int
  description String
  occurredOn  DateTime @db.Date
  amountPence Int
  invoiceId   Int
  invoice     Invoice @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
}
```

Add `invoices Invoice[]` on `User`.

```bash
npx prisma migrate dev --name invoices
npx prisma generate
```

`src/invoices/build-lines.ts` is a pure function. It receives a list of days. Each day has treatment rows whose description can already be built, a `topUpPence`, and a flag for whether the recipient is a workplace. It returns lines by the rules above. `src/invoices/build-lines.spec.ts` locks three cases:

- A workplace, one day, a row of `3950` and a top-up of `6050` gives two lines, total `10000`. The last line is `Guarantee top-up`.
- A client on the same day gets the treatment line only. There is no top-up.
- A date with no row returns an empty list, even if the `topUp` that was passed in is not zero, because the caller must not send an empty day. This test stops the function from inventing a guarantee line for a date with no row.

A treatment-row description is `<client name>, <treatment type name or Default rate>, <hours>h <minutes>m`. Drop the hours part when hours are 0, and drop the minutes part when minutes are 0. Do not leave `0h 0m`.

`src/invoices/invoices.service.ts` loads the work days in the period, calls `calculateDayPay` per day to get `topUpPence`, then calls `buildLines`. Save the lines and the total in one transaction. The invoice number comes from this user's invoice count plus one, formatted as `INV-` followed by four digits.

`preview` does not write the table. `POST /invoices` returns `201`. `GET /invoices/:id/pdf` builds a PDF with pdf-lib that contains the invoice number, the recipient name, the total in pounds to two places, and the business name or the account name. The response is `application/pdf`.

`POST /invoices/:id/pay` follows the contract.

Put `InvoicesModule` in `AppModule`.

## Commands you run

```bash
npm test
```

```text
POST {{baseUrl}}/invoices/preview
{
  "recipientType": "workplace",
  "recipientId": 1,
  "periodKind": "day",
  "periodStart": "18-11-2026"
}

POST {{baseUrl}}/invoices
{
  "recipientType": "workplace",
  "recipientId": 1,
  "periodKind": "day",
  "periodStart": "18-11-2026"
}
```

Send `POST /invoices` with the same body again. Open `GET /tax/summary?taxYear=2026` and note `incomePence`, then:

```text
POST {{baseUrl}}/invoices/1/pay
GET {{baseUrl}}/tax/summary?taxYear=2026
GET {{baseUrl}}/invoices/1/pdf
```

Count `TreatmentLog` rows before and after paying.

```bash
docker compose exec postgres psql -U theratax -d theratax_dev -c 'SELECT COUNT(*) FROM "TreatmentLog"'
```

## What you should see

The line tests pass. Preview gets `200` and does not add a row to the `Invoice` table. Issuing gets `201`. The number is `INV-0001`. `status` is `sent`. The total matches the preview.

`periodKind` of `week` for 18-11-2026 gives `periodStart` of `16-11-2026` and `periodEnd` of `22-11-2026`.

The second time gets `409` and the message `An invoice already exists for that recipient and period`.

After paying, the stored `status` leads to the answer `paid`. `incomePence` equals the value before paying. The `TreatmentLog` count is the same. Paying again gets `409` and the message `Invoice is already paid`.

The PDF gets `200`. Open it and you see `INV-0001`, the name Solace Spa, and the total.

A period with no treatment row gets `400` and the message `No treatments in that period`.

## If this fails

- The invoice total equals the sum of treatment rows even though that is below the guarantee: you did not append the workplace `Guarantee top-up` line.
- A client invoice includes the whole day's guarantee: you used the workplace rule for a client recipient.
- Tax increases after paying: some code creates a `TreatmentLog`, or adds the invoice `amountPence` into the summary. Remove that path. The summary reads work days only.
- The PDF is blank: you have not `drawText`'d the invoice number and the total. This step's check is that those three strings are in the bytes, not that the page looks polished.

**Pass this step, then continue.** [Step 15](17_step15_react_shell.md) builds the React shell. The pages are still empty frames.
