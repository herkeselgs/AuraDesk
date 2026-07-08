import { cn } from "@/lib/utils/cn";

interface PanelProps {
  label?: string;
  status?: string;
  statusColor?: string;
  children: React.ReactNode;
  className?: string;
  corners?: boolean;
}

/** A labeled holographic panel — the standard container for HUD readouts. */
export function Panel({ label, status, statusColor, children, className, corners = true }: PanelProps) {
  return (
    <div className={cn("glass p-3.5", corners && "hud-corners", className)}>
      {(label || status) && (
        <div className="mb-2.5 flex items-center justify-between">
          {label && <span className="label-mono">{label}</span>}
          {status && (
            <span
              className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest"
              style={{ color: statusColor ?? "#7ce9ff" }}
            >
              <span
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{ background: statusColor ?? "#7ce9ff", boxShadow: `0 0 8px ${statusColor ?? "#7ce9ff"}` }}
              />
              {status}
            </span>
          )}
        </div>
      )}
      {children}
    </div>
  );
}
