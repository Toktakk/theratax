# Work-day page

Index: [Screen plan](20_plan_pages.md). Route `/work-setting`. File `client/src/pages/WorkSettingPage.tsx`.

**Pass this step, then continue.** [Dashboard](24_page_dashboard.md) shows this month's figures at `/dashboard`.

The API is `PUT /work-days`, `GET /work-days?date=`, and `GET /directory` from steps 8 and 9.

## On the screen

Heading `Where are you working today?` Gold line `Step 1 of 2 · Daily setup`. A sentence that you set this once after sign-in, and every row today uses this date and this workplace.

- Date. Starts at today in London. The field shows `DD/MM/YYYY`, but you send `DD-MM-YYYY`.
- One workplace, from `directory.workplaces`. One item must be selected.
- Several clients. Click to select, click again to remove. The order you pick is the client number. Show that number on the selected row.
- A link `+ Add workplace or client` to `/directory`.
- A button `Continue to Add transaction` that saves, then goes to `/log` with that date in the query `?date=DD-MM-YYYY`.

Helper sentence: one workplace is used for the whole work day, and you can pick several clients so you can log them one at a time.

## Checks

If the directory has no workplace, the save button cannot be pressed, and it points at the directory page. The same applies when there is not at least one client.

A date outside a supported tax year may be sent, so the user sees `Date is outside a supported tax year` from the API. Do not replace it with another message.

When the page opens, load the work day for the selected date. If you get `200`, fill in the workplace and the client order. If you get `404`, leave that day's form empty.

## Pass check

Pick Solace Spa, then pick Maya before Nora. After saving, `GET /work-days?date=` has `clientNumber` 1 as Maya and 2 as Nora.

Swap the order by removing them and picking Nora first. Save again. The numbers follow the new order, and there is still one work day.

Continue and you are at `/log` for that day. The sidebar is still there.

**Pass this step, then continue.** [Dashboard](24_page_dashboard.md) shows this month's figures at `/dashboard`.
