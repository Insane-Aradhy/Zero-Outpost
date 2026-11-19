export function fmt(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function pct(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

export function solLabel(sol: number): string {
  return `SOL ${String(Math.max(0, Math.floor(sol))).padStart(3, "0")}`;
}

export function clockLabel(hour: number): string {
  const total = ((hour % 24) + 24) % 24;
  const h = Math.floor(total);
  const m = Math.floor((total - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function durationLabel(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  return `${hours.toFixed(hours < 10 ? 1 : 0)} h`;
}

export function downloadText(filename: string, content: string, type = "application/json") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function moduleStatusTone(status: {
  enabled: boolean;
  health: number;
  buildProgress: number;
}): "ok" | "warn" | "bad" | "muted" {
  if (status.buildProgress < 1) return "muted";
  if (!status.enabled || status.health <= 0) return "bad";
  if (status.health < 45) return "warn";
  return "ok";
}
