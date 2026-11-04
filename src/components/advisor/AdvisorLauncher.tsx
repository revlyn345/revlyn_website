// Floating "Ask the Advisor" button, bottom-left of every page.
// It sits opposite the HubSpot chat bubble (bottom-right), so both can be used.
// The chat code only downloads when the visitor opens it, so pages stay fast.
import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";

const AdvisorChat = lazy(() => import("./AdvisorChat").then((m) => ({ default: m.AdvisorChat })));

export function AdvisorLauncher() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // The /advisor page already shows the chat full size.
  if (pathname === "/advisor") return null;

  if (open) {
    return (
      <>
        <div onClick={() => setOpen(false)} aria-hidden="true" className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-[2px]" />
        <div className="fixed bottom-3 left-3 z-50 w-[min(420px,calc(100vw-1.5rem))] sm:bottom-6 sm:left-6">
          <Suspense fallback={<div className="h-[min(620px,calc(100dvh-7rem))] animate-pulse rounded-[2rem] bg-background shadow-2xl" />}>
            <AdvisorChat onClose={() => setOpen(false)} />
          </Suspense>
        </div>
      </>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Open the Revlyn Advisor chat"
      className="fixed bottom-4 left-4 z-40 flex items-center gap-2.5 rounded-full border border-ink/10 bg-background py-2 pl-2 pr-4 shadow-2xl transition hover:-translate-y-0.5 hover:border-brand/50 sm:bottom-6 sm:left-6"
    >
      <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-brand text-cream">
        <MessageCircle size={18} aria-hidden="true" />
        <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-background bg-mint" aria-hidden="true" />
      </span>
      <span className="text-sm font-bold text-ink">Ask the Advisor</span>
    </button>
  );
}
