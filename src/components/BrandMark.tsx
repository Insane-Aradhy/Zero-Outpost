export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <span
      className="relative inline-flex items-center justify-center rounded-[9px] border border-white/10 bg-[#101a24]"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg viewBox="0 0 32 32" width={size * 0.72} height={size * 0.72} fill="none">
        <circle cx="16" cy="16" r="8.4" stroke="#6fd9e4" strokeWidth="1.4" opacity="0.9" />
        <circle cx="16" cy="16" r="3.1" fill="#6fd9e4" />
        <ellipse
          cx="16"
          cy="16"
          rx="13"
          ry="5.2"
          transform="rotate(-28 16 16)"
          stroke="#6fd9e4"
          strokeWidth="1.1"
          opacity="0.5"
        />
        <circle cx="26.4" cy="10.4" r="1.5" fill="#e7b45b" />
      </svg>
    </span>
  );
}

export function BrandLockup({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark size={compact ? 26 : 30} />
      <span className="leading-none">
        <span className="block text-[13px] font-semibold tracking-[0.14em] text-foreground">
          OUTPOST <span className="text-[#6fd9e4]">ZERO</span>
        </span>
        {!compact && (
          <span className="mt-1 block text-[8.5px] uppercase tracking-[0.28em] text-muted-foreground">
            Beyond Earth. Beyond Survival.
          </span>
        )}
      </span>
    </span>
  );
}
