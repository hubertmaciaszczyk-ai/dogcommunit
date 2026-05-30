import { useCallback } from "react";
import * as LaserEyes from "@omnisat/lasereyes";
import { useAppStore } from "@/store/useAppStore";
import { fetchDogBalance, fetchDogPrice } from "@/lib/balance";
import { SUPPORTED_WALLETS } from "@/lib/wallet";

export function useWallet() {
  // useLaserEyes throws if called outside <LaserEyesProvider>. During SSR /
  // the first client render (before mount) the provider is absent, so guard
  // the call and fall back to a no-op shape.
  let laser: any;
  try {
    laser = (LaserEyes as any).useLaserEyes();
  } catch {
    laser = {
      address: "",
      paymentAddress: "",
      connect: async () => {
        throw new Error("Wallet provider not ready yet");
      },
      disconnect: async () => {},
    };
  }
  const wallet = useAppStore((s) => s.wallet);
  const balanceLoading = useAppStore((s) => s.balanceLoading);
  const balanceError = useAppStore((s) => s.balanceError);
  const balanceSource = useAppStore((s) => s.balanceSource);
  const dogPrice = useAppStore((s) => s.dogPrice);
  const setWalletSession = useAppStore((s) => s.setWalletSession);
  const setBalance = useAppStore((s) => s.setBalance);
  const setBalanceLoading = useAppStore((s) => s.setBalanceLoading);
  const setBalanceError = useAppStore((s) => s.setBalanceError);
  const setBalanceSource = useAppStore((s) => s.setBalanceSource);
  const setPrice = useAppStore((s) => s.setPrice);
  const storeDisconnect = useAppStore((s) => s.disconnect);

  const refreshBalance = useCallback(
    async (addr?: string) => {
      const address = addr || wallet.address;
      if (!address) return;
      setBalanceLoading(true);
      setBalanceError(null);
      try {
        const [result, price] = await Promise.all([
          fetchDogBalance(address),
          fetchDogPrice(),
        ]);
        if (price > 0) setPrice(price);
        setBalanceSource(result.source);
        if (result.source === "unavailable") {
          setBalanceError("Could not fetch $DOG balance — all sources unavailable.");
          setBalance(0);
        } else {
          setBalance(result.balance);
        }
      } catch {
        setBalanceError("Balance fetch failed.");
      } finally {
        setBalanceLoading(false);
      }
    },
    [wallet.address, setBalance, setBalanceError, setBalanceLoading, setBalanceSource, setPrice]
  );

  const connect = useCallback(
    async (walletId: string) => {
      await laser.connect(walletId as any);
      const address = laser.address || laser.paymentAddress;
      if (!address) {
        // address may populate after a tick; let caller retry via effect in connect page
        throw new Error("No address returned from wallet");
      }
      setWalletSession(address, walletId);
      await refreshBalance(address);
    },
    [laser, setWalletSession, refreshBalance]
  );

  const disconnect = useCallback(async () => {
    try {
      await laser.disconnect();
    } catch {
      /* ignore */
    }
    storeDisconnect();
  }, [laser, storeDisconnect]);

  return {
    connected: wallet.connected,
    address: wallet.address,
    balance: wallet.balance,
    provider: wallet.provider,
    dogPrice,
    balanceLoading,
    balanceError,
    balanceSource,
    connect,
    disconnect,
    refreshBalance,
    supportedWallets: SUPPORTED_WALLETS,
    laser,
  };
}