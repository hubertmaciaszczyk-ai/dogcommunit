import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Panel, Badge } from "@/components/ui-bits/Card";
import { TierBadge } from "@/components/ui/TierBadge";
import { useAppStore, formatDog, truncateAddr } from "@/store/useAppStore";
import { useAccess, ACCESS } from "@/lib/access";
import { Rocket, Plus, X, Camera, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  getInitiatives,
  getMyInitiativeState,
  registerForInitiative,
  submitProof as submitProofFn,
  createInitiative as createInitiativeFn,
} from "@/lib/api/initiatives";

export const Route = createFileRoute("/_authenticated/initiatives")({
  head: () => ({ meta: [{ title: "Initiatives — DOG Community" }] }),
  component: InitiativesPage,
});

type DbInitiativeType = "GROUP_BUY" | "SOCIAL_PUSH" | "HOLD_EVENT" | "AWARENESS";

type DbInitiative = {
  id: string;
  type: string;
  status: string;
  title: string;
  description: string;
  author_address: string;
  min_dog: number;
  target_date: string | null;
  target_participants: number;
  registered_count?: number;
  created_at: string;
  profiles?: {
    username: string | null;
    tier: string | null;
    dog_balance: number;
  } | null;
};

const TYPE_LABEL: Record<string, string> = {
  GROUP_BUY: "GROUP BUY",
  SOCIAL_PUSH: "SOCIAL PUSH",
  HOLD_EVENT: "HOLD EVENT",
  AWARENESS: "AWARENESS CAMPAIGN",
};

const TYPES: { value: DbInitiativeType; label: string }[] = [
  { value: "GROUP_BUY",  label: "GROUP BUY" },
  { value: "SOCIAL_PUSH", label: "SOCIAL PUSH" },
  { value: "HOLD_EVENT", label: "HOLD EVENT" },
  { value: "AWARENESS",  label: "AWARENESS CAMPAIGN" },
];

function displayStatus(s: string): "ACTIVE" | "UPCOMING" | "COMPLETED" {
  const map: Record<string, "ACTIVE" | "UPCOMING" | "COMPLETED"> = {
    active: "ACTIVE", upcoming: "UPCOMING", completed: "COMPLETED",
  };
  return map[s] ?? "UPCOMING";
}

function statusVariant(s: string): "green" | "orange" | "gray" {
  if (s === "active")    return "green";
  if (s === "upcoming")  return "orange";
  return "gray";
}

