import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Panel, Badge, Avatar } from "@/components/ui-bits/Card";
import { TierBadge } from "@/components/ui/TierBadge";
import { useAppStore, formatDog, truncateAddr } from "@/store/useAppStore";
import { useAccess, ACCESS } from "@/lib/access";
import { Crown, Plus, X, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  getEliteMembers,
  getOpportunities,
  createOpportunity as createOppFn,
  expressInterest as expressInterestFn,
  getMyInterests,
} from "@/lib/api/business";

export const Route = createFileRoute("/_authenticated/business")({
  head: () => ({ meta: [{ title: "Business Club — DOG Community" }] }),
  component: BusinessPage,
});

type OpportunityType = "INVESTMENT" | "PARTNERSHIP" | "SERVICE" | "JOB" | "COLLAB";

type DbMember = {
  address: string;
  username: string | null;
  avatar_url: string | null;
  dog_balance: number;
  bio: string | null;
  skills: string[] | null;
  community_points: number;
};

type DbOpportunity = {
  id: string;
  type: string;
  title: string;
  description: string;
  author_address: string;
  sectors: string[] | null;
  details: string | null;
  created_at: string;
  profiles?: {
    username: string | null;
    tier: string | null;
    dog_balance: number;
  } | null;
};

const OPP_TYPES: OpportunityType[] = ["INVESTMENT", "PARTNERSHIP", "SERVICE", "JOB", "COLLAB"];

