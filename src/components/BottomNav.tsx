import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Compass, Bell, User, Plus } from "lucide-react";

const items = [
  { to: "/feed", label: "Home", Icon: Home },
  { to: "/explore", label: "Discover", Icon: Compass },
] as const;

const right = [
  { to: "/activity", label: "Inbox", Icon: Bell },
  { to: "/profile", label: "Profile", Icon: User },
] as const;

export function BottomNav({ onCamera }: { onCamera?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const cell = (to: string, label: string, Icon: typeof Home) => {
    const active = pathname === to;
    return (
      <Link
        key={to}
        to={to}
        aria-current={active ? "page" : undefined}
        className="flex min-h-12 flex-1 flex-col items-center justify-center gap-1 py-2"
      >
        <Icon
          className={
            active
              ? to === "/activity"
                ? "h-6 w-6 text-gold"
                : "h-6 w-6 text-[#ff3084]"
              : "h-6 w-6 text-white"
          }
        />
        <span
          className={
            active
              ? to === "/activity"
                ? "text-[11px] text-gold"
                : "text-[10px] text-[#ff3084]"
              : "text-[10px] text-white/70"
          }
        >
          {label}
        </span>
      </Link>
    );
  };

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 mx-auto flex w-full max-w-[420px] items-center border-t border-white/10 bg-[#070710] px-2 pb-[env(safe-area-inset-bottom)]">
      {items.map((i) => cell(i.to, i.label, i.Icon))}
      <Link
        onClick={onCamera ? (e) => { e.preventDefault(); onCamera(); } : undefined}
        to="/create"
        aria-label="Create video"
        className="mx-1 flex h-10 w-14 items-center justify-center rounded-2xl bg-gradient-to-r from-[#ff3084] to-[#ff2e4d]"
      >
        <Plus className="h-6 w-6 text-white" strokeWidth={3} />
      </Link>
      {right.map((i) => cell(i.to, i.label, i.Icon))}
    </nav>
  );
}
