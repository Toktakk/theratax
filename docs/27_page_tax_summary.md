# Tax summary page

Index: [Screen plan](18_plan_pages.md). Route `/tax`. File `client/src/pages/TaxSummaryPage.tsx`.

The API is `GET /tax/summary?taxYear=` for the selected start year and `PATCH /users/me/tax-set-aside` from [step 13](15_step13_tax_summary.md). The screen starts on the tax year that contains today in London. A year picker lists every supported year from 2026 through that year.

## On the screen

Gold line `HMRC estimate`. Heading `Tax summary`. A sentence that this is an estimate for the `taxYear` value in the JSON. A tax-year picker.

The warning box uses the full `disclaimer` sentence from the API. Do not write a different sentence on screen.

The large figure is `estimatedTaxOwedPence`. The line under it is `Income Tax + Class 4 National Insurance`.

The effective-rate card is `estimatedTaxOwedPence / netProfitPence` when net profit is greater than 0. Show one decimal place. If profit is not positive, show `0.0%`. The taxable-profit, income-tax, and Class 4 cards come from the fields of the same names.

The money-set-aside box:

- A pounds field and a pence field, starting from `taxSetAsidePence`.
- A save button that calls the patch.
- A progress bar of `taxSetAsidePence / estimatedTaxOwedPence`, capped at 100%. If tax is 0, the bar is empty.
- If the amount set aside is still short, show the gap in pounds, and a sentence to set aside the rest before 31 January of the year after the tax year ends. For 2026–27 that date is 31 January 2028.

`How we calculated it` shows income, allowable expenses, net profit, the personal allowance named in assumption 2, and taxable profit. The `assumptions` list shows all five paragraphs in the order the API sent.

Key dates follow the selected tax year. They do not come from the formula. For start year `Y`:

- 5 April `Y+1`, the tax year ends
- 31 January `Y+2`, file online and pay
- 31 July `Y+2`, the second payment on account, if there is one

There is no button on this page to download the summary as a file. The sketch has that button, but the contract still has no tax PDF route. Do not invent a fake file.

## Pass check

An account whose received income for the year is £100 and which has no expenses shows tax of £0.00, because it has not passed the allowance. Class 2 in the JSON has `treatedAsPaid` false. This page must not add £3.65 into the large figure.

Enter £50.00 set aside, then reload the page. The field is still £50.00.

A profit of £20,000 that comes from income alone shows an income-tax card of £1,486.00, Class 4 of £445.80, and a large figure of £1,931.80. If the large figure is exactly £4,000, that is 20% of the whole profit, which is the figure in the sketch, not the formula from step 5.

**Pass this step, then continue.** [Directory](28_page_directory.md) keeps workplaces, clients, and rates at `/directory`.
