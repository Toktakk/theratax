# Step 15 — React shell

Map: [Build plan](02_project_plans.md) Previous: [Step 14](16_step14_invoices_and_pdf.md) Page index: [Screen plan](18_plan_pages.md)

## Why this step comes first

The API is complete. This shell proves that the browser can talk to port 3000, and that the menu matches the user path. Each page's fields live in that page's file. This step does not finish every form.

## Not in this step

Do not put the chart, the income table, or a complete invoice builder in this file. Once the shell passes, open the page files from the index, one at a time.

## The idea

The client is on port 5173. The API is on port 3000. Enable CORS for that origin only, in `src/main.ts`.

```ts
app.enableCors({ origin: 'http://localhost:5173' });
```

The token lives in the browser. Remember me stores it in `localStorage`. Leaving it unticked stores it in `sessionStorage`. The function that reads the token must look in both places. `sessionStorage` comes first, because it is this tab's session.

Colours from [Periwinkle & Apricot](../design/periwinkle-apricot/palette.css): Friendly Periwinkle `#5B6AD0`, Cloud Lavender `#EEF0FB`, Soft Apricot `#FB923C`, Snow Mist `#F8FAFC`, Midnight Ink `#1E293B`. The sidebar background is Cloud Lavender. Text on the sidebar is Midnight Ink. The selected item and the primary button are Friendly Periwinkle with white text. The content background is Snow Mist. Cards are white with rounded corners. Links are Friendly Periwinkle. The logo is a Friendly Periwinkle rounded square, a white upper piece, and a Soft Apricot lower piece. The tagline is `CALM BOOKS. CLEAR MIND.`

The sign-in page is two columns on a wide screen. The left column has a periwinkle background, the name TheraTax, the tagline, and the sentence `More time for your clients. Less time on your books.` The right column is the form. A screen narrower than 800 pixels stacks into one column, with the form on top.

After sign-in, the sidebar has Work setting, Dashboard, Add transaction, Income, Expenses, Invoices, Tax summary, Workplaces & clients, and Business settings. The user's name sits at the bottom of the sidebar.

## Files for this step

From the repo root:

```bash
npm create vite@latest client -- --template react-ts
npm install --prefix client react-router@7
```

If the tool asks, choose React and TypeScript. `client/package.json` already has `"type": "module"` from Vite.

`client/src/api.ts` reads the token, sends `Authorization: Bearer` when there is one, and joins a `message` that is an array into text separated by spaces. A string is used as it is. Register and sign-in `POST`s do not send a token.

`client/src/session.ts` has `saveSession(token, rememberMe)`, `clearSession()`, and `readToken()`.

`client/src/pages/SignInPage.tsx` has email, password, a Remember me checkbox, a sign-in button, and links to `/register` and `/forgot-password`. On success, store the token according to the Remember me checkbox, then go to `/work-setting`.

`client/src/pages/RegisterPage.tsx` has name, email, and password. On success, store the token as remembered for 7 days, then go to `/settings` so the business can be filled in next.

`client/src/pages/ForgotPasswordPage.tsx` asks for a reset email. When the URL has `token`, it shows a new-password form that calls `POST /auth/reset-password`. It does not show a token from the API.

`client/src/pages/ShellPage.tsx` takes the page name as text in the middle of the screen. Use it for every route whose page file is not open yet.

`client/src/App.tsx`: with no token, only `/`, `/register`, and `/forgot-password` are allowed. Any other route goes back to `/`. With a token, show the sidebar and the routes `/work-setting`, `/dashboard`, `/log`, `/income`, `/expenses`, `/invoices`, `/tax`, `/directory`, and `/settings`. Each route renders `ShellPage` with the page name, except the three sign-in pages.

The sign-out button calls `POST /auth/logout`, then `clearSession()`, then goes to `/`.

`client/src/styles.css` sets the colour variables to the values above. Use them for the whole shell.

In `client/vite.config.ts`, fix the port at `5173`.

## Commands you run

Restart the API after adding CORS, then:

```bash
npm run dev --prefix client
```

Open http://localhost:5173.

Register a new user from the form. Check that it goes to `/settings` and the sidebar is visible. Sign out, then sign in again without ticking Remember me. Close the tab and open it again. You must land back on the sign-in page, because the token is in `sessionStorage`. Then sign in again with Remember me ticked. Close the tab and open it again. You must still be behind the sidebar.

From Postman, `GET {{baseUrl}}/` still returns `TheraTax. Calm books. Clear mind.`

## What you should see

The first page is two columns on a wide screen, with the tagline and the form. You can register from the browser, and `GET /users/me` on the settings page at least shows the name from the API inside this shell. Have the `/settings` `ShellPage` call `GET /users/me` and show `name` and `email`, to prove the token reaches the API. The fields that edit the business live in the settings page file. They are not a pass condition of this step.

All nine menu routes change the name in the middle of the screen. After sign-out, the token no longer works with `GET /users/me`.

The browser console has no CORS error.

## If this fails

- The browser reports CORS: `origin` does not match `http://localhost:5173`, including the port, or the API was not restarted.
- Remember me, then a new tab fails: you stored in `sessionStorage` in both cases.
- Leaving it unticked still keeps you in after the tab closes: you stored in `localStorage`.
- The form submits and then sits still: `message` from the pipe is an array and has not been joined into text yet. Look at `api.ts`.

**Pass this step, then continue.** Open the [screen plan](18_plan_pages.md) and do one page at a time.
