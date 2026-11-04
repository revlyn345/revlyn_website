// Floating "Ask the Advisor" bar, centred at the bottom of every page.
// Phones: full-width bar, and the chat opens as a bottom sheet.
// Larger screens: centred bar (max 720px), chat opens as a centred panel.
// The chat code only downloads when the visitor opens it, so pages stay fast.
import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";

const AdvisorChat = lazy(() => import("./AdvisorChat").then((m) => ({ default: m.AdvisorChat })));

// Keeps the bar above the iPhone home indicator / Android gesture bar.
const SAFE_BOTTOM = { marginBottom: "env(safe-area-inset-bottom, 0px)" };

export function AdvisorLauncher() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    // Stop the page behind the chat from scrolling on phones.
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  // The /advisor page already shows the chat full size.
  if (pathname === "/advisor") return null;

  if (open) {
    return (
      <>
        <div onClick={() => setOpen(false)} aria-hidden="true" className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-[2px]" />
        <div
          className="fixed inset-x-2 bottom-2 z-50 sm:inset-x-auto sm:bottom-6 sm:left-1/2 sm:w-[min(720px,calc(100vw-3rem))] sm:-translate-x-1/2"
          style={SAFE_BOTTOM}
        >
          <Suspense fallback={<div className="h-[min(620px,calc(100dvh-5rem))] animate-pulse rounded-[2rem] bg-background shadow-2xl" />}>
            <AdvisorChat onClose={() => setOpen(false)} />
          </Suspense>
        </div>
      </>
    );
  }

  return (
    <div
      className="fixed inset-x-3 bottom-3 z-40 sm:inset-x-auto sm:bottom-6 sm:left-1/2 sm:w-[min(720px,calc(100vw-4rem))] sm:-translate-x-1/2"
      style={SAFE_BOTTOM}
    >
      <div aria-hidden="true" className="absolute -bottom-2 left-1/2 h-10 w-[78%] -translate-x-1/2 rounded-full bg-brand/25 blur-2xl" />
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open the Revlyn Advisor chat"
        className="group relative flex w-full items-center gap-2.5 rounded-full border border-ink/15 bg-background/95 py-2 pl-2 pr-2 text-left shadow-2xl backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:border-brand/50 sm:gap-3 sm:py-3.5 sm:pl-5 sm:pr-3"
      >
        <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-brand text-cream">
          <MessageCircle size={18} aria-hidden="true" />
          <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-background bg-mint" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm text-ink/55">
          <span className="sm:hidden">Ask about HubSpot or RevOps...</span>
          <span className="hidden sm:inline">Ask the Advisor anything about HubSpot, RevOps or automation...</span>
        </span>
        <span className="shrink-0 rounded-full bg-ink px-4 py-2 text-sm font-bold text-cream transition group-hover:bg-brand">
          Chat
        </span>
      </button>
    </div>
  );
}
