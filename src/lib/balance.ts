import { DOG_RUNE_NAME, DOG_RUNE_NAME_PLAIN } from "@/lib/wallet";

export type BalanceSource = "unisat" | "hiro" | "dogdata" | "unavailable";

async function fetchFromUnisat(address: string): Promise<number | null> {
  try {
    const apiKey = import.meta.env.VITE_UNISAT_API_KEY as string | undefined;
    if (!apiKey) return null;
    const res = await fetch(
      `https://open-api.unisat.io/v1/indexer/address/${address}/runes/balance-list`,
      { headers: { Authorization: `Bearer ${apiKey}` } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const list: any[] = data?.data?.detail ?? [];
    const dog = list.find(
      (r) => r.spacedRune === DOG_RUNE_NAME || r.rune === DOG_RUNE_NAME_PLAIN
    );
    if (!dog) return 0;
    const divisibility = Number(dog.divisibility ?? 0);
    const raw = Number(dog.amount ?? 0);
    return divisibility > 0 ? raw / Math.pow(10, divisibility) : raw;
  } catch {
    return null;
  }
}

async function fetchFromHiro(address: string): Promise<number | null> {
  try {
    const etching = encodeURIComponent(DOG_RUNE_NAME);
    const res = await fetch(
      `https://api.hiro.so/runes/v1/addresses/${address}/balances/${etching}`
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.balance != null) {
        const divisibility = Number(data?.rune?.divisibility ?? 0);
        const raw = Number(data.balance);
        return divisibility > 0 ? raw / Math.pow(10, divisibility) : raw;
      }
    }
    // Fallback: list balances
    const listRes = await fetch(
      `https://api.hiro.so/runes/v1/addresses/${address}/balances?limit=60`
    );
    if (!listRes.ok) return null;
    const list = await listRes.json();
    const entries: any[] = list?.results ?? [];
    const dog = entries.find(
      (r) =>
        r?.rune?.spaced_name === DOG_RUNE_NAME ||
        r?.rune?.name === DOG_RUNE_NAME_PLAIN
    );
    if (!dog) return 0;
    const divisibility = Number(dog?.rune?.divisibility ?? 0);
    const raw = Number(dog.balance ?? dog.total_balance ?? 0);
    return divisibility > 0 ? raw / Math.pow(10, divisibility) : raw;
  } catch {
    return null;
  }
}

async function fetchFromDogdata(address: string): Promise<number | null> {
  try {
    const res = await fetch(`https://dogdata.xyz/api/address/${address}`, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.dogBalance != null) return Number(data.dogBalance);
    return null;
  } catch {
    return null;
  }
}

export async function fetchDogBalance(
  address: string
): Promise<{ balance: number; source: BalanceSource }> {
  const unisat = await fetchFromUnisat(address);
  if (unisat !== null) return { balance: unisat, source: "unisat" };

  const hiro = await fetchFromHiro(address);
  if (hiro !== null) return { balance: hiro, source: "hiro" };

  const dogdata = await fetchFromDogdata(address);
  if (dogdata !== null) return { balance: dogdata, source: "dogdata" };

  return { balance: 0, source: "unavailable" };
}

export async function fetchDogPrice(): Promise<number> {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=dog-go-to-the-moon-runes&vs_currencies=usd"
    );
    if (!res.ok) return 0;
    const data = await res.json();
    return Number(data?.["dog-go-to-the-moon-runes"]?.usd ?? 0);
  } catch {
    return 0;
  }
}