export const TOTAL_SUPPLY = 100_000_000_000;

function genPriceHistory() {
  const days = 30;
  const out: { date: string; price: number }[] = [];
  let p = 0.0048;
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    // deterministic-ish volatility
    const seed = Math.sin(i * 12.9898) * 43758.5453;
    const noise = (seed - Math.floor(seed)) - 0.5; // -0.5..0.5
    p = p * (1 + noise * 0.08);
    if (i === 0) p = 0.00621;
    out.push({ date: d.toISOString().slice(5, 10), price: Number(p.toFixed(6)) });
  }
  return out;
}
export const priceHistory = genPriceHistory();

export const mockNews = [
  { tag: "Protocol", title: "Runes protocol crossed 50M transactions on Bitcoin", time: "2 hours ago" },
  { tag: "$DOG", title: "$DOG enters new exchange — Gate.io listing confirmed", time: "5 hours ago" },
  { tag: "Community", title: "DOG-7 results: New roadmap approved by community", time: "1 day ago" },
  { tag: "BTC", title: "Bitcoin hits new ATH — implications for Runes tokens", time: "2 days ago" },
  { tag: "Analysis", title: "On-chain analysis: Accumulation pattern detected in top wallets", time: "3 days ago" },
];

export type Tier = "OG Whale" | "Whale" | "Holder" | "Shrimp";
export function getTier(balance: number): Tier {
  if (balance >= 1_000_000_000) return "OG Whale";
  if (balance >= 100_000_000) return "Whale";
  if (balance >= 1_000_000) return "Holder";
  return "Shrimp";
}
export function tierColor(t: Tier) {
  switch (t) {
    case "OG Whale": return "bg-yellow-500/15 text-yellow-400 border-yellow-500/30";
    case "Whale": return "bg-[#F7931A]/15 text-[#F7931A] border-[#F7931A]/30";
    case "Holder": return "bg-neutral-700/40 text-neutral-300 border-neutral-600";
    default: return "bg-neutral-800 text-neutral-400 border-neutral-700";
  }
}

export interface ForumPost {
  id: string;
  author: string;
  authorBalance: number;
  isModerator?: boolean;
  title: string;
  excerpt: string;
  tags: string[];
  likes: number;
  replies: number;
  time: string;
  body: string;
}

export const mockPosts: ForumPost[] = [
  {
    id: "1", author: "whale_watcher", authorBalance: 280_000_000,
    title: "Runes protocol crossed 50M transactions — what this means for $DOG",
    excerpt: "Massive milestone for Runes. Activity is increasing weekly and $DOG remains the dominant ticker by holders.",
    tags: ["Runes", "Analysis"], likes: 142, replies: 38, time: "2h ago",
    body: "Massive milestone for Runes. Activity is increasing weekly and $DOG remains the dominant ticker by holders. Network effects are real — adoption keeps compounding."
  },
  {
    id: "2", author: "runes_explorer", authorBalance: 1_100_000_000,
    title: "Check dogdata.xyz — holder distribution breakdown is live",
    excerpt: "New dashboard is live with full holder distribution. Top 10 wallets, gini coefficient, daily flows, all visualized.",
    tags: ["Data", "Tools"], likes: 98, replies: 21, time: "5h ago",
    body: "Full breakdown live at dogdata.xyz — top wallets, distribution curves, daily netflow."
  },
  {
    id: "3", author: "satoshi_dog", authorBalance: 500_000_000, isModerator: true,
    title: "DOG-8 voting reminder — connect wallet before June 3rd",
    excerpt: "Quorum is close. Make sure your wallet is connected and your vote is counted before the deadline.",
    tags: ["Governance", "Pinned"], likes: 220, replies: 54, time: "1d ago",
    body: "Reminder: DOG-8 closes June 7. Quorum nearly reached. Vote!"
  },
  {
    id: "4", author: "btc_maxi_pl", authorBalance: 45_000_000,
    title: "New Gate.io listing confirmed — price impact analysis",
    excerpt: "Looking at historical Runes listings: avg +12% on day-1 volume spike. $DOG could see similar dynamics.",
    tags: ["$DOG", "Exchanges"], likes: 76, replies: 19, time: "1d ago",
    body: "Detailed analysis of past listings and what to expect from Gate.io listing."
  },
  {
    id: "5", author: "diamond_paws", authorBalance: 890_000_000,
    title: "Why $DOG is the most decentralized Runes token",
    excerpt: "Comparing distribution across Runes tokens. $DOG wins on holder count and gini distribution by a wide margin.",
    tags: ["Analysis", "Community"], likes: 311, replies: 67, time: "2d ago",
    body: "Deep dive on decentralization metrics across the Runes ecosystem."
  },
];

