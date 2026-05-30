import { useAppStore } from "@/store/useAppStore";
import { getTier, tierAtLeast, type Tier } from "@/lib/tiers";

type Gate = { minTier: Tier };

export const ACCESS = {
  feed: { minTier: "community" as Tier },
  forum: { minTier: "community" as Tier },
  events: { minTier: "community" as Tier },
  leaderboard: { minTier: "community" as Tier },
  initiatives: {
    view: { minTier: "community" as Tier },
    create: { minTier: "holder" as Tier },
  },
  business: {
    view: { minTier: "elite" as Tier },
    postOpportunity: { minTier: "elite" as Tier },
    editProfile: { minTier: "elite" as Tier },
  },
  governance: {
    view: { minTier: "community" as Tier },
    vote: { minTier: "community" as Tier },
  },
};

export function useAccess(gate: Gate) {
  const balance = useAppStore((s) => s.wallet.balance);
  const currentTier = getTier(balance);
  return {
    allowed: tierAtLeast(currentTier, gate.minTier),
    requiredTier: gate.minTier,
    currentTier,
  };
}