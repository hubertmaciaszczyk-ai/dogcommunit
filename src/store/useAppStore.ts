import { create } from "zustand";
import { persist } from "zustand/middleware";
import { TOTAL_SUPPLY } from "@/data/mockData";
import type { BalanceSource } from "@/lib/balance";

interface Wallet {
  connected: boolean;
  address: string;
  balance: number;
  provider: string;
  token: string; // JWT issued by server after wallet signature verification
}

interface AppState {
  wallet: Wallet;
  dogPrice: number;
  marketCap: number;
  holders: number;
  volume24h: number;
  votes: Record<string, "yes" | "no">;
  registrations: Record<string, boolean>;
  initiativeRegistrations: Record<string, boolean>;
  initiativeProofs: Record<string, boolean>;
  likedPosts: Record<string, boolean>;
  profileBio: string;
  profileSkills: string[];
  username: string;
  avatar: string | null;
  communityPoints: number;
  balanceLoading: boolean;
  balanceError: string | null;
  balanceSource: BalanceSource | "";

  // ---- Wallet actions ----
  /** Legacy mock connect (Demo Mode only) */
  connect: (provider: string) => void;
  /** Set session after real wallet auth — stores JWT token */
  setConnected: (address: string, provider: string, token: string) => void;
  setWalletSession: (address: string, provider: string) => void;
  disconnect: () => void;

  // ---- Balance / price ----
  setPrice: (p: number) => void;
  setBalance: (b: number) => void;
  setBalanceLoading: (v: boolean) => void;
  setBalanceError: (e: string | null) => void;
  setBalanceSource: (s: BalanceSource | "") => void;

  // ---- Community actions ----
  castVote: (id: string, choice: "yes" | "no") => void;
  registerEvent: (id: string) => void;
  registerInitiative: (id: string) => void;
  toggleLike: (id: string) => void;

  // ---- Profile ----
  setProfileBio: (b: string) => void;
  setProfileSkills: (s: string[]) => void;
  setUsername: (u: string) => void;
  setAvatar: (a: string | null) => void;
  setCommunityPoints: (n: number) => void;
  submitInitiativeProof: (id: string) => void;
}

const initialPrice = 0.00621;

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      wallet: { connected: false, address: "", balance: 0, provider: "", token: "" },
      dogPrice: initialPrice,
      marketCap: initialPrice * TOTAL_SUPPLY,
      holders: 31842,
      volume24h: 18_400_000,
      votes: {},
      registrations: { e1: true },
      initiativeRegistrations: {},
      initiativeProofs: {},
      likedPosts: {},
      profileBio: "Long-term $DOG holder. Building on Bitcoin.",
      profileSkills: ["Bitcoin", "Runes", "Community"],
      username: "dog_holder",
      avatar: null,
      communityPoints: 0,
      balanceLoading: false,
      balanceError: null,
      balanceSource: "",

      // ---- Wallet ----
      connect: (provider) =>
        set({
          wallet: {
            connected: true,
            address: "bc1q9x4plr8tjqvk0nz7m2x5d3wcv6mock4f8a",
            balance: 12_500_000,
            provider,
            token: "",
          },
        }),

      setConnected: (address, provider, token) =>
        set((s) => ({
          wallet: {
            connected: true,
            address,
            provider,
            token,
            balance: s.wallet.balance,
          },
          balanceError: null,
          balanceSource: "",
        })),

      setWalletSession: (address, provider) =>
        set((s) => ({
          wallet: { ...s.wallet, connected: true, address, provider },
        })),

      disconnect: () =>
        set({
          wallet: { connected: false, address: "", balance: 0, provider: "", token: "" },
          balanceError: null,
          balanceSource: "",
        }),

      // ---- Balance / price ----
      setPrice: (p) => set({ dogPrice: p, marketCap: p * TOTAL_SUPPLY }),
      setBalance: (b) => set((s) => ({ wallet: { ...s.wallet, balance: b } })),
      setBalanceLoading: (v) => set({ balanceLoading: v }),
      setBalanceError: (e) => set({ balanceError: e }),
      setBalanceSource: (s) => set({ balanceSource: s }),

      // ---- Community ----
      castVote: (id, choice) =>
        set((s) => ({ votes: { ...s.votes, [id]: choice } })),
      registerEvent: (id) =>
        set((s) => ({ registrations: { ...s.registrations, [id]: true } })),
      registerInitiative: (id) =>
        set((s) => ({ initiativeRegistrations: { ...s.initiativeRegistrations, [id]: true } })),
      toggleLike: (id) =>
        set((s) => ({ likedPosts: { ...s.likedPosts, [id]: !s.likedPosts[id] } })),

      // ---- Profile ----
      setProfileBio: (b) => set({ profileBio: b }),
      setProfileSkills: (s) => set({ profileSkills: s }),
      setUsername: (u) => set({ username: u.slice(0, 24) }),
      setAvatar: (a) => set({ avatar: a }),
      setCommunityPoints: (n) => set({ communityPoints: n }),
      submitInitiativeProof: (id) =>
        set((s) =>
          s.initiativeProofs[id]
            ? s
            : {
                initiativeProofs: { ...s.initiativeProofs, [id]: true },
                communityPoints: s.communityPoints + 10,
              },
        ),
    }),
    { name: "dog-community-store" },
  ),
);

// ---- Utility helpers ----

export function truncateAddr(a: string) {
  if (!a) return "";
  return a.slice(0, 6) + "..." + a.slice(-4);
}

export function formatDog(n: number) {
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(2) + "B";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toString();
}

export function formatUsd(n: number) {
  if (n >= 1_000_000_000) return "$" + (n / 1_000_000_000).toFixed(2) + "B";
  if (n >= 1_000_000) return "$" + (n / 1_000_000).toFixed(2) + "M";
  if (n >= 1_000) return "$" + (n / 1_000).toFixed(1) + "K";
  return "$" + n.toFixed(2);
}
