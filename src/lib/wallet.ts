import {
  UNISAT,
  XVERSE,
  OKX,
  MAGIC_EDEN,
  type ProviderType,
} from "@omnisat/lasereyes";

export const SUPPORTED_WALLETS: { id: ProviderType; name: string; color: string }[] = [
  { id: UNISAT as ProviderType, name: "Unisat", color: "#F7931A" },
  { id: XVERSE as ProviderType, name: "Xverse", color: "#7B61FF" },
  { id: OKX as ProviderType, name: "OKX Wallet", color: "#ffffff" },
  { id: MAGIC_EDEN as ProviderType, name: "Magic Eden", color: "#E62E7B" },
];

export const DOG_RUNE_NAME = "DOG•GO•TO•THE•MOON";
export const DOG_RUNE_NAME_PLAIN = "DOGGOTOTHEMOON";
export const DOG_TOTAL_SUPPLY = 100_000_000_000;