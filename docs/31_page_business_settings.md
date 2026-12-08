# Business settings page

Index: [Screen plan](20_plan_pages.md). Route `/settings`. File `client/src/pages/BusinessSettingsPage.tsx`.

**Pass this step, then continue.** The [screen plan](20_plan_pages.md) is finished. Every page file has been opened.

The API is `GET /users/me` and `PATCH /users/me/business` from [step 7](09_step07_business_settings.md). The sign-out button is already on the shell from step 15. This page does not need a second button, unless the sidebar on a narrow screen hides that button. In that case, put a sign-out button at the end of the form that calls the same function.

## On the screen

Heading `Business settings`. Email is display only. It cannot be edited here.

The form:

- The name shown on the account, from `name`. Read-only on this page. The step 7 contract does not open an edit for the person's name.
- Business name.
- Address line 1.
- Address line 2. May be empty.
- City.
- Postcode.
- Default hourly rate, as pounds and pence. Starts at £25.00.

The save button sends only the business fields in the contract. It does not send `name`, and it does not send email.

Under the form, a sentence that this name and address go on the invoice header, and that this rate is used when a treatment row does not pick a treatment type.

## Checks

Save is allowed when the business name, address line 1, city, and postcode are not empty. The rate must be greater than 0 pence. Line 2 may be empty.

A `401` goes back to `/`, following the shared rule.

## Pass check

Open the page and see the email and the £25.00 rate of an account that has never been patched.

Save the name `Emma Harris Massage`, the address `12 Quiet Lane`, the city Bristol, and the postcode `BS1 4ST`, then refresh. The values are still there.

Set the rate to £0 and do not send, or if you send because you left the check to the API, you must see `400` and the previous value is still in the field after a reload.

Issue an invoice after the business name exists, and the PDF has that business name on the header.

**Pass this step, then continue.** The [screen plan](20_plan_pages.md) is finished. Every page file has been opened.
