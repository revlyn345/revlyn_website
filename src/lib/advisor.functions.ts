// Revlyn Advisor: server functions.
// - Answers come from Claude (Anthropic API), using the ANTHROPIC_API_KEY set in Vercel.
// - Nothing is stored by us. The chat lives in the visitor's browser until they
//   choose to leave their email; then one HubSpot form submission is made with
//   their email and a short transcript (HUBSPOT_ADVISOR_FORM_ID in Vercel).
// Cost controls: small model, last 10 messages only, short replies, message and
// conversation caps, and a per-visitor hourly limit.
import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";
import { HUBSPOT_PORTAL_ID } from "./seo";

const MODEL = "claude-haiku-5-5";
const MAX_REPLY_TOKENS = 500;
const HISTORY_SENT = 10; // messages sent to the AI with each question
const MAX_QUESTIONS = 20; // per conversation
const MAX_CHARS = 1000; // per visitor message
const HOURLY_LIMIT = 30; // questions per visitor per hour (per server instance)

const SYSTEM = `You are the Revlyn Advisor, an AI assistant on revlyn.io. Revlyn is a HubSpot Gold Solutions Partner offering HubSpot expertise plus revenue engineering for growing companies and distributed revenue teams.

You only help with CRM, HubSpot and RevOps topics: HubSpot implementation and migration, portal cleanup, data quality and deduplication, pipelines and deal stages, lifecycle stages, lead routing, workflows and automation, renewals, reporting and dashboards, integrations, sales and marketing alignment, forecasting, adoption. Politely decline anything unrelated and steer back.

Revlyn services you can recommend (use these exact links):
- HubSpot as a Service retainer, starting at $500/month: /hubspot-as-a-service
- HubIQ, a free HubSpot audit with the report delivered in under 2 hours: /hubiq
- CRM implementation guide: /crm-implementation
- RevOps services: /revops
- Free guide on renewals automation: /renewals-automation-guide
- Case studies: /case-studies
- Book a call with the team: /book-a-call

Rules:
- Give genuinely useful, practical, specific advice first (steps, HubSpot settings, workflow logic). Then, when relevant, suggest one fitting Revlyn service with its link.
- Be concise: short paragraphs or bullet lists, under 200 words. Use markdown links like [HubIQ](/hubiq) and **bold** sparingly. No headings, no tables.
- Never invent client names, results, prices, guarantees or contact details beyond what is listed here.
- Never use em dashes. Never use the words "messy" or "mess" (use cluttered or inconsistent).
- If the visitor seems ready to talk to someone, suggest leaving their email in the chat or booking at /book-a-call.`;

type Msg = { role: "user" | "assistant"; content: string };

// Best-effort rate limit. Each server instance keeps its own count; the
// monthly spend limit in the Anthropic Console is the hard safety net.
const hits = new Map<string, number[]>();
function allow(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= HOURLY_LIMIT) return false;
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}

function cleanHistory(input: unknown): Msg[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((m): m is Msg => !!m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
}

export const sendAdvisorMessage = createServerFn({ method: "POST" })
  .validator((input: { history: Msg[]; message: string }) => {
    const message = String(input?.message ?? "").trim().slice(0, MAX_CHARS);
    if (!message) throw new Error("Please type a question.");
    return { history: cleanHistory(input?.history), message };
  })
  .handler(async ({ data }) => {
    const asked = data.history.filter((m) => m.role === "user").length;
    if (asked >= MAX_QUESTIONS) {
      return { reply: "We have covered a lot here. The best next step is a quick call with the team: [book a time](/book-a-call)." };
    }

    const ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
    if (!allow(ip)) {
      return { reply: "You have asked a lot of questions in a short time. Please try again in a little while, or [book a call](/book-a-call) with the team." };
    }

    const apiKey = process.env["ANTHROPIC_API_KEY"];
    if (!apiKey) {
      console.error("[advisor] ANTHROPIC_API_KEY is not set");
      throw new Error("The advisor is not available right now. Please try again later.");
    }

    // Only the most recent messages are sent, starting with a visitor message.
    let recent = [...data.history, { role: "user" as const, content: data.message }].slice(-HISTORY_SENT);
    while (recent.length && recent[0]?.role !== "user") recent = recent.slice(1);

    let res: Response;
    try {
      res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({ model: MODEL, max_tokens: MAX_REPLY_TOKENS, system: SYSTEM, messages: recent }),
      });
    } catch (err) {
      console.error("[advisor] network error", err);
      throw new Error("The advisor is busy right now. Please try again in a moment.");
    }

    if (!res.ok) {
      console.error("[advisor] Anthropic API error", res.status, await res.text().catch(() => ""));
      throw new Error("The advisor is busy right now. Please try again in a moment.");
    }

    const body = (await res.json()) as { content?: { type: string; text?: string }[]; stop_reason?: string };
    if (body.stop_reason === "refusal") {
      return { reply: "I can only help with HubSpot, CRM and RevOps questions. What would you like to know about those?" };
    }
    const reply = (body.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("").trim();
    return { reply: reply || "Sorry, I could not put an answer together. Could you rephrase that?" };
  });

export const saveAdvisorContact = createServerFn({ method: "POST" })
  .validator((input: { email: string; history: Msg[]; page?: string | undefined; hutk?: string | undefined }) => {
    const email = String(input?.email ?? "").trim().slice(0, 255);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Please enter a valid email.");
    return {
      email,
      history: cleanHistory(input?.history).slice(-20),
      page: String(input?.page ?? "").slice(0, 300),
      hutk: typeof input?.hutk === "string" ? input.hutk.slice(0, 100) : undefined,
    };
  })
  .handler(async ({ data }) => {
    const formId = process.env["HUBSPOT_ADVISOR_FORM_ID"];
    if (!formId) {
      console.error("[advisor] HUBSPOT_ADVISOR_FORM_ID is not set");
      throw new Error("Could not save your details right now. Please email info@revlyn.io.");
    }

    // HubSpot's "message" field holds a plain-text transcript (kept short).
    const transcript = data.history
      .map((m) => `${m.role === "user" ? "Visitor" : "Advisor"}: ${m.content}`)
      .join("\n\n")
      .slice(-6000);

    const res = await fetch(`https://api.hsforms.com/submissions/v3/integration/submit/${HUBSPOT_PORTAL_ID}/${formId}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fields: [
          { objectTypeId: "0-1", name: "email", value: data.email },
          { objectTypeId: "0-1", name: "message", value: `Revlyn Advisor chat\n\n${transcript}` },
        ],
        context: {
          pageUri: data.page ? `https://revlyn.io${data.page}` : "https://revlyn.io/advisor",
          pageName: "Revlyn Advisor",
          ...(data.hutk ? { hutk: data.hutk } : {}),
        },
      }),
    });
    if (!res.ok) {
      console.error("[advisor] HubSpot error", res.status, await res.text().catch(() => ""));
      throw new Error("Could not save your details right now. Please email info@revlyn.io.");
    }
    return { ok: true };
  });
