import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Panel, Avatar } from "@/components/ui-bits/Card";
import { TierBadge } from "@/components/ui/TierBadge";
import { useAppStore, truncateAddr } from "@/store/useAppStore";
import { getTier } from "@/lib/tiers";
import { Heart, Image as ImageIcon, Hash, BarChart3, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  getPosts,
  createPost as createPostFn,
  toggleLike as toggleLikeApi,
  getLikedPosts,
} from "@/lib/api/posts";
import { useRealtimeFeed } from "@/hooks/useRealtime";

export const Route = createFileRoute("/_authenticated/feed")({
  head: () => ({ meta: [{ title: "Feed — DOG Community" }] }),
  component: FeedPage,
});

type FeedPost = {
  id: string;
  author: string;
  address: string;
  balance: number;
  content: string;
  likes: number;
  time: string;
  tags?: string[];
  authorCommunityPoints?: number;
};

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function normPost(raw: Record<string, unknown>): FeedPost {
  const profile = (raw.profiles as Record<string, unknown> | null) ?? {};
  return {
    id: raw.id as string,
    author: (profile.username as string) ?? truncateAddr(raw.author_address as string),
    address: truncateAddr(raw.author_address as string),
    balance: (profile.dog_balance as number) ?? 0,
    content: raw.content as string,
    likes: (raw.like_count as number) ?? 0,
    time: raw.created_at ? formatRelativeTime(raw.created_at as string) : "just now",
    tags: (raw.tags as string[]) ?? [],
    authorCommunityPoints: (profile.community_points as number) ?? 0,
  };
}

