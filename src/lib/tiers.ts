export type Tier = "community" | "holder" | "elite";

export interface TierConfig {
  name: Tier;
  label: string;
  minBalance: number;
  color: string;
  textColor: string;
  borderColor: string;
  badge: string;
  emoji: string;
}

export const TIERS: Record<Tier, TierConfig> = {
  community: {
    name: "community",
    label: "Community",
    minBalance: 0,
    color: "bg-zinc-800",
    textColor: "text-zinc-300",
    borderColor: "border-zinc-600",
    badge: "Community",
    emoji: "🐾",
  },
  holder: {
    name: "holder",
    label: "DOG Holder",
    minBalance: 1_000_000,
    color: "bg-orange-950",
    textColor: "text-orange-300",
    borderColor: "border-orange-500",
    badge: "DOG Holder",
    emoji: "🔶",
  },
  elite: {
    name: "elite",
    label: "DOG Elite",
    minBalance: 10_000_000,
    color: "bg-yellow-950",
    textColor: "text-yellow-300",
    borderColor: "border-yellow-400",
    badge: "DOG Elite",
    emoji: "👑",
  },
};

export function getTier(balance: number): Tier {
  if (balance >= 10_000_000) return "elite";
  if (balance >= 1_000_000) return "holder";
  return "community";
}

const ORDER: Tier[] = ["community", "holder", "elite"];
export function tierAtLeast(current: Tier, required: Tier): boolean {
  return ORDER.indexOf(current) >= ORDER.indexOf(required);
}

export function nextTier(current: Tier): Tier | null {
  const i = ORDER.indexOf(current);
  return i < ORDER.length - 1 ? ORDER[i + 1] : null;
}