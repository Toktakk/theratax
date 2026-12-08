export interface DayPayInput {
    earnedPence: number;
    logCount: number;
    weekend: boolean;
    weekdayGuaranteePence: number;
    weekendGuaranteePence: number;
  }
  
  export interface DayPay {
    guaranteePence: number;
    receivedPence: number;
    topUpPence: number;
  }
  
  export function calculateDayPay(input: DayPayInput): DayPay {
    const guaranteePence = input.weekend
      ? input.weekendGuaranteePence
      : input.weekdayGuaranteePence;
    if (input.logCount === 0) {
      return { guaranteePence, receivedPence: 0, topUpPence: 0 };
    }
    const receivedPence = Math.max(input.earnedPence, guaranteePence);
    return {
      guaranteePence,
      receivedPence,
      topUpPence: receivedPence - input.earnedPence,
    };
  }