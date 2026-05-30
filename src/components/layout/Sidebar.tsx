import { Link } from "@tanstack/react-router";
import { Home, Vote, Rocket, User, Crown, Lock } from "lucide-react";
import { useAppStore, formatDog } from "@/store/useAppStore";
import { getTier } from "@/lib/tiers";

const items = [
  { to: "/feed", label: "Feed", icon: Home },
  { to: "/governance", label: "Governance", icon: Vote },
  { to: "/initiatives", label: "Initiatives", icon: Rocket },
  { to: "/profile", label: "My Profile", icon: User },
] as const;

export function Sidebar() {
  const { wallet } = useAppStore();
  const tier = getTier(wallet.balance);
  const eliteOk = tier === "elite";
  return (
    <aside className="w-56 shrink-0 bg-[#111111] border-r border-[#2a2a2a] flex flex-col">
      <nav className="flex-1 p-3 space-y-0.5">
        {items.map((i) => (
          <Link
            key={i.to} to={i.to}
            className="flex items-center gap-3 px-3 py-2 text-sm text-[#aaaaaa] hover:text-white hover:bg-[#1a1a1a] rounded-md"
            activeProps={{ className: "flex items-center gap-3 px-3 py-2 text-sm text-[#F7931A] bg-[#1a1a1a] rounded-md border-l-2 border-[#F7931A]" }}
          >
            <i.icon size={16} /> {i.label}
          </Link>
        ))}
        {/* Business Club — premium item, visible to all */}
        <Link
          to="/business"
          className={
            eliteOk
              ? "flex flex-col gap-0.5 px-3 py-2 text-sm text-yellow-300 bg-yellow-950/20 hover:bg-yellow-950/40 rounded-md mt-1"
              : "flex flex-col gap-0.5 px-3 py-2 text-sm text-[#888] hover:bg-[#1a1a1a] rounded-md mt-1"
          }
          activeProps={{
            className: eliteOk
              ? "flex flex-col gap-0.5 px-3 py-2 text-sm text-yellow-300 bg-yellow-950/40 rounded-md border-l-2 border-yellow-400 mt-1"
              : "flex flex-col gap-0.5 px-3 py-2 text-sm text-[#aaa] bg-[#1a1a1a] rounded-md border-l-2 border-[#444] mt-1",
          }}
        >
          <span className="flex items-center gap-3">
            {eliteOk ? <Crown size={16} className="text-yellow-400" /> : <Lock size={16} />}
            Business Club
          </span>
          <span className="text-[10px] text-[#777] pl-7">10M+ $DOG</span>
        </Link>
      </nav>
      <div className="p-3 border-t border-[#2a2a2a] bg-[#0d0d0d]">
        <div className="text-[10px] text-[#555] uppercase tracking-widest mb-1">Wallet</div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#4CAF50]" />
          <div className="text-xs text-white font-mono truncate">{wallet.address.slice(0, 12)}...</div>
        </div>
        <div className="text-[#F7931A] font-semibold text-sm mt-1">{formatDog(wallet.balance)} $DOG</div>
      </div>
    </aside>
  );
}