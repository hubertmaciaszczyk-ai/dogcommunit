import { TIERS, getTier, type Tier } from "@/lib/tiers";

export function TierBadge({
  balance,
  tier,
  size = "md",
  showEmoji = true,
}: {
  balance?: number;
  tier?: Tier;
  size?: "sm" | "md";
  showEmoji?: boolean;
}) {
  const t = tier ?? getTier(balance ?? 0);
  const cfg = TIERS[t];
  const sizing =
    size === "sm"
      ? "text-[10px] px-1.5 py-0.5 gap-1"
      : "text-[11px] px-2 py-0.5 gap-1";
  return (
    <span
      className={`inline-flex items-center font-semibold rounded-md border ${cfg.color} ${cfg.textColor} ${cfg.borderColor} ${sizing}`}
    >
      {showEmoji && <span>{cfg.emoji}</span>}
      <span>{cfg.badge}</span>
    </span>
  );
}