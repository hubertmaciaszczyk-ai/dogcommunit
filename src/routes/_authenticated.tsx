import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { TickerBar } from "@/components/layout/TickerBar";
import { TopBar } from "@/components/layout/TopBar";
import { Sidebar } from "@/components/layout/Sidebar";
import { useAppStore } from "@/store/useAppStore";
import { useWallet } from "@/hooks/useWallet";
import { useEffect } from "react";

export const Route = createFileRoute("/_authenticated")({
  component: AuthLayout,
});

function AuthLayout() {
  const connected = useAppStore((s) => s.wallet.connected);
  const address = useAppStore((s) => s.wallet.address);
  const navigate = useNavigate();
  const { refreshBalance } = useWallet();

  useEffect(() => {
    if (!connected) navigate({ to: "/connect" });
  }, [connected, navigate]);

  // Refresh real $DOG balance on mount and every 5 minutes while connected.
  useEffect(() => {
    if (!connected || !address) return;
    refreshBalance(address);
    const id = setInterval(() => refreshBalance(address), 5 * 60 * 1000);
    return () => clearInterval(id);
  }, [connected, address, refreshBalance]);

  if (!connected) return null;

  return (
    <div className="min-h-screen flex flex-col bg-[#0d0d0d]">
      <TickerBar />
      <TopBar />
      <div className="flex flex-1 min-h-0">
        <Sidebar />
        <main className="flex-1 overflow-auto p-6"><Outlet /></main>
      </div>
    </div>
  );
}