export function Logo({ withText = true, subtitle }: { withText?: boolean; subtitle?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-full bg-[#F7931A] flex items-center justify-center text-[#0d0d0d] font-bold text-lg">
        D
      </div>
      {withText && (
        <div className="leading-tight">
          <div className="font-semibold text-white">DOG <span className="text-[#aaaaaa] font-normal">· on Bitcoin</span></div>
          {subtitle && <div className="text-[11px] text-[#555555] uppercase tracking-wider">{subtitle}</div>}
        </div>
      )}
    </div>
  );
}