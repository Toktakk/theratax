# Work-day page

Index: [Screen plan](18_plan_pages.md). Route `/work-setting`. File `client/src/pages/WorkSettingPage.tsx`.

The API is `PUT /work-days`, `GET /work-days?date=`, and `GET /directory` from steps 8 and 9.

## On the screen

Heading `Where are you working today?` Gold line `Step 1 of 2 · Daily setup`. A sentence that you pick a workplace, the clients for this day, or both, and you set this once for the date.

- Date. Starts at today in London. The field shows `DD/MM/YYYY`, but you send `DD-MM-YYYY`.
- One workplace, from `directory.workplaces`. Optional when at least one client is selected. Click the selected workplace again to clear it.
- Several clients. Click to select, click again to remove. The order you pick is the client number. Show that number on the selected row. Optional when a workplace is selected.
- A link `+ Add workplace or client` to `/directory`.
- A button `Continue to Add transaction` that saves, then goes to `/log` with that date in the query `?date=DD-MM-YYYY`.

Helper sentence: choose a workplace, one or more clients, or both. Click a selected workplace again to clear it. Client order is the number you log.

## Checks

The save button stays disabled until the date is valid and at least one of a workplace or a client is selected. If the directory has neither a workplace nor a client, the button cannot be pressed, and it points at the directory page.

A date outside a supported tax year may be sent, so the user sees `Date is outside a supported tax year` from the API. Do not replace it with another message.

When the page opens, load the work day for the selected date. If you get `200`, fill in the workplace and the client order. `workplace` may be `null`. If you get `404`, leave that day's form empty.

## Pass check

Pick Solace Spa, then pick Maya before Nora. After saving, `GET /work-days?date=` has `clientNumber` 1 as Maya and 2 as Nora.

Swap the order by removing them and picking Nora first. Save again. The numbers follow the new order, and there is still one work day.

Continue and you are at `/log` for that day. The sidebar is still there.

**Pass this step, then continue.** [Dashboard](22_page_dashboard.md) shows this month's figures at `/dashboard`.
