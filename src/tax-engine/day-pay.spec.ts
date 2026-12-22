import { calculateDayPay } from './day-pay.js';

const WEEKDAY = 10_000;
const WEEKEND = 15_000;

describe('calculateDayPay', () => {
  it('pays nothing when the work day has no row', () => {
    const pay = calculateDayPay({
      earnedPence: 0,
      logCount: 0,
      weekend: false,
      weekdayGuaranteePence: WEEKDAY,
      weekendGuaranteePence: WEEKEND,
    });
    expect(pay.guaranteePence).toBe(10000);
    expect(pay.receivedPence).toBe(0);
    expect(pay.topUpPence).toBe(0);
  });

  it('tops a weekday up to the guarantee when one row earns 3750', () => {
    const pay = calculateDayPay({
      earnedPence: 3750,
      logCount: 1,
      weekend: false,
      weekdayGuaranteePence: WEEKDAY,
      weekendGuaranteePence: WEEKEND,
    });
    expect(pay.receivedPence).toBe(10000);
    expect(pay.topUpPence).toBe(6250);
  });

  it('pays the treatment total when one weekday row earns 15000', () => {
    const pay = calculateDayPay({
      earnedPence: 15000,
      logCount: 1,
      weekend: false,
      weekdayGuaranteePence: WEEKDAY,
      weekendGuaranteePence: WEEKEND,
    });
    expect(pay.receivedPence).toBe(15000);
    expect(pay.topUpPence).toBe(0);
  });

  it('uses the weekend guarantee when one row earns 3750', () => {
    const pay = calculateDayPay({
      earnedPence: 3750,
      logCount: 1,
      weekend: true,
      weekdayGuaranteePence: WEEKDAY,
      weekendGuaranteePence: WEEKEND,
    });
    expect(pay.guaranteePence).toBe(15000);
    expect(pay.receivedPence).toBe(15000);
  });
});
