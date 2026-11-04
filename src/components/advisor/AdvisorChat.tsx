// Revlyn Advisor chat window. Used in the floating launcher and on /advisor.
// The conversation is kept in the visitor's browser only (localStorage).
import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ArrowUp, Check, Mail, RotateCcw, Workflow, X } from "lucide-react";
import { saveAdvisorContact, sendAdvisorMessage } from "@/lib/advisor.functions";

type Msg = { role: "user" | "assistant"; content: string };
const KEY = "revlyn-advisor-v2";

const STARTERS = [
  "Our HubSpot has duplicate contacts everywhere. Where do we start?",
  "How should we set up deal stages for a B2B sales team?",
  "What should we automate first in HubSpot?",
  "How do I build reports leadership will trust?",
];

const WELCOME =
  "Hi, I'm the Revlyn Advisor. Ask me anything about HubSpot, CRM setup, RevOps, automation or reporting, and I'll give you a practical answer.";

function hubspotCookie() {
  return document.cookie.match(/(?:^|;\s*)hubspotutk=([^;]+)/)?.[1];
}

export function AdvisorChat({ variant = "panel", onClose }: { variant?: "panel" | "page"; onClose?: () => void }) {
  const send = useServerFn(sendAdvisorMessage);
  const saveContact = useServerFn(saveAdvisorContact);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [email, setEmail] = useState("");
  const [emailSaved, setEmailSaved] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailErr, setEmailErr] = useState<string>();
  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (saved) {
        setMessages(Array.isArray(saved.messages) ? saved.messages : []);
        setEmailSaved(!!saved.emailSaved);
      }
    } catch {}
    taRef.current?.focus();
  }, []);

  useEffect(() => {
    try {
      if (messages.length) localStorage.setItem(KEY, JSON.stringify({ messages, emailSaved }));
    } catch {}
  }, [messages, emailSaved]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  async function submit(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    setError(undefined);
    setInput("");
    const history = messages;
    setMessages([...history, { role: "user", content: t }]);
    setBusy(true);
    try {
      const r = await send({ data: { history, message: t } });
      setMessages((m) => [...m, { role: "assistant", content: r.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setMessages(history);
      setInput(t);
    } finally {
      setBusy(false);
      taRef.current?.focus();
    }
  }

  async function submitEmail(e: FormEvent) {
    e.preventDefault();
    if (emailBusy) return;
    setEmailErr(undefined);
    setEmailBusy(true);
    try {
      await saveContact({ data: { email, history: messages, page: window.location.pathname, hutk: hubspotCookie() } });
      setEmailSaved(true);
    } catch (err) {
      setEmailErr(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      setEmailBusy(false);
    }
  }

  function reset() {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    setMessages([]);
    setEmailSaved(false);
    setError(undefined);
    taRef.current?.focus();
  }

  const userTurns = messages.filter((m) => m.role === "user").length;
  const tall = variant === "page" ? "h-[70vh] min-h-[520px]" : "h-[min(620px,calc(100dvh-7rem))]";

  return (
    <div className={`flex ${tall} flex-col overflow-hidden rounded-[2rem] border border-ink/10 bg-background shadow-2xl`}>
      <header className="flex items-center gap-3 border-b border-ink/10 px-5 py-4">
        <span className="relative grid size-10 place-items-center rounded-full bg-brand text-cream">
          <Workflow size={20} aria-hidden="true" />
          <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-background bg-mint" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-tight">Revlyn Advisor</p>
          <p className="flex items-center gap-1.5 text-xs text-ink/55">
            <span className="size-2 rounded-full bg-mint" aria-hidden="true" />
            AI answers in seconds
          </p>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={reset} className="rounded-full p-2 text-ink/50 hover:bg-ink/5 hover:text-ink" aria-label="Start a new conversation">
            <RotateCcw size={16} />
          </button>
        )}
        {onClose && (
          <button type="button" onClick={onClose} className="rounded-full p-2 text-ink/50 hover:bg-ink/5 hover:text-ink" aria-label="Close the Revlyn Advisor chat">
            <X size={18} />
          </button>
        )}
      </header>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5" aria-live="polite">
        <Bubble role="assistant" content={WELCOME} />
        {messages.length === 0 && (
          <div className="grid gap-2">
            {STARTERS.map((s) => (
              <button key={s} type="button" onClick={() => submit(s)} className="rounded-2xl border border-ink/10 px-4 py-3 text-left text-sm text-ink/75 transition hover:border-brand/40 hover:text-ink">
                {s}
              </button>
            ))}
          </div>
        )}
        {messages.map((m, i) => <Bubble key={i} role={m.role} content={m.content} />)}
        {busy && (
          <div className="flex items-center gap-2.5" aria-label="Advisor is typing">
            <AdvisorAvatar />
            <div className="flex gap-1.5 rounded-[1.25rem] rounded-tl-md bg-cream px-4 py-3">
              {[0, 1, 2].map((d) => <span key={d} className="size-2 animate-bounce rounded-full bg-brand/60" style={{ animationDelay: `${d * 120}ms` }} />)}
            </div>
          </div>
        )}
        {userTurns >= 2 && !busy && (
          emailSaved ? (
            <p className="flex items-center gap-2 rounded-2xl bg-mint/20 px-4 py-3 text-sm"><Check size={16} aria-hidden="true" /> Thanks. The Revlyn team will follow up by email.</p>
          ) : (
            <form onSubmit={submitEmail} className="rounded-2xl border border-ink/10 bg-cream/60 p-4">
              <p className="text-sm font-bold">Want a human to look at this?</p>
              <p className="mt-1 text-xs text-ink/60">Leave your email and the team will follow up on this conversation. Or <Link to="/book-a-call" className="font-bold text-brand">book a call</Link>.</p>
              <div className="mt-3 flex gap-2">
                <label className="sr-only" htmlFor={`adv-email-${variant}`}>Work email</label>
                <input id={`adv-email-${variant}`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="min-w-0 flex-1 rounded-full border border-ink/15 bg-background px-4 py-2 text-base outline-none focus:border-brand sm:text-sm" />
                <button type="submit" disabled={emailBusy} className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"><Mail size={14} aria-hidden="true" /> Send</button>
              </div>
              {emailErr && <p className="mt-2 text-xs text-destructive">{emailErr}</p>}
            </form>
          )
        )}
        {error && <p className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
        <div ref={endRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); submit(input); }} className="border-t border-ink/10 p-3">
        <div className="flex items-end gap-2 rounded-[1.5rem] border border-ink/15 bg-background px-4 py-2 focus-within:border-brand">
          <textarea
            ref={taRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(input); } }}
            rows={1}
            maxLength={1000}
            placeholder="Ask about HubSpot or RevOps..."
            aria-label="Your question"
            className="max-h-32 min-h-[2.25rem] flex-1 resize-none bg-transparent py-1.5 text-base outline-none sm:text-sm"
          />
          <button type="submit" disabled={busy || !input.trim()} aria-label="Send" className="mb-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-brand text-cream transition hover:brightness-110 disabled:opacity-40">
            <ArrowUp size={18} />
          </button>
        </div>
        <p className="mt-2 px-2 text-[11px] text-ink/45">AI answers can be wrong. Your chat stays in your browser unless you leave your email.</p>
      </form>
    </div>
  );
}