function formatTargetDate(d: string | null): string {
  if (!d) return "TBD";
  return new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function InitiativeCard({ init, registered, proofStatus, onRegister, onUploadProof }: {
  init: DbInitiative;
  registered: boolean;
  proofStatus: { status: string; points: number } | null;
  onRegister: (id: string) => void;
  onUploadProof: (id: string) => void;
}) {
  const pct = Math.min(100, ((init.registered_count ?? 0) / init.target_participants) * 100);
  const proposer = init.profiles?.username ?? truncateAddr(init.author_address);
  const proposerBalance = init.profiles?.dog_balance ?? 0;
  const typeLabel   = TYPE_LABEL[init.type] ?? init.type;
  const statusLabel = displayStatus(init.status);

  return (
    <Panel>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Badge variant="orange">
            <span className="inline-flex items-center gap-1"><Rocket size={10} /> {typeLabel}</span>
          </Badge>
          <Badge variant={statusVariant(init.status)}>{statusLabel}</Badge>
        </div>
        <div className="text-xs text-[#aaa]">{formatTargetDate(init.target_date)}</div>
      </div>
      <h3 className="text-lg font-semibold text-white">{init.title}</h3>
      <div className="flex items-center gap-2 mt-1 text-xs text-[#aaa]">
        Proposed by <span className="text-white">{proposer}</span>
        <TierBadge balance={proposerBalance} size="sm" />
      </div>
      <p className="text-sm text-[#cccccc] mt-3">"{init.description}"</p>
      {init.min_dog > 0 && (
        <div className="text-xs text-[#aaa] mt-3">
          Minimum: <span className="text-[#F7931A] font-medium">{formatDog(init.min_dog)} $DOG</span>
        </div>
      )}
      <div className="mt-4">
        <div className="h-2 bg-[#222] rounded-full overflow-hidden">
          <div className="h-full bg-[#F7931A]" style={{ width: `${pct}%` }} />
        </div>
        <div className="text-xs text-[#aaa] mt-1">
          {(init.registered_count ?? 0) + (registered ? 1 : 0)} / {init.target_participants} participants
        </div>
      </div>
      <div className="flex gap-2 mt-4">
        {init.status === "completed" ? (
          <button disabled className="text-sm px-4 py-2 rounded-lg border border-[#333] text-[#555]">Completed</button>
        ) : registered ? (
          <button disabled className="text-sm px-4 py-2 rounded-lg border border-[#4CAF50]/40 text-[#4CAF50] inline-flex items-center gap-1">
            <Check size={14} /> Registered
          </button>
        ) : (
          <button
            onClick={() => onRegister(init.id)}
            className="text-sm px-4 py-2 rounded-lg bg-[#F7931A] hover:bg-[#C47209] text-[#0d0d0d] font-semibold"
          >
            ✓ I'm in — Register
          </button>
        )}
        <button onClick={() => toast.success("Link copied")} className="text-sm px-4 py-2 rounded-lg border border-[#333] text-[#aaa] hover:text-white">Share</button>
      </div>
      {registered && (
        <div className="mt-3">
          {proofStatus ? (
            <div className="text-xs text-[#4CAF50] inline-flex items-center gap-1.5">
              <Check size={14} /> Proof submitted · +{proofStatus.points || 10} points pending review
            </div>
          ) : (
            <button
              onClick={() => onUploadProof(init.id)}
              className="text-xs inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#2a2a2a] text-[#aaa] hover:text-[#F7931A] hover:border-[#F7931A]/40"
            >
              <Camera size={12} /> Upload proof of completion
            </button>
          )}
        </div>
      )}
    </Panel>
  );
}

function InitiativesPage() {
  const { wallet } = useAppStore();
  const createAccess = useAccess(ACCESS.initiatives.create);

  const [items, setItems] = useState<DbInitiative[]>([]);
  const [registrations, setRegistrations] = useState<Record<string, boolean>>({});
  const [proofStatus, setProofStatus] = useState<Record<string, { status: string; points: number }>>({});
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [proofModalId, setProofModalId] = useState<string | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submittingProof, setSubmittingProof] = useState(false);

  const [form, setForm] = useState({
    type: "GROUP_BUY" as DbInitiativeType,
    title: "", description: "", date: "", time: "",
    minDog: 0, targetParticipants: 100,
  });

  useEffect(() => {
    async function load() {
      try {
        const [rawItems, myState] = await Promise.all([
          (getInitiatives() as unknown) as Promise<DbInitiative[]>,
          wallet.token
            ? (getMyInitiativeState({ data: { token: wallet.token } }) as unknown as Promise<{
                registrations: Record<string, boolean>;
                proofStatus: Record<string, { status: string; points: number }>;
              }>)
            : Promise.resolve({
                registrations: {} as Record<string, boolean>,
                proofStatus: {} as Record<string, { status: string; points: number }>,
              }),
        ]);
        setItems(rawItems as DbInitiative[]);
        setRegistrations(myState.registrations);
        setProofStatus(myState.proofStatus);
      } catch (err) {
        toast.error("Failed to load initiatives", { description: err instanceof Error ? err.message : JSON.stringify(err) });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [wallet.token]);

  const handleRegister = async (id: string) => {
    if (!wallet.token) { toast.error("Not authenticated"); return; }
    setRegistrations((prev) => ({ ...prev, [id]: true }));
    try {
      await registerForInitiative({ data: { token: wallet.token, initiativeId: id } });
      toast.success("Registered for initiative");
    } catch (err) {
      setRegistrations((prev) => { const copy = { ...prev }; delete copy[id]; return copy; });
      toast.error("Failed to register", { description: err instanceof Error ? err.message : JSON.stringify(err) });
    }
  };

  const handleSubmitProof = async () => {
    if (!proofModalId || !proofFile || !wallet.token) return;
    setSubmittingProof(true);
    try {
      const base64 = await fileToBase64(proofFile);
      await submitProofFn({
        data: {
          token: wallet.token,
          initiativeId: proofModalId,
          fileBase64: base64,
          mimeType: proofFile.type || "image/jpeg",
        },
      });
      setProofStatus((prev) => ({ ...prev, [proofModalId]: { status: "pending", points: 10 } }));
      toast.success("Proof submitted · +10 points pending review");
      setProofModalId(null);
      setProofFile(null);
    } catch (err) {
      toast.error("Failed to submit proof", { description: err instanceof Error ? err.message : JSON.stringify(err) });
    } finally {
      setSubmittingProof(false);
    }
  };

  const handleCreate = async () => {
    if (!form.title.trim() || !form.description.trim()) return toast.error("Title and description required");
    if (!wallet.token) { toast.error("Not authenticated"); return; }
    const targetDate = form.date
      ? form.time ? `${form.date}T${form.time}:00Z` : form.date
      : "";
    const optimisticId = `optimistic-${Date.now()}`;
    const optimistic: DbInitiative = {
      id: optimisticId, type: form.type, status: "upcoming",
      title: form.title, description: form.description.slice(0, 500),
      author_address: wallet.address,
      min_dog: Number(form.minDog) || 0,
      target_date: targetDate || null,
      target_participants: Number(form.targetParticipants) || 100,
      registered_count: 0,
      created_at: new Date().toISOString(),
      profiles: null,
    };
    setItems((prev) => [optimistic, ...prev]);
    setShowModal(false);
    setForm({ type: "GROUP_BUY", title: "", description: "", date: "", time: "", minDog: 0, targetParticipants: 100 });
    try {
      const created = await createInitiativeFn({
        data: {
          token: wallet.token,
          type: form.type,
          title: form.title,
          description: form.description.slice(0, 500),
          minDog: Number(form.minDog) || 0,
          targetDate,
          targetParticipants: Number(form.targetParticipants) || 100,
        },
      }) as unknown as DbInitiative;
      setItems((prev) => prev.map((i) => i.id === optimisticId ? created : i));
      toast.success("Initiative proposed");
    } catch (err) {
      setItems((prev) => prev.filter((i) => i.id !== optimisticId));
      toast.error("Failed to propose initiative", { description: err instanceof Error ? err.message : JSON.stringify(err) });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="animate-spin text-[#F7931A]" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white">Initiatives</h1>
          <p className="text-sm text-[#aaa]">Coordinated community actions to strengthen $DOG</p>
        </div>
        {createAccess.allowed && (
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg bg-[#F7931A] hover:bg-[#C47209] text-[#0d0d0d]"
          >
            <Plus size={16} /> Propose Initiative
          </button>
        )}
      </div>

      <div className="space-y-4">
        {items.map((i) => (
          <InitiativeCard
            key={i.id}
            init={i}
            registered={!!registrations[i.id]}
            proofStatus={proofStatus[i.id] ?? null}
            onRegister={handleRegister}
            onUploadProof={(id) => { setProofModalId(id); setProofFile(null); }}
          />
        ))}
        {items.length === 0 && (
          <div className="text-sm text-[#555] text-center py-8">No initiatives yet.</div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center px-4" onClick={() => setShowModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className="bg-[#111] border border-[#2a2a2a] rounded-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Propose Initiative</h3>
              <button onClick={() => setShowModal(false)} className="text-[#aaa]"><X size={18} /></button>
            </div>
            <div className="space-y-3">
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as DbInitiativeType })}
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white"
              >
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Title"
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-[#F7931A]"
              />
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value.slice(0, 500) })}
                placeholder="Description (max 500 chars)"
                rows={4}
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-[#F7931A]"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white"
                />
                <input
                  type="time"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  value={form.minDog}
                  onChange={(e) => setForm({ ...form, minDog: Number(e.target.value) })}
                  placeholder="Min $DOG"
                  className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white"
                />
                <input
                  type="number"
                  value={form.targetParticipants}
                  onChange={(e) => setForm({ ...form, targetParticipants: Number(e.target.value) })}
                  placeholder="Target participants"
                  className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setShowModal(false)} className="text-sm px-4 py-2 text-[#aaa]">Cancel</button>
              <button onClick={handleCreate} className="text-sm px-4 py-2 bg-[#F7931A] hover:bg-[#C47209] text-[#0d0d0d] font-semibold rounded-lg">Submit</button>
            </div>
          </div>
        </div>
      )}

      {proofModalId && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center px-4" onClick={() => setProofModalId(null)}>
          <div onClick={(e) => e.stopPropagation()} className="bg-[#111] border border-[#2a2a2a] rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-semibold text-white">Submit your proof</h3>
              <button onClick={() => setProofModalId(null)} className="text-[#aaa]"><X size={18} /></button>
            </div>
            <p className="text-sm text-[#aaa] mb-4">
              Upload a screenshot from the exchange or wallet showing you completed this initiative. Date must be visible.
            </p>
            <label className="block border border-dashed border-[#2a2a2a] rounded-lg p-6 text-center cursor-pointer hover:border-[#F7931A]/40">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
              />
              <Camera size={24} className="mx-auto text-[#555]" />
              <div className="text-xs text-[#aaa] mt-2">
                {proofFile ? proofFile.name : "Click to choose an image"}
              </div>
            </label>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setProofModalId(null)} className="text-sm px-4 py-2 text-[#aaa]">Cancel</button>
              <button
                disabled={!proofFile || submittingProof}
                onClick={handleSubmitProof}
                className="text-sm px-4 py-2 bg-[#F7931A] hover:bg-[#C47209] text-[#0d0d0d] font-semibold rounded-lg disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                {submittingProof && <Loader2 size={12} className="animate-spin" />}
                Submit proof
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
