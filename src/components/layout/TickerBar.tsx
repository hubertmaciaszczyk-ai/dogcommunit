import { useAppStore, formatUsd, formatDog } from "@/store/useAppStore";

export function TickerBar() {
  const { dogPrice, marketCap, volume24h, holders } = useAppStore();
  const items = [
    { k: "$DOG", v: "$" + dogPrice.toFixed(5), accent: true },
    { k: "Market Cap", v: formatUsd(marketCap) },
    { k: "24h Volume", v: formatUsd(volume24h) },
    { k: "Holders", v: formatDog(holders) },
    { k: "Protocol", v: "Runes · BTC" },
  ];
  const row = (
    <div className="flex items-center gap-10 px-6 whitespace-nowrap">
      {items.map((it, i) => (
        <div key={i} className="flex items-center gap-2 text-xs">
          <span className="text-[#aaaaaa] uppercase tracking-wider">{it.k}</span>
          <span className={it.accent ? "text-[#F7931A] font-medium" : "text-white font-medium"}>{it.v}</span>
        </div>
      ))}
    </div>
  );
  return (
    <div className="w-full bg-[#111111] border-b border-[#2a2a2a] overflow-hidden h-8 flex items-center">
      <div className="flex animate-ticker">
        {row}{row}{row}{row}
      </div>
    </div>
  );
}