function AdvisorAvatar() {
  return (
    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-brand text-cream" aria-hidden="true">
      <Workflow size={14} />
    </span>
  );
}

function Bubble({ role, content }: Msg) {
  if (role === "user") {
    return <div className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-[1.25rem] rounded-br-md bg-ink px-4 py-2.5 text-sm text-cream">{content}</div>;
  }
  return (
    <div className="flex gap-2.5">
      <AdvisorAvatar />
      <div className="min-w-0 max-w-[92%] space-y-2 text-sm leading-relaxed text-ink">
        <SimpleMarkdown text={content} />
      </div>
    </div>
  );
}

// ─── Small, safe formatter for the advisor's replies ───
// Supports paragraphs, "- " / "1. " lists, **bold** and [links](/path).
// Everything is rendered as React text, never as raw HTML.
function SimpleMarkdown({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  const lines = text.replace(/\r/g, "").split("\n");
  let list: { ordered: boolean; items: string[] } | null = null;
  let para: string[] = [];

  const flushPara = () => {
    if (para.length) blocks.push(<p key={blocks.length}>{inline(para.join(" "))}</p>);
    para = [];
  };
  const flushList = () => {
    if (list) {
      const items = list.items.map((it, i) => <li key={i}>{inline(it)}</li>);
      blocks.push(list.ordered
        ? <ol key={blocks.length} className="list-decimal space-y-1 pl-5">{items}</ol>
        : <ul key={blocks.length} className="list-disc space-y-1 pl-5">{items}</ul>);
    }
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (bullet || numbered) {
      flushPara();
      const ordered = !!numbered;
      if (!list || list.ordered !== ordered) {
        flushList();
        list = { ordered, items: [] };
      }
      list.items.push((bullet ?? numbered)![1] ?? "");
    } else if (!line) {
      flushPara();
      flushList();
    } else {
      flushList();
      para.push(line.replace(/^#+\s*/, ""));
    }
  }
  flushPara();
  flushList();
  return <>{blocks}</>;
}

function inline(text: string): ReactNode {
  const parts: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1]) {
      parts.push(<strong key={m.index} className="font-bold">{m[1]}</strong>);
    } else {
      const href = m[3] ?? "";
      const label = m[2] ?? href;
      if (href.startsWith("/")) {
        parts.push(<a key={m.index} href={href} className="font-bold text-brand underline">{label}</a>);
      } else if (/^https:\/\//.test(href)) {
        parts.push(<a key={m.index} href={href} target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline">{label}</a>);
      } else {
        parts.push(label);
      }
    }
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.map((p, i) => <Fragment key={i}>{p}</Fragment>);
}