function LockedView({ balance }: { balance: number }) {
  const pct = Math.min(100, (balance / 10_000_000) * 100);
  return (
    <div className="max-w-xl mx-auto mt-12">
      <div className="bg-[#111] border border-yellow-400/30 rounded-2xl p-10 text-center">
        <div className="w-16 h-16 rounded-full bg-yellow-950 border border-yellow-400 flex items-center justify-center mx-auto mb-5">
          <Crown size={28} className="text-yellow-400" />
        </div>
        <h1 className="text-2xl font-bold text-white">DOG Business Club</h1>
        <p className="text-sm text-[#aaa] mt-2">Exclusive network for holders with 10M+ $DOG</p>
        <div className="mt-8 space-y-2 text-left">
          <div className="flex justify-between text-xs text-[#aaa]"><span>Your balance</span><span className="text-white">{formatDog(balance)} $DOG</span></div>
          <div className="flex justify-between text-xs text-[#aaa]"><span>Required</span><span className="text-yellow-400">10,000,000 $DOG</span></div>
          <div className="h-2 bg-[#222] rounded-full overflow-hidden mt-2">
            <div className="h-full bg-yellow-400" style={{ width: `${pct}%` }} />
          </div>
          <div className="text-[10px] text-[#555] text-right">{pct.toFixed(1)}% to Elite</div>
        </div>
        <a href="https://magiceden.io" target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-2 mt-8 bg-yellow-400 hover:bg-yellow-300 text-[#0d0d0d] font-semibold text-sm px-5 py-2.5 rounded-lg">
          Get more $DOG <ExternalLink size={14} />
        </a>
        <p className="text-[11px] text-[#555] mt-6">
          Network with serious holders · Post & discover deals · Verified by on-chain balance
        </p>
      </div>
    </div>
  );
}

function MemberCard({ m }: { m: DbMember }) {
  const name = m.username ?? truncateAddr(m.address);
  return (
    <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5">
      <div className="flex items-start gap-3">
        <Avatar name={name} />
        <div className="flex-1 min-w-0">
          <div className="text-sm text-white font-semibold">{name}</div>
          <div className="mt-1"><TierBadge tier="elite" size="sm" /></div>
          <div className="text-xs text-[#F7931A] mt-1">{formatDog(m.dog_balance)} $DOG</div>
        </div>
      </div>
      <p className="text-sm text-[#cccccc] mt-3">"{m.bio ?? "No bio yet."}"</p>
      <div className="flex flex-wrap gap-1.5 mt-3">
        {(m.skills ?? []).map((s) => (
          <span key={s} className="text-[10px] px-2 py-0.5 rounded-md bg-yellow-950 text-yellow-300 border border-yellow-400/30">{s}</span>
        ))}
      </div>
      <button
        onClick={() => toast.success(`Connection request sent to ${name}`)}
        className="mt-4 w-full text-sm py-2 rounded-lg border border-yellow-400 text-yellow-300 hover:bg-yellow-400/10"
      >
        Connect
      </button>
    </div>
  );
}

function OpportunityCard({ o, hasInterest, onInterest }: {
  o: DbOpportunity;
  hasInterest: boolean;
  onInterest: (id: string) => void;
}) {
  const postedBy = o.profiles?.username ?? truncateAddr(o.author_address);
  const postedByBalance = o.profiles?.dog_balance ?? 0;
  return (
    <Panel>
      <div className="flex items-start justify-between gap-3 mb-2">
        <Badge variant="orange">{o.type}</Badge>
        <div className="text-xs text-[#aaa] flex items-center gap-2">
          Posted by <span className="text-white">{postedBy}</span>
          <TierBadge balance={postedByBalance} size="sm" />
        </div>
      </div>
      <h3 className="text-lg font-semibold text-white">{o.title}</h3>
      <p className="text-sm text-[#cccccc] mt-2">{o.description}</p>
      <div className="text-xs text-[#aaa] mt-3">
        <div>Sectors: {(o.sectors ?? []).join(" · ")}</div>
        {o.details && <div className="mt-1 text-[#F7931A]">{o.details}</div>}
      </div>
      <button
        onClick={() => onInterest(o.id)}
        disabled={hasInterest}
        className={`mt-4 text-sm px-4 py-2 rounded-lg border ${hasInterest ? "border-[#555] text-[#555] cursor-not-allowed" : "border-yellow-400 text-yellow-300 hover:bg-yellow-400/10"}`}
      >
        {hasInterest ? "Interest Expressed ✓" : "Express Interest"}
      </button>
    </Panel>
  );
}

function BusinessPage() {
  const access = useAccess(ACCESS.business.view);
  const { wallet, username } = useAppStore();

  const [members, setMembers] = useState<DbMember[]>([]);
  const [opps, setOpps] = useState<DbOpportunity[]>([]);
  const [myInterests, setMyInterests] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"members" | "opps">("members");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    type: "INVESTMENT" as OpportunityType,
    title: "", description: "", sectors: "", details: "",
  });

  useEffect(() => {
    if (!access.allowed || !wallet.token) return;
    async function load() {
      try {
        const [rawMembers, rawOpps, rawInterests] = await Promise.all([
          (getEliteMembers({ data: { token: wallet.token } }) as unknown) as Promise<DbMember[]>,
          (getOpportunities({ data: { token: wallet.token } }) as unknown) as Promise<DbOpportunity[]>,
          (getMyInterests({ data: { token: wallet.token } }) as unknown) as Promise<string[]>,
        ]);
        setMembers(rawMembers as DbMember[]);
        setOpps(rawOpps as DbOpportunity[]);
        setMyInterests(rawInterests as string[]);
      } catch (err) {
        toast.error("Failed to load Business Club data", { description: String(err) });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [wallet.token, access.allowed]);

  const handleInterest = async (oppId: string) => {
    if (!wallet.token) { toast.error("Not authenticated"); return; }
    setMyInterests((prev) => [...prev, oppId]);
    try {
      await expressInterestFn({ data: { token: wallet.token, opportunityId: oppId } });
      toast.success("Interest expressed — they'll be notified");
    } catch (err) {
      setMyInterests((prev) => prev.filter((id) => id !== oppId));
      toast.error("Failed to express interest", { description: String(err) });
    }
  };

  const submit = async () => {
    if (!form.title.trim()) return toast.error("Title required");
    if (!wallet.token) { toast.error("Not authenticated"); return; }
    try {
      const created = await createOppFn({
        data: {
          token: wallet.token,
          type: form.type,
          title: form.title,
          description: form.description.slice(0, 300),
          sectors: form.sectors.split(",").map((s) => s.trim()).filter(Boolean),
          details: form.details,
        },
      }) as unknown as DbOpportunity;
      setOpps((prev) => [created, ...prev]);
      setShowModal(false);
      setForm({ type: "INVESTMENT", title: "", description: "", sectors: "", details: "" });
      toast.success("Opportunity posted");
    } catch (err) {
      toast.error("Failed to post opportunity", { description: String(err) });
    }
  };

  if (!access.allowed) return <LockedView balance={wallet.balance} />;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="animate-spin text-[#F7931A]" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Crown className="text-yellow-400" size={24} /> DOG Business Club
          </h1>
          <p className="text-sm text-[#aaa]">An exclusive network of {members.length} verified DOG Elite members</p>
        </div>
        <div className="bg-yellow-950/40 border border-yellow-400/30 rounded-lg px-4 py-2 flex items-center gap-3">
          <Avatar name={username} />
          <div>
            <div className="text-sm text-white font-medium">{username}</div>
            <div className="flex items-center gap-2">
              <TierBadge tier="elite" size="sm" />
              <span className="text-xs text-[#F7931A]">{formatDog(wallet.balance)} $DOG</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-1 border-b border-[#2a2a2a]">
        {([["members", "Members"], ["opps", "Business Opportunities"]] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2 text-sm border-b-2 ${tab === id ? "text-yellow-400 border-yellow-400" : "text-[#aaa] border-transparent hover:text-white"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "members" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {members.map((m) => <MemberCard key={m.address} m={m} />)}
          {members.length === 0 && (
            <div className="text-sm text-[#555] text-center py-8 col-span-2">No Elite members found.</div>
          )}
        </div>
      )}

      {tab === "opps" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-[#0d0d0d] font-semibold text-sm px-4 py-2 rounded-lg"
            >
              <Plus size={16} /> Post Opportunity
            </button>
          </div>
          {opps.map((o) => (
            <OpportunityCard
              key={o.id}
              o={o}
              hasInterest={myInterests.includes(o.id)}
              onInterest={handleInterest}
            />
          ))}
          {opps.length === 0 && (
            <div className="text-sm text-[#555] text-center py-8">No opportunities posted yet.</div>
          )}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center px-4" onClick={() => setShowModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className="bg-[#111] border border-[#2a2a2a] rounded-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Post Business Opportunity</h3>
              <button onClick={() => setShowModal(false)} className="text-[#aaa]"><X size={18} /></button>
            </div>
            <div className="space-y-3">
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as OpportunityType })}
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white"
              >
                {OPP_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Title"
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-yellow-400"
              />
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value.slice(0, 300) })}
                placeholder="Description (max 300 chars)"
                rows={4}
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-yellow-400"
              />
              <input
                value={form.sectors}
                onChange={(e) => setForm({ ...form, sectors: e.target.value })}
                placeholder="Sectors (comma-separated)"
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white"
              />
              <input
                value={form.details}
                onChange={(e) => setForm({ ...form, details: e.target.value })}
                placeholder="Key details (budget, timeline, etc.)"
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setShowModal(false)} className="text-sm px-4 py-2 text-[#aaa]">Cancel</button>
              <button onClick={submit} className="text-sm px-4 py-2 bg-yellow-400 hover:bg-yellow-300 text-[#0d0d0d] font-semibold rounded-lg">Post</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
