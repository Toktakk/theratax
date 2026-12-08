# Sign-in page

Index: [Screen plan](20_plan_pages.md). Route `/`. File `client/src/pages/SignInPage.tsx`. The API is `POST /auth/login` from [step 6](08_step06_register_and_login.md).

**Pass this step, then continue.** [Register](22_page_register.md) creates the account at `/register`.

The two-column shell comes from [step 15](17_step15_react_shell.md). This page makes the form match the sketch.

## On the screen

The left column has background `#1769E0`, a gold logo slot `#C08C1E`, the name TheraTax, the tagline `CALM BOOKS. CLEAR MIND.`, the gold line `BOOKKEEPING, MADE HUMAN`, the heading `More time for your clients. Less time on your books.`, and a short sentence that these books keep income, expenses, invoices, and a tax estimate for a self-employed massage therapist.

The right column:

- the gold line `WELCOME BACK`
- the heading `Log in to TheraTax`
- the sentence `Your books are waiting, right where you left them.`
- email, password
- a Remember me checkbox
- a gold link `Forgot password?` to `/forgot-password`
- a `Log in` button with background `#1769E0`
- a link `Create an account` to `/register`

## Checks

Email must be an email. Password must not be empty. Do not send the request when they are empty. Show the reason under the field. Remember me is sent as a boolean that matches the checkbox.

A wrong password shows `Email or password is wrong`. Do not delete an old token because of this message, because this request does not send a token. A `401` from `GET /users/me` is a different case. That case goes back to `/`.

On success, `saveSession` according to the checkbox, then go to `/work-setting`.

## Forgot password

File `client/src/pages/ForgotPasswordPage.tsx` at `/forgot-password`.

The first form sends `POST /auth/forgot-password`. If there is a `resetToken`, show the whole token on screen, with a sentence that this machine does not send email. The second form takes the token and a new password, then sends `POST /auth/reset-password`. On success, go to `/` with a message that the password was changed.

If there is no `resetToken`, show the `message` as it is. Do not say this email is not in the system if the API did not say that.

## Pass check

Sign in with an existing account with Remember me ticked, and land on the work-day page. Close the tab and open `http://localhost:5173/` again. You are not sent back to the form.

Sign in without ticking. Close the tab and you are sent back to the form.

A wrong password shows the API's message on the form, and you are still at `/`.

The register link goes to `/register` without firing sign-in.

**Pass this step, then continue.** [Register](22_page_register.md) creates the account at `/register`.
