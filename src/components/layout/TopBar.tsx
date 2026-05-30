import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { TierBadge } from "@/components/ui/TierBadge";
import { BalanceStatus } from "@/components/ui/BalanceStatus";
import { useAppStore, truncateAddr } from "@/store/useAppStore";
import { useWallet } from "@/hooks/useWallet";
import { LogOut } from "lucide-react";

const navItems = [
  { to: "/feed", label: "Feed" },
  { to: "/governance", label: "Governance" },
  { to: "/initiatives", label: "Initiatives" },
  { to: "/profile", label: "My Profile" },
  { to: "/business", label: "Business Club" },
] as const;

export function TopBar() {
  const wallet = useAppStore((s) => s.wallet);
  const { disconnect } = useWallet();
  return (
    <header className="h-16 bg-[#111111] border-b border-[#2a2a2a] flex items-center px-6 gap-8">
      <Link to="/feed"><Logo subtitle="Holders Community" /></Link>
      <nav className="hidden md:flex items-center gap-1 flex-1">
        {navItems.map((n) => (
          <Link
            key={n.to} to={n.to}
            className="px-3 py-2 text-sm text-[#aaaaaa] hover:text-white rounded-md transition-colors"
            activeProps={{ className: "px-3 py-2 text-sm text-[#F7931A] rounded-md bg-[#1a1a1a]" }}
          >
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-2 ml-auto">
        <TierBadge balance={wallet.balance} size="sm" />
        <div className="flex items-center gap-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-1.5">
          <div className="text-xs">
            <div className="text-white font-mono">{truncateAddr(wallet.address)}</div>
            <BalanceStatus />
          </div>
          <button onClick={disconnect} title="Disconnect" className="text-[#555] hover:text-[#E24B4A] ml-2">
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </header>
  );
}