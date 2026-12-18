/**
 * Modular Extension Point: Optional Student Quiz Rewards.
 * Intentionally decoupled from bill calculation so quiz points never interfere
 * with payment reconciliation or individual/group totals.
 */
export interface SquadRewardPreview {
  eligible: boolean;
  bonusPoints: number;
  label: string;
}

export function getOptionalQuizRewardPreview(
  participantItemCount: number,
  paymentCompleted: boolean
): SquadRewardPreview {
  if (!paymentCompleted || participantItemCount <= 0) {
    return {
      eligible: false,
      bonusPoints: 0,
      label: "Optional campus quiz points unlock after payment",
    };
  }
  return {
    eligible: true,
    bonusPoints: participantItemCount * 10,
    label: `+${participantItemCount * 10} optional Campus Quiz points earned`,
  };
}
