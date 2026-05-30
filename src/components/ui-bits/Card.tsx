import { type ReactNode } from "react";

export function Panel({ children, className = "", title, action }: { children: ReactNode; className?: string; title?: string; action?: ReactNode }) {
  return (
    <div className={`bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2a2a]">
          {title && <h3 className="text-white font-semibold">{title}</h3>}
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

export function Badge({ children, variant = "default" }: { children: ReactNode; variant?: "default" | "orange" | "green" | "red" | "gray" }) {
  const styles = {
    default: "bg-[#222222] text-[#aaaaaa] border-[#333]",
    orange: "bg-[#F7931A]/15 text-[#F7931A] border-[#F7931A]/30",
    green: "bg-[#4CAF50]/15 text-[#4CAF50] border-[#4CAF50]/30",
    red: "bg-[#E24B4A]/15 text-[#E24B4A] border-[#E24B4A]/30",
    gray: "bg-[#222] text-[#aaaaaa] border-[#333]",
  } as const;
  return (
    <span className={`inline-flex items-center text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-md border ${styles[variant]}`}>
      {children}
    </span>
  );
}

export function Avatar({ name }: { name: string }) {
  const colors = ["#F7931A", "#4CAF50", "#7B61FF", "#E24B4A", "#22c1c3"];
  const c = colors[name.charCodeAt(0) % colors.length];
  return (
    <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-[#0d0d0d] shrink-0" style={{ backgroundColor: c }}>
      {name[0].toUpperCase()}
    </div>
  );
}