export interface Proposal {
  id: string; status: "Active" | "Closed" | "Passed" | "Rejected";
  title: string; description: string; closes: string; daysLeft?: number;
  yesDog: number; noDog: number; votes: number; quorum: number;
}

export const mockProposals: Proposal[] = [
  { id: "DOG-8", status: "Active", title: "Allocate 2% of treasury to partnership marketing",
    description: "Use 2% of the community treasury to fund partnership campaigns with major BTC ecosystem projects over Q3 2025.",
    closes: "June 7", daysLeft: 3, yesDog: 68_400_000_000, noDog: 31_600_000_000, votes: 4821, quorum: 68 },
  { id: "DOG-9", status: "Active", title: "Add liquidity pool on new DEX using 1% treasury",
    description: "Bootstrap liquidity on a newly launched Runes DEX to deepen markets and reduce slippage.",
    closes: "June 10", daysLeft: 6, yesDog: 81_000_000_000, noDog: 19_000_000_000, votes: 2108, quorum: 52 },
  { id: "DOG-7", status: "Passed", title: "Approve new community roadmap Q3 2025",
    description: "Roadmap includes governance v2, treasury transparency reports, and expanded events.",
    closes: "May 22", yesDog: 74_000_000_000, noDog: 26_000_000_000, votes: 6432, quorum: 100 },
];

export interface DogEvent {
  id: string; day: number; month: string; type: "AMA" | "Giveaway" | "Meetup" | "Alpha Call";
  title: string; description: string; requirements: string;
  status: "Registered" | "Open" | "Coming Soon";
}

export const mockEvents: DogEvent[] = [
  { id: "e1", day: 7, month: "JUN", type: "AMA",
    title: "DOG Holders AMA with core team", description: "Live Q&A session — submit your questions in advance.",
    requirements: "All holders", status: "Registered" },
  { id: "e2", day: 14, month: "JUN", type: "Giveaway",
    title: "Giveaway #12 — Pool of 50M $DOG", description: "Monthly community giveaway, auto-verified by balance.",
    requirements: "Min. 1M $DOG to participate", status: "Open" },
  { id: "e3", day: 21, month: "JUN", type: "Meetup",
    title: "Bitcoin Conference — $DOG Community Meetup", description: "In-person meetup at the Bitcoin Conference in Miami.",
    requirements: "Open to all holders · Miami, FL", status: "Coming Soon" },
  { id: "e4", day: 4, month: "JUL", type: "Alpha Call",
    title: "Exclusive alpha call: Runes ecosystem roadmap", description: "Closed call with project leads. Recording for whales only.",
    requirements: "Whales only (100M+ $DOG)", status: "Coming Soon" },
];

export const mockHolders = [
  { rank: 1, wallet: "bc1q...4f8a", balance: 4_200_000_000, lastActive: "2h ago" },
  { rank: 2, wallet: "bc1p...9c2d", balance: 2_800_000_000, lastActive: "5h ago" },
  { rank: 3, wallet: "bc1q...1e7f", balance: 1_900_000_000, lastActive: "1d ago" },
  { rank: 4, wallet: "bc1p...6b3a", balance: 980_000_000, lastActive: "3h ago" },
  { rank: 5, wallet: "bc1q...0d5c", balance: 741_000_000, lastActive: "6h ago" },
  { rank: 6, wallet: "bc1p...7a2b", balance: 620_000_000, lastActive: "1d ago" },
  { rank: 7, wallet: "bc1q...3f9e", balance: 510_000_000, lastActive: "2d ago" },
  { rank: 8, wallet: "bc1p...8c4d", balance: 470_000_000, lastActive: "12h ago" },
  { rank: 9, wallet: "bc1q...5b1a", balance: 410_000_000, lastActive: "4h ago" },
  { rank: 10, wallet: "bc1p...2e6f", balance: 360_000_000, lastActive: "1d ago" },
  { rank: 11, wallet: "bc1q...9d3c", balance: 312_000_000, lastActive: "7h ago" },
  { rank: 12, wallet: "bc1p...4a8b", balance: 280_000_000, lastActive: "1h ago" },
  { rank: 13, wallet: "bc1q...6f2e", balance: 245_000_000, lastActive: "3d ago" },
  { rank: 14, wallet: "bc1p...1c7d", balance: 210_000_000, lastActive: "5h ago" },
  { rank: 15, wallet: "bc1q...8b5a", balance: 188_000_000, lastActive: "9h ago" },
  { rank: 16, wallet: "bc1p...3e9f", balance: 165_000_000, lastActive: "2d ago" },
  { rank: 17, wallet: "bc1q...7d4c", balance: 142_000_000, lastActive: "11h ago" },
  { rank: 18, wallet: "bc1p...5a1b", balance: 128_000_000, lastActive: "6h ago" },
  { rank: 19, wallet: "bc1q...2f8e", balance: 115_000_000, lastActive: "1d ago" },
  { rank: 20, wallet: "bc1p...9c6d", balance: 104_000_000, lastActive: "4h ago" },
];

