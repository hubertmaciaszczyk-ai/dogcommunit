import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { TOTAL_SUPPLY } from "@/data/mockData";
import { Badge, Panel } from "@/components/ui-bits/Card";
import { useAppStore, formatDog } from "@/store/useAppStore";
import { CheckCircle2, ChevronDown, Plus, Loader2 } from "lucide-react";
import { useAccess } from "@/lib/access";
import { toast } from "sonner";
import {
  getProposals,
  castVote as castVoteApi,
  getMyVotes,
} from "@/lib/api/governance";

export const Route = createFileRoute("/_authenticated/governance")({
  head: () => ({ meta: [{ title: "Governance — DOG Community" }] }),
  component: GovernancePage,
});

type DbProposal = {
  id: string;
  code: string;
  title: string;
  description: string;
  status: string;
  closes_at: string;
  yes_dog?: number;
  no_dog?: number;
  vote_count?: number;
  quorum_pct?: number;
  author_address: string;
  created_at: string;
};

function displayStatus(s: string): string {
  const map: Record<string, string> = {
    active: "Active", passed: "Passed", rejected: "Rejected", closed: "Closed",
  };
  return map[s] ?? s;
}

function statusVariant(s: string): "green" | "red" | "gray" | "orange" {
  if (s === "active") return "green";
  if (s === "passed") return "green";
  if (s === "rejected") return "red";
  return "gray";
}

function daysLeftFrom(closesAt: string): number {
  return Math.max(0, Math.ceil((new Date(closesAt).getTime() - Date.now()) / 86_400_000));
}

