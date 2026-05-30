import { Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { useWallet } from "@/hooks/useWallet";
import { formatDog } from "@/store/useAppStore";

export function BalanceStatus() {
  const { balance, balanceLoading, balanceError, balanceSource, refreshBalance } = useWallet();

  if (balanceLoading) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-[#aaa]">
        <Loader2 size={12} className="animate-spin text-[#F7931A]" />
        Verifying…
      </div>
    );
  }

  if (balanceError) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-[#E24B4A]">
        <AlertCircle size={12} />
        Balance unavailable
        <button onClick={() => refreshBalance()} className="hover:text-white ml-1" title="Retry">
          <RefreshCw size={11} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[#F7931A] font-medium text-xs">{formatDog(balance)} $DOG</span>
      <span className="text-[10px] text-[#4CAF50]" title={`source: ${balanceSource || "—"}`}>●</span>
    </div>
  );
}