export const topContributors = [
  { name: "diamond_paws", posts: 24 },
  { name: "satoshi_dog", posts: 19 },
  { name: "whale_watcher", posts: 17 },
  { name: "runes_explorer", posts: 14 },
  { name: "btc_maxi_pl", posts: 11 },
];

export const trendingTags = ["Runes", "Governance", "Analysis", "$DOG", "Exchanges", "Community", "Alpha"];

// ---------- Feed (Twitter-style) ----------
export interface FeedPost {
  id: string;
  author: string;
  address: string;
  balance: number;
  content: string;
  likes: number;
  time: string;
  tags?: string[];
  authorCommunityPoints?: number;
}

export const mockFeedPosts: FeedPost[] = [
  { id: "1", author: "satoshi_dog", address: "bc1q...mod1", balance: 45_000_000,
    content: "Just checked dogdata.xyz — we crossed 31,800 holders! The accumulation continues. #DOG #Bitcoin #Runes",
    likes: 134, time: "15 min ago", tags: ["DOG", "Bitcoin", "Runes"], authorCommunityPoints: 40 },
  { id: "2", author: "whale_watcher", address: "bc1q...4f8a", balance: 280_000_000,
    content: "Big wallet just moved 500M $DOG off exchange. Someone is stacking hard. 👀 This is the accumulation phase before the next leg up.",
    likes: 89, time: "1h ago", authorCommunityPoints: 20 },
  { id: "3", author: "btc_maxi_pl", address: "bc1q...pl01", balance: 45_000,
    content: "Newbie here, just bought my first 40,000 $DOG. Happy to be part of this community! 🐾",
    likes: 67, time: "2h ago", authorCommunityPoints: 0 },
  { id: "4", author: "runes_explorer", address: "bc1p...9c2d", balance: 1_100_000_000,
    content: "Runes protocol is the future of Bitcoin-native tokens. $DOG has first-mover advantage with the largest holder base. We are early. #Runes #DOGonBitcoin",
    likes: 201, time: "3h ago", tags: ["Runes", "DOGonBitcoin"], authorCommunityPoints: 60 },
  { id: "5", author: "diamond_paws", address: "bc1q...dpaw", balance: 890_000_000,
    content: "Group buy initiative incoming — I'm proposing a coordinated buy on June 14th. Check the Initiatives tab for details. Who's in? 🚀",
    likes: 312, time: "5h ago", authorCommunityPoints: 80 },
  { id: "6", author: "hodl_forever", address: "bc1p...hf99", balance: 5_000,
    content: "Even with 5k $DOG I feel part of something big. This community is different. Real people, real Bitcoin. 🙌",
    likes: 156, time: "6h ago", authorCommunityPoints: 10 },
  { id: "7", author: "crypto_wolf_pl", address: "bc1q...wolf", balance: 12_000_000,
    content: "Just joined Business Club — the quality of connections here is insane. Two deals already in progress. $DOG is not just a token, it's a network. 👑",
    likes: 445, time: "8h ago", authorCommunityPoints: 50 },
  { id: "8", author: "nakamoto_dog", address: "bc1p...naka", balance: 3_200_000_000,
    content: "Holding through everything. 3.2B $DOG and not selling a single sat. The protocol fundamentals have never been stronger. #Diamond #Runes",
    likes: 892, time: "12h ago", tags: ["Diamond", "Runes"], authorCommunityPoints: 120 },
];

// ---------- Initiatives ----------
export type InitiativeType = "GROUP BUY" | "AWARENESS CAMPAIGN" | "SOCIAL PUSH" | "HOLD EVENT";
export type InitiativeStatus = "ACTIVE" | "UPCOMING" | "COMPLETED";

export interface Initiative {
  id: string;
  type: InitiativeType;
  status: InitiativeStatus;
  title: string;
  proposer: string;
  proposerBalance: number;
  description: string;
  minDog: number;
  date: string;
  time: string;
  registered: number;
  target: number;
}

