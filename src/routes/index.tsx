import { createFileRoute, Link } from "@tanstack/react-router";
import { TickerBar } from "@/components/layout/TickerBar";
import { Logo } from "@/components/layout/Logo";
import { ArrowRight, Twitter, Send, ExternalLink } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DOG Community — The largest Runes token community on Bitcoin" },
      { name: "description", content: "Exclusive access for $DOG holders. Connect your Bitcoin wallet to enter the community." },
      { property: "og:title", content: "DOG Community — Runes on Bitcoin" },
      { property: "og:description", content: "Exclusive access for $DOG holders. Connect your Bitcoin wallet to enter." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-[#0d0d0d] flex flex-col">
      <TickerBar />
      <header className="px-8 py-6 flex items-center justify-between">
        <Logo />
        <Link to="/connect" className="text-sm text-[#aaaaaa] hover:text-white">Sign in</Link>
      </header>
      <main className="flex-1 flex items-center justify-center px-6">
        <div className="max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 text-xs text-[#aaaaaa] border border-[#2a2a2a] bg-[#111111] rounded-full px-3 py-1.5 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4CAF50]" />
            Powered by Runes Protocol on Bitcoin
          </div>
          <h1 className="text-5xl md:text-6xl font-bold text-white leading-tight mb-6">
            The largest <span className="text-[#F7931A]">Runes token</span> community on Bitcoin
          </h1>
          <p className="text-lg text-[#aaaaaa] mb-10 max-w-2xl mx-auto">
            Exclusive access for $DOG holders. Connect your Bitcoin wallet to enter the forum, vote on proposals, and join holder-only events.
          </p>
          <Link
            to="/connect"
            className="inline-flex items-center gap-2 bg-[#F7931A] hover:bg-[#C47209] text-[#0d0d0d] font-semibold px-6 py-3 rounded-lg transition-colors"
          >
            Connect wallet to enter <ArrowRight size={18} />
          </Link>
          <div className="flex flex-wrap justify-center gap-3 mt-10">
            {[
              { l: "31,842", s: "Holders" },
              { l: "100B", s: "Supply" },
              { l: "Runes · BTC", s: "Protocol" },
            ].map((s) => (
              <div key={s.s} className="bg-[#111111] border border-[#2a2a2a] rounded-lg px-5 py-3">
                <div className="text-white font-semibold">{s.l}</div>
                <div className="text-xs text-[#555555] uppercase tracking-wider">{s.s}</div>
              </div>
            ))}
          </div>
        </div>
      </main>
      <footer className="border-t border-[#2a2a2a] px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#555555]">
        <div>© 2025 DOG Community · Powered by Runes on Bitcoin</div>
        <div className="flex items-center gap-4">
          <a href="https://twitter.com" target="_blank" rel="noreferrer" className="hover:text-[#F7931A] flex items-center gap-1"><Twitter size={14}/> Twitter</a>
          <a href="https://t.me" target="_blank" rel="noreferrer" className="hover:text-[#F7931A] flex items-center gap-1"><Send size={14}/> Telegram</a>
          <a href="https://dogdata.xyz" target="_blank" rel="noreferrer" className="hover:text-[#F7931A] flex items-center gap-1"><ExternalLink size={14}/> dogdata.xyz</a>
        </div>
      </footer>
    </div>
  );
}
