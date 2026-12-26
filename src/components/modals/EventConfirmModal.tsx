import { useEffect } from "react";
import { Building2, Check, Gavel, Landmark, ShieldAlert, ShoppingBag, Coins } from "lucide-react";

export interface ConfirmEvent {
  title: string;
  subtitle?: string;
  description: string;
  badge?: string;
  tone: "success" | "danger" | "money" | "auction" | "info";
  actionLabel?: string;
  actionType?: "open_manage";
}

interface EventConfirmModalProps {
  event: ConfirmEvent;
  onConfirm: () => void;
  onAction?: () => void;
}

export function EventConfirmModal({
  event,
  onConfirm,
  onAction,
}: EventConfirmModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onConfirm();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onConfirm]);

  const styleMap: Record<
    ConfirmEvent["tone"],
    { border: string; iconBg: string; btn: string; badge: string }
  > = {
    success: {
      border: "border-emerald-400/40",
      iconBg: "bg-emerald-500/20 text-emerald-300",
      btn: "bg-emerald-500 hover:bg-emerald-400 text-emerald-950",
      badge: "bg-emerald-500/20 text-emerald-200",
    },
    danger: {
      border: "border-rose-400/40",
      iconBg: "bg-rose-500/20 text-rose-300",
      btn: "bg-rose-500 hover:bg-rose-400 text-white",
      badge: "bg-rose-500/20 text-rose-200",
    },
    money: {
      border: "border-amber-400/40",
      iconBg: "bg-amber-500/20 text-amber-300",
      btn: "bg-amber-500 hover:bg-amber-400 text-amber-950",
      badge: "bg-amber-500/20 text-amber-200",
    },
    auction: {
      border: "border-amber-400/50",
      iconBg: "bg-amber-500/25 text-amber-300",
      btn: "bg-amber-500 hover:bg-amber-400 text-amber-950",
      badge: "bg-amber-500/20 text-amber-200",
    },
    info: {
      border: "border-sky-400/40",
      iconBg: "bg-sky-500/20 text-sky-300",
      btn: "bg-sky-500 hover:bg-sky-400 text-sky-950",
      badge: "bg-sky-500/20 text-sky-200",
    },
  };

  const styles = styleMap[event.tone];

  const renderIcon = () => {
    switch (event.tone) {
      case "auction":
        return <Gavel className="w-6 h-6" />;
      case "danger":
        return <ShieldAlert className="w-6 h-6" />;
      case "money":
        return <Coins className="w-6 h-6" />;
      case "success":
        return <ShoppingBag className="w-6 h-6" />;
      default:
        return <Landmark className="w-6 h-6" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className={`animate-modal-pop w-full max-w-sm rounded-3xl bg-[#15201b] border-2 ${styles.border} text-white p-6 text-center shadow-2xl`}
      >
        <div
          className={`w-12 h-12 mx-auto rounded-2xl flex items-center justify-center mb-3 ${styles.iconBg}`}
        >
          {renderIcon()}
        </div>

        {event.badge && (
          <span
            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider mb-1.5 ${styles.badge}`}
          >
            {event.badge}
          </span>
        )}

        <h3
          className="text-xl font-extrabold leading-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {event.title}
        </h3>

        {event.subtitle && (
          <p className="mt-1 text-sm font-bold text-amber-300">
            {event.subtitle}
          </p>
        )}

        <p className="mt-2.5 text-sm text-white/75 leading-relaxed">
          {event.description}
        </p>

        <div className="mt-5 flex flex-col gap-2">
          {event.actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-extrabold text-sm transition cursor-pointer shadow-md"
            >
              <Building2 className="w-4 h-4" />
              {event.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-extrabold text-sm transition cursor-pointer ${
              event.actionLabel && onAction
                ? "bg-white/10 hover:bg-white/15 text-white/85"
                : styles.btn
            }`}
          >
            <Check className="w-4 h-4" />
            {event.actionLabel && onAction ? "Nanti Saja" : "OK, Lanjutkan"}
          </button>
        </div>
      </div>
    </div>
  );
}
