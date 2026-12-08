# Directory page

Index: [Screen plan](20_plan_pages.md). Route `/directory`. File `client/src/pages/DirectoryPage.tsx`.

**Pass this step, then continue.** [Business settings](31_page_business_settings.md) edits the name, address, and default rate at `/settings`.

The API is the directory group of routes from [step 8](10_step08_directory.md). Load once from `GET /directory`, then load again after create, edit, or delete.

## On the screen

Heading `Workplaces, clients & pay rules`. A sentence that you set this once, and the daily log then takes a few seconds.

Five sections. Each has an add form and a list.

- Workplaces: a name. Helper text that you can pick one workplace per work day.
- Clients: a name. Helper text that you can pick several people in one day.
- Treatment types: a name, and a rate as pounds and pence per hour.
- Guarantees: one weekday field, one weekend field. Save with `PATCH /pay-rules`. Helper text that this is used when the day's treatment total is below the floor, and that a date with no row yet still does not count as income.
- Extras: a name, and a fixed amount per time it is selected on a treatment row.

Each row can edit its name or amount in place, then save with `PATCH`. The delete button calls `DELETE`. When you get `409`, show the API message under that row, and do not remove the row from the screen.

A duplicate name shows `Name is already saved`.

## Checks

An empty name is not sent. A treatment-type rate of 0 is not sent. A guarantee or an extra of 0 may be sent, because the contract allows it.

Do not let this page type a rate onto a client or a workplace. The rate lives on the treatment type only.

## Pass check

Add Solace Spa, Maya Collins, Deep tissue at £25 an hour, a weekday guarantee of £100, a weekend guarantee of £150, and Pregnancy massage at £2. Then `GET /directory` has all of them. Refresh the page and they are still there.

Add `solace spa` again. The row is not added, and there is a `409` message.

Delete a workplace that already has a work day. The row stays, with a message that it is used by a work day. Delete a workplace that is not used yet, and the row disappears.

**Pass this step, then continue.** [Business settings](31_page_business_settings.md) edits the name, address, and default rate at `/settings`.
