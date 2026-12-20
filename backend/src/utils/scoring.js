// Transparent, deterministic rule-based reputation scoring (Zero AI)
// Formula documented in docs/ARCHITECTURE.md

const computeReputationScore = ({
  avgRating = 0,
  completedContracts = 0,
  onTimeMilestoneRate = 0,
  verifiedChallengesWon = 0,
  completedBounties = 0,
  completedCourses = 0,
  resolvedDisputesAgainst = 0,
}) => {
  const ratingComponent = Math.min(5, Math.max(0, Number(avgRating))) * 20;
  const contractComponent = Math.min(100, Math.max(0, completedContracts) * 5);
  const onTimeComponent = Math.min(1, Math.max(0, onTimeMilestoneRate)) * 50;
  const arenaComponent = Math.max(0, verifiedChallengesWon) * 15;
  const bountyComponent = Math.max(0, completedBounties) * 8;
  const learningComponent = Math.max(0, completedCourses) * 5;
  const disputePenalty = Math.max(0, resolvedDisputesAgainst) * 20;

  const total = Math.max(
    0,
    ratingComponent + contractComponent + onTimeComponent + arenaComponent + bountyComponent + learningComponent - disputePenalty
  );

  return {
    total: Number(total.toFixed(2)),
    breakdown: {
      ratingComponent: Number(ratingComponent.toFixed(2)),
      contractComponent,
      onTimeComponent: Number(onTimeComponent.toFixed(2)),
      arenaComponent,
      bountyComponent,
      learningComponent,
      disputePenalty,
    },
  };
};

module.exports = { computeReputationScore };
