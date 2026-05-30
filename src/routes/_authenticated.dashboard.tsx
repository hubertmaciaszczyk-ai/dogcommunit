import { createFileRoute, Link } from "@tanstack/react-router";
import { Panel, Badge, Avatar } from "@/components/ui-bits/Card";
import { useAppStore, formatUsd, formatDog } from "@/store/useAppStore";
import { priceHistory, mockNews, mockPosts, mockEvents } from "@/data/mockData";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — DOG Community" }] }),
  component: Dashboard,
});

function Stat({ label, value, change, positive }: { label: string; value: string; change: string; positive: boolean }) {
  return (
    <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5">
      <div className="text-xs text-[#aaaaaa] uppercase tracking-wider">{label}</div>
      <div className="text-2xl font-bold text-white mt-2">{value}</div>
      <div className={`text-xs mt-1 flex items-center gap-1 ${positive ? "text-[#4CAF50]" : "text-[#E24B4A]"}`}>
        {positive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
        {change}
      </div>
    </div>
  );
}

function Dashboard() {
  const { dogPrice, marketCap, holders, volume24h } = useAppStore();
  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-sm text-[#aaaaaa]">Welcome back — here's what's happening with $DOG.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Stat label="$DOG Price" value={"$" + dogPrice.toFixed(5)} change="+4.2% today" positive />
        <Stat label="Market Cap" value={formatUsd(marketCap)} change="+2.8% 7d" positive />
        <Stat label="Holders" value={formatDog(holders)} change="+312 this week" positive />
        <Stat label="24h Volume" value={formatUsd(volume24h)} change="-11% yesterday" positive={false} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <Panel title="$DOG · 30D Price">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={priceHistory}>
                  <CartesianGrid stroke="#222" vertical={false} />
                  <XAxis dataKey="date" stroke="#555" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#555" tick={{ fontSize: 11 }} domain={["auto", "auto"]} tickFormatter={(v) => "$" + Number(v).toFixed(4)} />
                  <Tooltip contentStyle={{ background: "#111", border: "1px solid #2a2a2a", borderRadius: 8, fontSize: 12 }} labelStyle={{ color: "#aaa" }} formatter={(v: number) => ["$" + v.toFixed(6), "Price"]} />
                  <Line type="monotone" dataKey="price" stroke="#F7931A" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
        <Panel title="Latest News">
          <ul className="space-y-4">
            {mockNews.map((n, i) => (
              <li key={i} className="space-y-1.5">
                <Badge variant="orange">{n.tag}</Badge>
                <div className="text-sm text-white font-medium leading-snug">{n.title}</div>
                <div className="text-xs text-[#555]">{n.time}</div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title="Recent Forum Posts" action={<Link to="/feed" className="text-xs text-[#F7931A] hover:underline">View all →</Link>}>
          <ul className="space-y-4">
            {mockPosts.slice(0, 3).map((p) => (
              <li key={p.id} className="flex gap-3">
                <Avatar name={p.author} />
                <div className="min-w-0">
                  <div className="text-xs text-[#aaaaaa]">{p.author} · {p.time}</div>
                  <div className="text-sm text-white truncate">{p.title}</div>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Upcoming Events" action={<Link to="/initiatives" className="text-xs text-[#F7931A] hover:underline">View all →</Link>}>
          <ul className="space-y-4">
            {mockEvents.slice(0, 2).map((e) => (
              <li key={e.id} className="flex gap-3 items-center">
                <div className="w-14 h-14 bg-[#F7931A]/10 border border-[#F7931A]/30 rounded-lg flex flex-col items-center justify-center shrink-0">
                  <div className="text-[#F7931A] text-lg font-bold leading-none">{e.day}</div>
                  <div className="text-[10px] text-[#F7931A] uppercase">{e.month}</div>
                </div>
                <div className="flex-1 min-w-0">
                  <Badge variant="orange">{e.type}</Badge>
                  <div className="text-sm text-white mt-1 truncate">{e.title}</div>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}