export const mockInitiatives: Initiative[] = [
  { id: "1", type: "GROUP BUY", status: "ACTIVE",
    title: "Coordinated buy — June 14th, 2025",
    proposer: "diamond_paws", proposerBalance: 890_000_000,
    description: "Let's coordinate a simultaneous buy on June 14th to create buying pressure. Set your limit orders and let's move together. Every $DOG counts.",
    minDog: 500_000, date: "June 14, 2025", time: "18:00 UTC", registered: 68, target: 200 },
  { id: "2", type: "SOCIAL PUSH", status: "UPCOMING",
    title: "Twitter/X awareness campaign — June 20th",
    proposer: "runes_explorer", proposerBalance: 1_100_000_000,
    description: "Mass posting campaign on X. Everyone posts about $DOG at exactly 15:00 UTC using #DOGonBitcoin. Let's trend worldwide.",
    minDog: 0, date: "June 20, 2025", time: "15:00 UTC", registered: 312, target: 1000 },
  { id: "3", type: "HOLD EVENT", status: "COMPLETED",
    title: "Diamond hands month — May 2025",
    proposer: "nakamoto_dog", proposerBalance: 3_200_000_000,
    description: "Community pledge: no selling during May. 891 holders participated. Result: price up 34% month over month.",
    minDog: 100_000, date: "May 1–31, 2025", time: "All month", registered: 891, target: 500 },
];

// ---------- Business Club ----------
export interface EliteMember {
  username: string;
  balance: number;
  bio: string;
  skills: string[];
}

export const mockEliteMembers: EliteMember[] = [
  { username: "nakamoto_dog", balance: 3_200_000_000,
    bio: "Serial entrepreneur. Building on Bitcoin since 2013. Open to co-founding Bitcoin-native businesses.",
    skills: ["Entrepreneurship", "Bitcoin", "Strategy", "Fundraising"] },
  { username: "crypto_wolf_pl", balance: 12_000_000,
    bio: "Founder of 3 startups. Looking for Bitcoin-native projects to invest in. Early-stage preferred.",
    skills: ["Investing", "VC", "Web3", "Startups"] },
  { username: "whale_watcher", balance: 280_000_000,
    bio: "On-chain analyst. I track large wallet movements across Runes ecosystem. Available for consulting.",
    skills: ["Analytics", "On-chain", "Research", "Trading"] },
  { username: "runes_explorer", balance: 1_100_000_000,
    bio: "Developer building tools for the Runes protocol. Looking for designers and marketers to collaborate.",
    skills: ["Development", "Runes", "Open Source", "APIs"] },
  { username: "diamond_paws", balance: 890_000_000,
    bio: "Marketing director at crypto-native agency. Can help projects with growth, community and content.",
    skills: ["Marketing", "Growth", "Community", "Content"] },
  { username: "satoshi_dog", balance: 45_000_000,
    bio: "Legal advisor specializing in digital assets and tokenization. Based in EU. Happy to help community projects.",
    skills: ["Legal", "Compliance", "Tokenization", "EU Regulation"] },
];

export type OpportunityType = "INVESTMENT" | "PARTNERSHIP" | "SERVICE" | "JOB" | "COLLAB";

export interface Opportunity {
  id: string;
  type: OpportunityType;
  title: string;
  description: string;
  postedBy: string;
  postedByBalance: number;
  sectors: string[];
  details: string;
}

export const mockOpportunities: Opportunity[] = [
  { id: "o1", type: "INVESTMENT",
    title: "Seeking co-investors for Bitcoin infrastructure startup",
    description: "Pre-seed round for a Bitcoin Layer 2 infrastructure project. Building tools for Runes protocol indexing and analytics. Team of 4, 18 months runway target.",
    postedBy: "nakamoto_dog", postedByBalance: 3_200_000_000,
    sectors: ["Infrastructure", "Bitcoin Layer 2", "Dev Tools"],
    details: "$10K–$100K per investor · Q3 2025 · $500K total round" },
  { id: "o2", type: "PARTNERSHIP",
    title: "Marketing agency looking for crypto projects",
    description: "We run growth campaigns for Web3 projects. Looking to partner with 2-3 Bitcoin-native projects for Q3. Portfolio includes top 50 tokens.",
    postedBy: "diamond_paws", postedByBalance: 890_000_000,
    sectors: ["Marketing", "Growth", "Community"],
    details: "Revenue share model · Starting July 2025" },
  { id: "o3", type: "SERVICE",
    title: "On-chain analytics consulting — Runes specialist",
    description: "I track whale movements, holder distribution and accumulation patterns across the Runes ecosystem. Available for weekly reports or one-time analysis.",
    postedBy: "whale_watcher", postedByBalance: 280_000_000,
    sectors: ["Analytics", "Research", "On-chain"],
    details: "Weekly retainer or per-project · DM for pricing" },
  { id: "o4", type: "COLLAB",
    title: "Developer looking for designer — Runes explorer tool",
    description: "Building a public Runes explorer with portfolio tracking. Need a UI/UX designer for 4-6 weeks. Open source project, will tokenize contributor rewards.",
    postedBy: "runes_explorer", postedByBalance: 1_100_000_000,
    sectors: ["Development", "Design", "Open Source"],
    details: "Unpaid + token rewards · 4-6 weeks" },
];