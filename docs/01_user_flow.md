# TheraTax — The user path

1. **Sign in or register** — Email and password. Remember me keeps the session for 7 days. Leave it unticked and it lasts 1 day. Forgot password emails a reset link, then the person sets a new password from that link. The API does not return the token.
2. **Set up the business** — Name, the address for the invoice header, and the default hourly rate. Change them later from Business settings.
3. **Directory and rates** — Keep workplaces, clients, treatment types with an hourly rate, weekday and weekend guarantees, and fixed-amount extras. Set them once, then reuse them.
4. **Work day** — Pick one date, one workplace, and any number of clients. The order in the list is that day's client number. Every row saved that day uses the same workplace.
5. **Log a treatment one person at a time** — Enter the client number, hours, minutes, a treatment type if there is one, and extras if there are any, then save. Hours may be left empty when the visit is under one hour. A saved row can have its time changed later. The next row is the same again. The row total is the time charge plus extras. The time charge is minutes times the treatment type's rate. With no treatment type, the default rate is used.
6. **The day's money** — The treatment total is the sum of the rows. Money received is the treatment total or that day's guarantee, whichever is higher. Monday to Friday uses the weekday guarantee. Saturday and Sunday use the weekend guarantee. With no row yet, money received is zero, even while the guarantee is shown.
7. **Expenses and receipts** — Log the date, payee, detail, and amount. Attach one file later when there is a receipt. Income does not require a file.
8. **Invoice** — Pick a workplace or a client, then one day, one week, or one month. The invoice is taken from the rows in that range. A workplace invoice adds a daily guarantee top-up line when the treatment total is below the floor. A client invoice has no guarantee line. Download the PDF, then mark it paid. Paying does not log the work again.
9. **Tax** — Profit and the estimate for the tax year that contains today, from 2026–27 onward. Income is the money received on each day that has a treatment row, including the guarantee top-up. Expenses are the rows that were logged. Figures already stored are the figures the user typed on this screen.

The screens are sign in (`/` in `SignInPage.tsx`), register (`/register`), forgot password (`/forgot-password`), work day (`/work-setting`), dashboard (`/dashboard`), log a treatment (`/log`), income (`/income`), expenses (`/expenses`), invoices (`/invoices`), tax (`/tax`), directory (`/directory`), and settings (`/settings`). The index is [`18_plan_pages.md`](18_plan_pages.md).

The step that has to stay fast is step 5: one request per person. The receipt file is a second request when there is a file. Invoices and tax may take a short load.

**Pass this step, then continue.** The build order is the [build plan](02_project_plans.md). [Step 1](03_step01_understand_the_running_app.md) is where the app starts.
