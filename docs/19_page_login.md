# Sign-in page

Index: [Screen plan](18_plan_pages.md). Route `/`. File `client/src/pages/SignInPage.tsx`. The API is `POST /auth/login` from [step 6](08_step06_register_and_login.md).

The two-column shell comes from [step 15](17_step15_react_shell.md). This page is the sign-in form on that shell.

## On the screen

Colours come from [Periwinkle & Apricot](../design/periwinkle-apricot/palette.css). The left column has background Friendly Periwinkle `#5B6AD0`. The logo is the Balance Flow mark: a Friendly Periwinkle rounded square, a white upper piece, and a Soft Apricot lower piece. The name TheraTax is white beside it. The heading is `More time for your clients.` The line under it is `Income, expenses, invoices, and a tax estimate for a self-employed massage therapist.`

The right column has background Snow Mist `#F8FAFC` and a white card:

- the heading `Log in`
- email, password
- a Remember me checkbox, with the note `Stays signed in on this browser`
- a Friendly Periwinkle link `Forgot password?` to `/forgot-password`
- a `Log in` button with background `#5B6AD0`. While the request is in flight the label is `Signing in…` and the button cannot be pressed again
- the line `New here?` and a link `Create an account` to `/register`

## Checks

Email must be a valid email. If it is empty or not an email, show `Enter a valid email.` under the field. If the password is empty, show `Enter your password.` under the field. Do not send the request when either line is showing. Remember me is sent as a boolean that matches the checkbox.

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

**Pass this step, then continue.** [Register](20_page_register.md) creates the account at `/register`.
