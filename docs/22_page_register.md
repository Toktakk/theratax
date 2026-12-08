# Register page

Index: [Screen plan](20_plan_pages.md). Route `/register`. File `client/src/pages/RegisterPage.tsx`.

**Pass this step, then continue.** [Work day](23_page_work_setting.md) picks the date, workplace, and clients at `/work-setting`.

Use the same left column as the sign-in page. The heading on the right is `Create your account`.

## Fields

- name
- email
- password, at least 8 characters
- a create-account button
- a link back to sign in

There is no practice-type field and no car-cost field.

## Checks

A name that is only spaces is not sent. A password shorter than 8 characters is not sent. Show the reason under the field before calling the API.

A duplicate email shows `Email is already registered`. A pipe error that is an array is joined into one message through `api.ts`.

Success is `201`. Store the token with `saveSession(token, true)`, then go to `/settings`.

## Pass check

Register a new email and land on the settings page. The sidebar appears, and `GET /users/me` shows the name you just registered.

Register the same email and stay at `/register` with the duplicate message.

Click the sign-in link and go to `/` with no token yet, if register did not succeed.

**Pass this step, then continue.** [Work day](23_page_work_setting.md) picks the date, workplace, and clients at `/work-setting`.
