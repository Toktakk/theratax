export function roundHalfAwayFromZero(
  numerator: number,
  denominator: number,
): number {
  const quotient = Math.trunc(numerator / denominator);
  const remainder = numerator % denominator;
  if (remainder * 2 >= denominator) {
    return quotient + 1;
  }
  return quotient;
}