function formatCloses(closesAt: string): string {
  return new Date(closesAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function GovernancePage() {
  const [proposals, setProposals] = useState<DbProposal[]>([]);
  const [myVotes, setMyVotes] = useState<Record<string, "yes" | "no">>({});
  const [loading, setLoading] = useState(true);
  const [showClosed, setShowClosed] = useState(false);
  const { wallet } = useAppStore();
  const createAccess = useAccess({ minTier: "holder" });

  useEffect(() => {
    async function load() {
      try {
        const [rawProposals, rawVotes] = await Promise.all([
          (getProposals() as unknown) as Promise<DbProposal[]>,
          wallet.token
            ? (getMyVotes({ data: { token: wallet.token } }) as unknown as Promise<Record<string, "yes" | "no">>)
            : Promise.resolve({} as Record<string, "yes" | "no">),
        ]);
        setProposals(rawProposals as DbProposal[]);
        setMyVotes(rawVotes as Record<string, "yes" | "no">);
      } catch (err) {
        toast.error("Failed to load proposals", { description: err instanceof Error ? err.message : JSON.stringify(err) });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [wallet.token]);

  const vote = async (id: string, choice: "yes" | "no") => {
    if (!wallet.token) { toast.error("Not authenticated"); return; }
    if (myVotes[id]) return toast.error("You already voted on this proposal");

    setMyVotes((prev) => ({ ...prev, [id]: choice }));
    setProposals((prev) => prev.map((p) => {
      if (p.id !== id) return p;
      const w = wallet.balance;
      return {
        ...p,
        yes_dog: choice === "yes" ? (p.yes_dog ?? 0) + w : (p.yes_dog ?? 0),
        no_dog:  choice === "no"  ? (p.no_dog  ?? 0) + w : (p.no_dog  ?? 0),
        vote_count: (p.vote_count ?? 0) + 1,
      };
    }));

    try {
      const res = await castVoteApi({
        data: { token: wallet.token, proposalId: id, choice },
      }) as unknown as { dogVoted: number };
      toast.success("Vote counted", {
        description: `Your ${formatDog(res.dogVoted)} $DOG vote has been counted.`,
      });
    } catch (err) {
      setMyVotes((prev) => { const copy = { ...prev }; delete copy[id]; return copy; });
      setProposals((prev) => prev.map((p) => {
        if (p.id !== id) return p;
        const w = wallet.balance;
        return {
          ...p,
          yes_dog: choice === "yes" ? (p.yes_dog ?? 0) - w : (p.yes_dog ?? 0),
          no_dog:  choice === "no"  ? (p.no_dog  ?? 0) - w : (p.no_dog  ?? 0),
          vote_count: Math.max(0, (p.vote_count ?? 0) - 1),
        };
      }));
      toast.error("Failed to cast vote", { description: err instanceof Error ? err.message : JSON.stringify(err) });
    }
  };

  const active = proposals.filter((p) => p.status === "active");
  const closed  = proposals.filter((p) => p.status !== "active");

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="animate-spin text-[#F7931A]" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white">Governance</h1>
          <p className="text-sm text-[#aaaaaa]">Voting power = your $DOG balance. 1 $DOG = 1 vote.</p>
        </div>
        {createAccess.allowed && (
          <button
            onClick={() => toast.info("Proposal drafting (demo)")}
            className="inline-flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg bg-[#F7931A] hover:bg-[#C47209] text-[#0d0d0d]"
          >
            <Plus size={16} /> New Proposal
          </button>
        )}
      </div>

      <h2 className="text-sm text-[#aaaaaa] uppercase tracking-wider">Active Proposals</h2>
      <div className="space-y-4">
        {active.map((p) => (
          <ProposalCard
            key={p.id}
            p={p}
            voted={myVotes[p.id]}
            userBalance={wallet.balance}
            onVote={vote}
          />
        ))}
        {active.length === 0 && (
          <div className="text-sm text-[#555] text-center py-8">No active proposals at this time.</div>
        )}
      </div>

      <button
        onClick={() => setShowClosed((s) => !s)}
        className="flex items-center gap-2 text-sm text-[#aaaaaa] hover:text-white"
      >
        <ChevronDown size={14} className={showClosed ? "rotate-180 transition" : "transition"} />
        Closed proposals ({closed.length})
      </button>
      {showClosed && (
        <div className="space-y-4">
          {closed.map((p) => (
            <ProposalCard
              key={p.id}
              p={p}
              voted={myVotes[p.id]}
              userBalance={wallet.balance}
              onVote={vote}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ProposalCard({ p, voted, userBalance, onVote }: {
  p: DbProposal;
  voted?: "yes" | "no";
  userBalance: number;
  onVote: (id: string, c: "yes" | "no") => void;
}) {
  const yesDog = p.yes_dog ?? 0;
  const noDog  = p.no_dog  ?? 0;
  const yesPct = (yesDog / TOTAL_SUPPLY) * 100;
  const noPct  = (noDog  / TOTAL_SUPPLY) * 100;
  const quorum = p.quorum_pct ?? Math.round(((yesDog + noDog) / TOTAL_SUPPLY) * 100);
  const totalVotes = p.vote_count ?? 0;
  const variant = statusVariant(p.status);
  const closes  = formatCloses(p.closes_at);
  const dl      = daysLeftFrom(p.closes_at);

  return (
    <Panel>
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-2">
          <Badge variant="orange">{p.code}</Badge>
          <Badge variant={variant}>{displayStatus(p.status)}</Badge>
        </div>
        <div className="text-xs text-[#aaaaaa]">
          {p.status === "active" ? `Closes ${closes} · ${dl}d left` : `Closed ${closes}`}
        </div>
      </div>
      <h3 className="text-lg font-semibold text-white">{p.title}</h3>
      <p className="text-sm text-[#aaaaaa] mt-2">{p.description}</p>
      <div className="mt-4 space-y-2">
        <Bar label="YES" dog={yesDog} pct={yesPct} color="#F7931A" />
        <Bar label="NO"  dog={noDog}  pct={noPct}  color="#555" />
      </div>
      <div className="flex items-center justify-between mt-4 text-xs">
        <div className="text-[#aaaaaa]">{totalVotes.toLocaleString()} wallets voted</div>
        <div className="flex items-center gap-1 text-[#4CAF50]">
          <CheckCircle2 size={12} /> Quorum: {quorum}% reached
        </div>
      </div>
      {p.status === "active" && (
        <div className="flex gap-2 mt-4">
          <button
            disabled={!!voted}
            onClick={() => onVote(p.id, "yes")}
            className={`flex-1 text-sm py-2 rounded-lg border ${voted === "yes" ? "bg-[#F7931A] text-[#0d0d0d] border-[#F7931A]" : "border-[#F7931A] text-[#F7931A] hover:bg-[#F7931A]/10"} disabled:opacity-50`}
          >
            {voted === "yes" ? "Voted YES ✓" : `Vote YES · ${formatDog(userBalance)} $DOG`}
          </button>
          <button
            disabled={!!voted}
            onClick={() => onVote(p.id, "no")}
            className={`flex-1 text-sm py-2 rounded-lg border ${voted === "no" ? "bg-[#333] text-white border-[#555]" : "border-[#333] text-[#aaaaaa] hover:bg-[#222]"} disabled:opacity-50`}
          >
            {voted === "no" ? "Voted NO ✓" : `Vote NO · ${formatDog(userBalance)} $DOG`}
          </button>
        </div>
      )}
    </Panel>
  );
}

function Bar({ label, dog, pct, color }: { label: string; dog: number; pct: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-[#aaaaaa]">{label}</span>
        <span className="text-white font-medium">{formatDog(dog)} $DOG · {pct.toFixed(1)}%</span>
      </div>
      <div className="h-2 bg-[#222] rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
