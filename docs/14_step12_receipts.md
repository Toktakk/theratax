# Step 12 — Receipts

Map: [Build plan](02_project_plans.md) Previous: [Step 11](13_step11_expenses.md) Next: [Step 13 — Tax summary](15_step13_tax_summary.md)

**Pass this step, then continue.** [Step 13](15_step13_tax_summary.md) loads the year's totals, then calls the tax function.

## Why this step comes first

A receipt is a file, not a money column. The bytes live in MinIO. The Postgres row remembers only the type, the size, and the key. The link in the response lasts 15 minutes, so it is not stored on the table.

## Not in this step

Do not attach a file to a treatment row. Do not open the tax summary. Do not accept a file on `POST /expenses`. Attaching is a second request.

## The idea

One expense can have one receipt. The next upload overwrites the same key. A file of the wrong type gets `400`, and the expense row stays. The check looks at the bytes, not only the extension.

A size over 10 MiB gets `400` and the message `Receipt must be a JPEG, PNG, WebP, or PDF`. The same message is used for a type that is not accepted, so the user does not have to split two sentences in this step. 10 MiB is `10 * 1024 * 1024` bytes.

At boot, if the `S3_BUCKET` bucket does not exist yet, create it. Do this in `OnModuleInit` of the upload service, not on the user's first request.

## Files for this step

```bash
npm install @aws-sdk/client-s3@^3.1156.0 @aws-sdk/s3-request-presigner@^3.1156.0
npm install --save-dev @types/multer@^2.3.0
```

```prisma
model Receipt {
  expenseId   Int     @id
  contentType String
  byteSize    Int
  storageKey  String
  expense     Expense @relation(fields: [expenseId], references: [id], onDelete: Cascade)
}
```

Add `receipt Receipt?` on `Expense`.

```bash
npx prisma migrate dev --name receipts
npx prisma generate
```

`src/upload/receipt-bytes.ts` returns the type, or `null`.

- JPEG when the first three bytes are `0xff 0xd8 0xff`
- PNG when the first eight bytes match the signature `\x89PNG\r\n\x1a\n`
- WebP when the first four bytes are `RIFF` and the four bytes at offset 8 are `WEBP`
- PDF when it starts with `%PDF-` and contains `%%EOF` somewhere in the file

`src/upload/receipt-bytes.spec.ts` has two cases. A file that starts with `%PDF-` and contains `%%EOF` returns `application/pdf`. A plain text file returns `null`.

`src/upload/upload.service.ts` builds an S3 client from `S3_ENDPOINT`, `S3_ACCESS_KEY`, and `S3_SECRET_KEY`. Set `forcePathStyle: true`, because MinIO does not use AWS's bucket-host style. The file key is `receipts/<userId>/<expenseId>`.

`POST /expenses/:id/receipt` uses `FileInterceptor('file')`. Read `file.buffer`. Multer's memory storage must be on, so it does not write to disk. Check the expense owner first. If the bytes fail, throw `BadRequestException` with the message in the contract. Then `PutObject`, then `upsert` the `Receipt` row. It returns `201` as in the contract.

`GET /expenses/:id/receipt`: if there is no row, throw `NotFoundException` with the message `Receipt was not found`. Otherwise sign a URL that lasts `60 * 15` seconds. Return `url` and `expiresAt`.

Change the expense response builder so `hasReceipt` is true when a `Receipt` row exists.

Put `UploadModule` in `AppModule`, and have it export the service that `ExpensesModule` uses, or declare the two receipt routes on an `UploadController` that injects both services. Pick one. Do not let two controllers declare the same route.

## Commands you run

```bash
npm test
```

Prepare a small PDF that starts with `%PDF-` and contains `%%EOF`, and a `note.txt` file. In Postman, set Body to form-data. The field name `file` is a file, not text.

```text
POST {{baseUrl}}/expenses/1/receipt
GET {{baseUrl}}/expenses/1/receipt
GET {{baseUrl}}/expenses/1
```

Send `note.txt` to the same route.

Open the URL you got in a browser within 15 minutes, then open it again after 15 minutes if you want to see it expire. Expiry is not a pass condition of this step. The pass condition is that the answer has an `expiresAt` about 15 minutes from now.

## What you should see

The byte tests pass. The PDF gets `201` and `contentType` is `application/pdf`. The expense `GET` has `hasReceipt` as `true`.

The text file gets `400` and the message `Receipt must be a JPEG, PNG, WebP, or PDF`. The expense row is still there. `amountPence` does not change.

The link `GET` gets `200` with `url` and `expiresAt`. Opening the link in that window shows the file. An expense with no file gets `404` and the message `Receipt was not found`.

Bee uploading onto Emma's id gets `404`.

## If this fails

- A `.pdf` that is really plain text gets through: you checked only the extension or the `Content-Type` header the browser sent. Check the bytes.
- MinIO refuses the connection: `S3_ENDPOINT` must be `http://localhost:9000`, and `forcePathStyle` must be true. Check that `docker compose ps` is still up.
- The bucket does not exist: `OnModuleInit` did not create the bucket when `HeadBucket` failed because the bucket was missing. Any other error must be rethrown. Do not swallow it and create a bucket every time.
- `hasReceipt` is still `false` after upload: the response builder did not include the `receipt` relation.

**Pass this step, then continue.** [Step 13](15_step13_tax_summary.md) loads the year's totals, then calls the tax function.