function renderContent(text: string, onTag: (t: string) => void) {
  const parts = text.split(/(#[A-Za-z0-9_]+)/g);
  return parts.map((p, i) => {
    if (p.startsWith("#")) {
      const tag = p.slice(1);
      return (
        <button
          key={i}
          onClick={(e) => { e.stopPropagation(); onTag(tag); }}
          className="text-[#F7931A] hover:underline"
        >{p}</button>
      );
    }
    return <span key={i}>{p}</span>;
  });
}

function PostCard({ post, onLike, onTag, liked }: {
  post: FeedPost;
  liked: boolean;
  onLike: (id: string) => void;
  onTag: (t: string) => void;
}) {
  const tier = getTier(post.balance);
  const border =
    tier === "elite" ? "border-l-2 border-yellow-400" :
    tier === "holder" ? "border-l-2 border-orange-500" : "";
  return (
    <div className={`bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5 ${border}`}>
      <div className="flex gap-3">
        <Avatar name={post.author} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span className="text-white font-medium">{post.author}</span>
            <TierBadge balance={post.balance} size="sm" />
            <span className="text-[#555] font-mono">{post.address}</span>
            <span className="text-[#555] ml-auto">{post.time}</span>
          </div>
          <p className="text-sm text-white leading-relaxed mt-2 whitespace-pre-wrap break-words">
            {renderContent(post.content, onTag)}
          </p>
          <div className="flex items-center gap-6 text-xs text-[#aaa] mt-4">
            <button
              onClick={() => onLike(post.id)}
              className={`flex items-center gap-1.5 ${liked ? "text-[#E24B4A]" : "hover:text-[#E24B4A]"}`}
            >
              <Heart size={14} fill={liked ? "#E24B4A" : "none"} /> {post.likes}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeedPage() {
  const { wallet, communityPoints } = useAppStore();
  const [draft, setDraft] = useState("");
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>({});
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [rawPosts, likedIds] = await Promise.all([
          (getPosts() as unknown) as Promise<Record<string, unknown>[]>,
          wallet.token
            ? (getLikedPosts({ data: { token: wallet.token } }) as unknown as Promise<string[]>)
            : Promise.resolve([] as string[]),
        ]);
        setPosts((rawPosts as Record<string, unknown>[]).map(normPost));
        const likedMap: Record<string, boolean> = {};
        for (const id of likedIds) likedMap[id] = true;
        setLikedPosts(likedMap);
      } catch (err) {
        toast.error("Failed to load feed", { description: err instanceof Error ? err.message : JSON.stringify(err) });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [wallet.token]);

  useRealtimeFeed((raw) => {
    setPosts((prev) => [normPost(raw), ...prev]);
  });

  const sorted = useMemo(() => {
    const base = !tagFilter ? posts : posts.filter((p) =>
      (p.tags ?? []).some((t) => t.toLowerCase() === tagFilter.toLowerCase()) ||
      p.content.toLowerCase().includes(`#${tagFilter.toLowerCase()}`)
    );
    return [...base].sort((a, b) => {
      const aScore = a.likes + (a.authorCommunityPoints ?? 0) * 0.5;
      const bScore = b.likes + (b.authorCommunityPoints ?? 0) * 0.5;
      return bScore - aScore;
    });
  }, [posts, tagFilter]);

  const handleLike = async (id: string) => {
    if (!wallet.token) { toast.error("Not authenticated"); return; }
    const wasLiked = !!likedPosts[id];
    setLikedPosts((prev) => ({ ...prev, [id]: !wasLiked }));
    setPosts((prev) => prev.map((p) =>
      p.id === id ? { ...p, likes: p.likes + (wasLiked ? -1 : 1) } : p
    ));
    try {
      await toggleLikeApi({ data: { token: wallet.token, postId: id } });
    } catch (err) {
      setLikedPosts((prev) => ({ ...prev, [id]: wasLiked }));
      setPosts((prev) => prev.map((p) =>
        p.id === id ? { ...p, likes: p.likes + (wasLiked ? 1 : -1) } : p
      ));
      toast.error("Failed to toggle like", { description: err instanceof Error ? err.message : JSON.stringify(err) });
    }
  };

  const submit = async () => {
    const content = draft.trim();
    if (!content) return;
    if (!wallet.token) { toast.error("Not authenticated"); return; }
    const tags = Array.from(content.matchAll(/#([A-Za-z0-9_]+)/g)).map((m) => m[1]);
    const optimisticId = `optimistic-${Date.now()}`;
    const optimisticPost: FeedPost = {
      id: optimisticId,
      author: "you",
      address: truncateAddr(wallet.address),
      balance: wallet.balance,
      content,
      likes: 0,
      time: "just now",
      tags,
      authorCommunityPoints: communityPoints,
    };
    setSubmitting(true);
    setPosts((prev) => [optimisticPost, ...prev]);
    setDraft("");
    try {
      const created = await createPostFn({
        data: { token: wallet.token, content, tags },
      }) as unknown as Record<string, unknown>;
      setPosts((prev) => prev.map((p) => p.id === optimisticId ? normPost(created) : p));
      toast.success("Post published");
    } catch (err) {
      setPosts((prev) => prev.filter((p) => p.id !== optimisticId));
      setDraft(content);
      toast.error("Failed to publish post", { description: err instanceof Error ? err.message : JSON.stringify(err) });
    } finally {
      setSubmitting(false);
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
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-6 max-w-6xl mx-auto">
      <div className="space-y-4 max-w-[640px] w-full mx-auto">
        {/* Compose */}
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <div className="flex gap-3">
            <Avatar name={truncateAddr(wallet.address) || "Y"} />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <TierBadge balance={wallet.balance} size="sm" />
              </div>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value.slice(0, 280))}
                rows={3}
                placeholder="What's happening in the DOG community?"
                className="w-full bg-transparent text-white text-sm placeholder:text-[#555] outline-none resize-none"
              />
              <div className="flex items-center mt-2 pt-2 border-t border-[#2a2a2a]">
                <div className="flex items-center gap-3 text-[#555]">
                  <button title="Coming soon" disabled className="opacity-40 cursor-not-allowed"><ImageIcon size={16} /></button>
                  <button title="Tag" className="hover:text-[#F7931A]"><Hash size={16} /></button>
                  <button title="Coming soon" disabled className="opacity-40 cursor-not-allowed"><BarChart3 size={16} /></button>
                </div>
                <div className="ml-auto flex items-center gap-3">
                  <span className={`text-xs ${draft.length > 260 ? "text-[#E24B4A]" : "text-[#555]"}`}>{draft.length}/280</span>
                  <button
                    onClick={submit}
                    disabled={!draft.trim() || submitting}
                    className="text-sm px-4 py-1.5 rounded-lg bg-[#F7931A] hover:bg-[#C47209] text-[#0d0d0d] font-semibold disabled:opacity-40 inline-flex items-center gap-1.5"
                  >
                    {submitting && <Loader2 size={12} className="animate-spin" />}
                    Post
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {tagFilter && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#aaa]">Filtering by</span>
            <span className="text-[#F7931A]">#{tagFilter}</span>
            <button onClick={() => setTagFilter(null)} className="text-[#555] hover:text-white">clear</button>
          </div>
        )}

        {sorted.map((p) => (
          <PostCard
            key={p.id}
            post={p}
            liked={!!likedPosts[p.id]}
            onLike={handleLike}
            onTag={setTagFilter}
          />
        ))}

        {sorted.length === 0 && (
          <div className="text-center text-[#555] py-12 text-sm">No posts yet. Be the first!</div>
        )}
      </div>

      <aside className="space-y-4">
        <Panel title="Top voices this week">
          <ul className="space-y-3">
            {posts.slice(0, 3).map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <Avatar name={p.author} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-white truncate">{p.author}</div>
                  <TierBadge balance={p.balance} size="sm" />
                </div>
                <button
                  onClick={() => toast.success(`Following ${p.author}`)}
                  className="text-[10px] px-2 py-1 rounded-md border border-[#F7931A] text-[#F7931A] hover:bg-[#F7931A]/10"
                >
                  Follow
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </aside>
    </div>
  );
}
