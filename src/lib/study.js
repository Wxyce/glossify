//makes sure all the default study amounts are xyz
export const DEFAULT_STUDY_AMOUNT = 4;

export function resolveStudyAmount(value) {
  const amount = Number(value);

  return Number.isInteger(amount) && amount > 0 ? amount : DEFAULT_STUDY_AMOUNT;
}
