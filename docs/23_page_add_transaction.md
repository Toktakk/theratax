# Log-a-treatment page

Index: [Screen plan](18_plan_pages.md). Route `/log`. File `client/src/pages/AddTransactionPage.tsx`.

The API is `GET /work-days/:date/summary`, `POST /work-days/:date/logs`, and `PATCH /work-days/:date/logs/:id`. The date comes from the `date` query. If it is missing, use today in London.

## On the screen

Gold line `Quick daily log`. Heading `Add one client at a time`. A link `Edit work setting` back to `/work-setting` for the same day.

Show the date and, when the work day has one, the workplace name. If `GET /work-days?date=` returns `404`, hide the form and give a button that goes to set the work day. If the day has no workplace and no clients, keep the form visible and leave Save client disabled.

When the day has a workplace, do not ask the user to type a client number. Show the next number, then the hours field. After a save, that number advances. A workplace with no named clients runs `Client 1`, `Client 2`, and so on, and the request omits `clientNumber`. When the day also has named clients, show those names under the number. Leaving them unselected saves the next `Client` number. Choosing a name sends that `clientId`, and the same next number is saved under that name. A name that already has a row cannot be chosen again.

The form:

- Client number, an integer. A helper list shows the number and the name from the work day. Clicking a name fills the number.
- Hours. Empty means 0, so a visit under one hour only needs Minutes.
- Minutes, as buttons 0, 15, 30, 45, and you can still type a number from 0 to 59.
- Treatment type, optional. The list comes from `GET /treatment-types`. Empty means the default rate.
- Extra, optional. The list comes from `GET /additional-fees`.
- A `Save client` button.

After a successful save, clear the form but keep the date, then reload the summary.

The `Saved today` column shows rows from `logs`, ordered by number. Each row has `Edit time`. Saving sends `PATCH` with the new hours and minutes, then reloads the summary so the row amount and the day's totals follow the new time. Empty Hours still means 0.

The day's totals box:

- Massage time from `massageMinutes`, as `0h 0m`.
- `You receive` from `receivedPence`.
- `From treatments` from `earnedPence`.
- The guarantee name is `Weekday guarantee` or `Weekend guarantee` according to `weekend`. The amount comes from `guaranteePence`.
- If there is no row yet, include the sentence `Save your first client to see today's pay.` and `You receive` is £0.00.

A closing line says that leaving the treatment type empty uses the default hourly rate. Read the rate from `GET /users/me`.

## Checks

Do not let the user type a money total. Do not send `amountPence`. A number that is not on that day is left for the API to answer, then show `Client number is not on this work day`. A duplicate number shows the `409` message as it is.

If hours and minutes are both zero, do not send. Show that the time is still empty. Empty Hours with Minutes of 30 is 30 minutes, and it is sent as `hours` 0.

## Pass check

Log Maya as number 1 for 1 hour 30 minutes, Deep tissue, with the £2 extra. The row in the list shows £39.50, and the `You receive` box is £100.00 while the weekday guarantee is still £100 and the treatment total has not passed it.

Log the same person again. The form does not clear the old row, and there is a message that this number is already logged.

One minute with no treatment type makes the new row £0.42 while the default rate is £25. `From treatments` increases by 42 pence. `You receive` is still £100.00.

**Pass this step, then continue.** [Income](24_page_income.md) lists the year's income at `/income`.
