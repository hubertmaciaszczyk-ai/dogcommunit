import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Logo } from "@/components/layout/Logo";
import { Shield, Loader2, AlertCircle, FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { useWallet } from "@/hooks/useWallet";
import { useAppStore } from "@/store/useAppStore";
import { getNonce, verifyAndLogin } from "@/lib/api/auth";

export const Route = createFileRoute("/connect")({
  head: () => ({ meta: [{ title: "Connect Wallet — DOG Community" }] }),
  component: ConnectPage,
});

const TIER_PREVIEW = [
  { emoji: "🐾", label: "Community", req: "Any amount" },
  { emoji: "🔶", label: "Holder",    req: "1M+ $DOG"   },
  { emoji: "👑", label: "Elite",     req: "10M+ $DOG"  },
];

function ConnectPage() {
  const navigate = useNavigate();
  const { laser, supportedWallets, balanceLoading } = useWallet();
  const setConnected = useAppStore((s) => s.setConnected);
  const setBalance    = useAppStore((s) => s.setBalance);
  const setBalanceSource = useAppStore((s) => s.setBalanceSource);
  const setPrice      = useAppStore((s) => s.setPrice);
  const storeConnect  = useAppStore((s) => s.connect);

  const [connecting, setConnecting] = useState<string | null>(null);
  const [error, setError]           = useState<string | null>(null);

  const handleConnect = async (walletId: string, name: string) => {
    setConnecting(walletId);
    setError(null);

    try {
      // ── Step 1: connect wallet via LaserEyes ──────────────────────────
      await laser.connect(walletId as any);
      const address = laser.address || laser.paymentAddress;
      if (!address) throw new Error("Wallet connected but no address returned — try again.");

      // ── Step 2: request a server-issued nonce ─────────────────────────
      const { nonce, message } = await getNonce({ data: { address } });

      // ── Step 3: sign the nonce with the connected wallet ──────────────
      let signature: string;
      try {
        signature = await laser.signMessage(message);
      } catch {
        throw new Error("Signing cancelled — approve the signature request in your wallet.");
      }

      // ── Step 4: verify signature server-side, get JWT + balance ───────
      const result = await verifyAndLogin({ data: { address, nonce, signature } });

      // ── Step 5: persist session in Zustand store ──────────────────────
      setConnected(result.address, walletId, result.token);
      setBalance(result.balance);
      setBalanceSource(result.balanceSource as any);
      if (result.dogPrice > 0) setPrice(result.dogPrice);

      toast.success(`Connected — ${name}`, {
        description: `$DOG balance verified on-chain · Tier: ${result.tier}`,
      });
      navigate({ to: "/feed" });

    } catch (err: any) {
      const msg = String(err?.message ?? err);
      if (/not installed|not found|undefined|no provider/i.test(msg)) {
        setError(`${name} is not installed or not detected in this browser.`);
      } else if (/Unauthorized|Invalid.*signature/i.test(msg)) {
        setError("Signature verification failed. Make sure you approved the sign request.");
      } else {
        setError(msg || "Connection failed. Please try again.");
      }
    } finally {
      setConnecting(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0d0d] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-6"><Logo /></div>
        <div className="bg-[#111111] border border-[#2a2a2a] rounded-xl p-8">
          <h1 className="text-2xl font-bold text-white text-center">
            Connect your Bitcoin wallet
          </h1>
          <p className="text-sm text-[#aaaaaa] text-center mt-2">
            Your $DOG balance is verified on-chain. Access level depends on how many $DOG you hold.
          </p>

          {/* Tier preview */}
          <div className="grid grid-cols-3 gap-2 mt-6">
            {TIER_PREVIEW.map((t) => (
              <div key={t.label} className="bg-[#0d0d0d] border border-[#2a2a2a] rounded-lg p-3 text-center">
                <div className="text-xl">{t.emoji}</div>
                <div className="text-xs text-white font-semibold mt-1">{t.label}</div>
                <div className="text-[10px] text-[#888] mt-0.5">{t.req}</div>
              </div>
            ))}
          </div>

          {/* Real wallet buttons */}
          <div className="space-y-2 mt-6">
            {supportedWallets.map((w) => (
              <button
                key={w.id}
                onClick={() => handleConnect(w.id, w.name)}
                disabled={!!connecting || balanceLoading}
                className="w-full flex items-center gap-3 bg-[#1a1a1a] hover:border-[#F7931A] border border-[#2a2a2a] rounded-lg px-4 py-3 transition-colors group disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{ backgroundColor: w.color, color: "#0d0d0d" }}
                >
                  {w.name[0]}
                </div>
                <div className="flex-1 text-left">
                  <div className="text-white text-sm font-medium">{w.name}</div>
                </div>
                {connecting === w.id ? (
                  <Loader2 size={16} className="text-[#F7931A] animate-spin" />
                ) : (
                  <div className="text-xs text-[#aaaaaa] group-hover:text-[#F7931A]">Connect →</div>
                )}
              </button>
            ))}
          </div>

          {/* Separator */}
          <div className="relative flex items-center my-4">
            <div className="flex-1 border-t border-[#2a2a2a]" />
            <span className="px-3 text-xs text-[#555]">or</span>
            <div className="flex-1 border-t border-[#2a2a2a]" />
          </div>

          {/* Demo Mode button */}
          <button
            onClick={() => {
              storeConnect("demo");
              toast.success("Demo Mode active", {
                description: "Logged in with 12.5M $DOG · Elite tier",
              });
              navigate({ to: "/feed" });
            }}
            disabled={!!connecting || balanceLoading}
            className="w-full flex items-center gap-3 bg-[#1a1a1a] hover:border-yellow-400/60 border border-dashed border-[#3a3a3a] rounded-lg px-4 py-3 transition-colors group disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="w-9 h-9 rounded-full bg-yellow-950 border border-yellow-700 flex items-center justify-center shrink-0">
              <FlaskConical size={16} className="text-yellow-400" />
            </div>
            <div className="flex-1 text-left">
              <div className="text-yellow-300 text-sm font-medium">Demo Mode</div>
              <div className="text-[10px] text-[#777] mt-0.5">12.5M $DOG · Elite · no wallet needed</div>
            </div>
            <div className="text-xs text-[#555] group-hover:text-yellow-400">Try →</div>
          </button>

          {/* Loading state */}
          {balanceLoading && (
            <div className="mt-4 flex items-center gap-2 text-xs text-[#aaa]">
              <Loader2 size={12} className="animate-spin text-[#F7931A]" />
              Verifying $DOG balance on-chain…
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="mt-4 flex items-start gap-2 text-xs text-[#E24B4A] bg-[#E24B4A]/10 border border-[#E24B4A]/30 rounded-lg p-3">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              {error}
            </div>
          )}
        </div>

        {/* Security notice */}
        <div className="mt-4 flex items-start gap-3 bg-[#111111] border border-[#2a2a2a] rounded-lg p-4">
          <Shield className="text-[#4CAF50] mt-0.5 shrink-0" size={18} />
          <div className="text-xs text-[#aaaaaa]">
            You will be asked to sign a one-time message to verify wallet ownership.
            No transaction is sent, no funds move. Private keys never leave your device.
          </div>
        </div>
        <p className="text-[11px] text-[#555] text-center mt-4">
          Balance verified via Unisat · Hiro · dogdata.xyz
        </p>
      </div>
    </div>
  );
}
