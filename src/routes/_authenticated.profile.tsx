import { createFileRoute, Link } from "@tanstack/react-router";
import { Panel } from "@/components/ui-bits/Card";
import { TierBadge } from "@/components/ui/TierBadge";
import { useAppStore, formatDog, formatUsd } from "@/store/useAppStore";
import { getTier, TIERS, nextTier, type Tier } from "@/lib/tiers";
import { Copy, Crown, X, Pencil, Check, Zap, Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useEffect, useRef, useState } from "react";
import { getProfile, updateProfile as updateProfileFn, getProfileStats } from "@/lib/api/profile";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — DOG Community" }] }),
  component: ProfilePage,
});

type ProfileStats = {
  postCount: number;
  voteCount: number;
  initiativeCount: number;
  proofCount: number;
  pointsEarned: number;
};

const TIER_PERKS: Record<Tier, string[]> = {
  community: ["Feed access", "Governance voting", "Join Initiatives", "Community profile"],
  holder: ["All Community perks", "Create Initiatives", "Create Proposals", "Weighted voting"],
  elite: ["All Holder perks", "Business Club access", "Post Opportunities", "Elite member profile", "Top feed visibility"],
};

function ProfilePage() {
  const {
    wallet, dogPrice,
    profileBio, profileSkills, setProfileBio, setProfileSkills,
    username, setUsername, avatar, setAvatar, communityPoints,
  } = useAppStore();

  const tier = getTier(wallet.balance);
  const next = nextTier(tier);
  const usd = wallet.balance * dogPrice;
  const supplyPct = (wallet.balance / 100_000_000_000) * 100;
  const fileRef = useRef<HTMLInputElement>(null);

  const [bio, setBio] = useState(profileBio);
  const [skillInput, setSkillInput] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(username);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState<ProfileStats | null>(null);

  const progressPct = next ? Math.min(100, (wallet.balance / TIERS[next].minBalance) * 100) : 100;

  useEffect(() => {
    if (!wallet.address) return;
    async function load() {
      try {
        const [profile, profileStats] = await Promise.all([
          (getProfile({ data: { address: wallet.address } }) as unknown) as Promise<Record<string, unknown>>,
          wallet.token
            ? (getProfileStats({ data: { token: wallet.token } }) as unknown as Promise<ProfileStats>)
            : Promise.resolve(null as ProfileStats | null),
        ]);
        if (profile.username) { setUsername(profile.username as string); setNameDraft(profile.username as string); }
        if (profile.bio)      { setBio(profile.bio as string); setProfileBio(profile.bio as string); }
        if (profile.skills)   setProfileSkills(profile.skills as string[]);
        if (profile.avatar_url) setAvatar(profile.avatar_url as string);
        if (profileStats) setStats(profileStats);
      } catch {
        // silently fall back to local Zustand state
      }
    }
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet.address, wallet.token]);

  const copy = () => { navigator.clipboard.writeText(wallet.address); toast.success("Address copied"); };

  const handleUsernameSave = async () => {
    if (!wallet.token) { setUsername(nameDraft); setEditingName(false); return; }
    try {
      await updateProfileFn({ data: { token: wallet.token, username: nameDraft } });
      setUsername(nameDraft);
      setEditingName(false);
      toast.success("Username updated");
    } catch (err) {
      toast.error("Failed to update username", { description: String(err) });
    }
  };

  const handleSave = async () => {
    if (!wallet.token) {
      setProfileBio(bio);
      toast.success("Profile saved (local)");
      return;
    }
    setSaving(true);
    try {
      await updateProfileFn({ data: { token: wallet.token, bio, skills: profileSkills } });
      setProfileBio(bio);
      toast.success("Profile saved");
    } catch (err) {
      toast.error("Failed to save profile", { description: String(err) });
    } finally {
      setSaving(false);
    }
  };

  const onAvatarFile = async (f: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      setAvatar(base64);
      if (!wallet.token) return;
      try {
        const result = await updateProfileFn({
          data: { token: wallet.token, avatarBase64: base64 },
        }) as unknown as Record<string, unknown>;
        if (result.avatar_url) setAvatar(result.avatar_url as string);
      } catch (err) {
        toast.error("Failed to upload avatar", { description: String(err) });
      }
    };
    reader.readAsDataURL(f);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <h1 className="text-2xl font-bold text-white">My Profile</h1>

      {/* Identity card */}
      <Panel>
        <div className="flex items-center gap-5 flex-wrap">
          <div className="relative">
            <button
              onClick={() => fileRef.current?.click()}
              className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#2a2a2a] bg-[#F7931A] flex items-center justify-center text-2xl font-bold text-[#0d0d0d] hover:border-[#F7931A] transition"
            >
              {avatar
                ? <img src={avatar} alt="avatar" className="w-full h-full object-cover" />
                : (username[0] ?? "?").toUpperCase()}
            </button>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#1a1a1a] border border-[#2a2a2a] flex items-center justify-center">
              <Camera size={12} className="text-[#aaa]" />
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => e.target.files?.[0] && onAvatarFile(e.target.files[0])} />
          </div>
          <div className="flex-1 min-w-[200px]">
            <div className="flex items-center gap-2">
              {editingName ? (
                <>
                  <input
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value.slice(0, 24))}
                    className="bg-[#0d0d0d] border border-[#2a2a2a] rounded-md px-2 py-1 text-base text-white outline-none focus:border-[#F7931A]"
                  />
                  <button onClick={handleUsernameSave} className="text-[#4CAF50]"><Check size={16} /></button>
                </>
              ) : (
                <>
                  <div className="text-lg font-semibold text-white">{username}</div>
                  <button onClick={() => { setNameDraft(username); setEditingName(true); }} className="text-[#aaa] hover:text-[#F7931A]">
                    <Pencil size={12} />
                  </button>
                </>
              )}
            </div>
            <button onClick={copy} className="text-xs font-mono text-[#aaa] hover:text-[#F7931A] mt-1 inline-flex items-center gap-1">
              {wallet.address.slice(0, 12)}...{wallet.address.slice(-6)} <Copy size={10} />
            </button>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <TierBadge tier={tier} size="sm" />
              <span className="text-xs text-[#aaa] inline-flex items-center gap-1">
                Community Points: <span className="text-[#F7931A] font-semibold">{communityPoints}</span> <Zap size={12} className="text-[#F7931A]" />
              </span>
            </div>
          </div>
        </div>
      </Panel>

      {/* Tier overview */}
      <Panel title="Your membership level">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(["community", "holder", "elite"] as Tier[]).map((t) => {
            const cfg = TIERS[t];
            const isCurrent = t === tier;
            return (
              <div
                key={t}
                className={`rounded-xl border p-4 transition ${isCurrent ? `${cfg.color} ${cfg.borderColor}` : "bg-[#0d0d0d] border-[#2a2a2a] opacity-50"}`}
              >
                <div className={`text-sm font-bold ${isCurrent ? cfg.textColor : "text-[#888]"} flex items-center gap-2`}>
                  {t === "elite" && <Crown size={14} className="text-yellow-400" />}
                  {cfg.emoji} {cfg.label}
                </div>
                <div className="text-[11px] text-[#888] mt-0.5">
                  {t === "community" ? "0+" : formatDog(cfg.minBalance)} $DOG
                </div>
                <ul className="mt-3 space-y-1">
                  {TIER_PERKS[t].map((p) => (
                    <li key={p} className="text-[11px] text-[#aaa] flex gap-1.5">
                      <Check size={11} className="text-[#4CAF50] mt-0.5 shrink-0" />{p}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <div className="mt-5">
          <div className="h-2 bg-[#222] rounded-full overflow-hidden">
            <div className={`h-full ${tier === "elite" ? "bg-yellow-400" : "bg-[#F7931A]"}`} style={{ width: `${progressPct}%` }} />
          </div>
          <div className="text-xs text-[#aaa] mt-1">
            {next
              ? `${formatDog(wallet.balance)} / ${formatDog(TIERS[next].minBalance)} $DOG → ${TIERS[next].label}`
              : "👑 Maximum tier reached"}
          </div>
        </div>
      </Panel>

      {/* Elite unlock banner */}
      {tier === "elite" && (
        <div className="rounded-2xl border border-yellow-400/40 bg-yellow-950/30 p-5">
          <div className="flex items-start gap-3">
            <Crown className="text-yellow-400 shrink-0 mt-0.5" size={22} />
            <div className="flex-1">
              <div className="text-yellow-300 font-bold">You've unlocked DOG Business Club!</div>
              <p className="text-sm text-[#cccccc] mt-1">
                Complete your business profile to appear in the Members directory and post Business Opportunities.
              </p>
              <Link to="/business" className="inline-flex items-center gap-1 text-sm text-yellow-300 hover:text-yellow-200 mt-3 font-semibold">
                Complete my profile →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* My Wallet */}
      <Panel title="My Wallet">
        <div className="flex items-center gap-2 mb-4">
          <code className="text-xs text-[#aaaaaa] truncate flex-1 font-mono">{wallet.address}</code>
          <button onClick={copy} className="text-[#aaa] hover:text-[#F7931A]"><Copy size={14} /></button>
        </div>
        <div className="text-3xl font-bold text-[#F7931A]">{formatDog(wallet.balance)}</div>
        <div className="text-sm text-[#aaaaaa]">$DOG · {formatUsd(usd)}</div>
        <div className="mt-4 flex items-center gap-2">
          <TierBadge tier={tier} size="sm" />
          <span className="text-xs text-[#aaaaaa]">{supplyPct.toFixed(3)}% of supply</span>
        </div>
      </Panel>

      {/* What I offer */}
      <Panel title="What I offer">
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value.slice(0, 160))}
          rows={2}
          placeholder="Tell the community what you can offer / your skills"
          className="w-full bg-[#0d0d0d] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-[#F7931A]"
        />
        <div className="text-[10px] text-[#555] text-right mt-1">{bio.length}/160</div>
        <div className="mt-3">
          <div className="text-xs text-[#aaa] mb-2">Skills (max 8)</div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {profileSkills.map((s) => (
              <span key={s} className="text-[11px] px-2 py-0.5 rounded-md bg-[#222] text-[#aaa] border border-[#333] flex items-center gap-1">
                {s}
                <button onClick={() => setProfileSkills(profileSkills.filter((x) => x !== s))} className="hover:text-white">
                  <X size={10} />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              placeholder="Add skill"
              className="flex-1 bg-[#0d0d0d] border border-[#2a2a2a] rounded-md px-2 py-1 text-xs text-white outline-none focus:border-[#F7931A]"
            />
            <button
              onClick={() => {
                const v = skillInput.trim();
                if (v && profileSkills.length < 8 && !profileSkills.includes(v)) {
                  setProfileSkills([...profileSkills, v]);
                  setSkillInput("");
                }
              }}
              className="text-xs px-3 py-1 rounded-md border border-[#F7931A] text-[#F7931A]"
            >
              Add
            </button>
          </div>
        </div>
        <div className="flex justify-end mt-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="text-sm px-4 py-2 rounded-lg bg-[#F7931A] hover:bg-[#C47209] text-[#0d0d0d] font-semibold disabled:opacity-60 inline-flex items-center gap-1.5"
          >
            {saving && <Loader2 size={12} className="animate-spin" />}
            Save
          </button>
        </div>
        <div className="text-[10px] text-yellow-300/70 mt-2">👑 Elite members: this profile is visible in Business Club Members tab</div>
      </Panel>

      {/* Activity stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Panel title="Posts authored">
          <div className="text-3xl font-bold text-white">
            {stats ? stats.postCount : <Loader2 size={24} className="animate-spin text-[#555]" />}
          </div>
          <div className="text-xs text-[#aaaaaa] mt-3">Posts published on the community feed.</div>
        </Panel>
        <Panel title="Proposals voted">
          <div className="text-3xl font-bold text-white">
            {stats ? stats.voteCount : <Loader2 size={24} className="animate-spin text-[#555]" />}
          </div>
          <div className="text-xs text-[#aaaaaa] mt-3">Your votes are weighted by $DOG balance.</div>
        </Panel>
        <Panel title="Initiatives joined">
          <div className="text-3xl font-bold text-white">
            {stats ? stats.initiativeCount : <Loader2 size={24} className="animate-spin text-[#555]" />}
          </div>
          <div className="text-xs text-[#aaaaaa] mt-3 inline-flex items-center gap-1">
            {stats ? (
              <>{stats.proofCount} completed · {stats.pointsEarned} pts earned <Zap size={11} className="text-[#F7931A]" /></>
            ) : "Loading..."}
          </div>
        </Panel>
      </div>
    </div>
  );
}
