import { roundHalfAwayFromZero } from './round.js';

export function treatmentBasePence(
  hourlyRatePence: number,
  hours: number,
  minutes: number,
): number {
  const totalMinutes = hours * 60 + minutes;
  return roundHalfAwayFromZero(hourlyRatePence * totalMinutes, 60);
}
