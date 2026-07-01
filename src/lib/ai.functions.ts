import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

async function callAi(messages: Array<{ role: string; content: string }>, opts?: { json?: boolean }) {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");
  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": key,
    },
    body: JSON.stringify({
      model: "google/gemini-3-flash-preview",
      messages,
      ...(opts?.json ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`AI request failed: ${res.status} ${t}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

export const generateComplaint = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ raw: z.string().min(3).max(2000) }).parse(d))
  .handler(async ({ data }) => {
    const system = `You transform student complaints into professional, clear reports.
Return STRICT JSON with keys: title (short, <=80 chars), improved (2-4 sentence professional description), category (one of: water, electricity, internet, plumbing, furniture, security, noise, cleaning, laundry, other), priority (one of: low, medium, high, emergency).`;
    const text = await callAi(
      [
        { role: "system", content: system },
        { role: "user", content: data.raw },
      ],
      { json: true },
    );
    try {
      const parsed = JSON.parse(text);
      return {
        title: String(parsed.title ?? "Maintenance request"),
        improved: String(parsed.improved ?? data.raw),
        category: String(parsed.category ?? "other"),
        priority: String(parsed.priority ?? "medium"),
      };
    } catch {
      return { title: "Maintenance request", improved: text || data.raw, category: "other", priority: "medium" };
    }
  });

export const summarizeText = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ body: z.string().min(5).max(8000) }).parse(d))
  .handler(async ({ data }) => {
    const out = await callAi([
      { role: "system", content: "Summarize the message in 3-5 concise bullet points. Return only bullets, no preamble." },
      { role: "user", content: data.body },
    ]);
    return { summary: out };
  });

export const rewriteText = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      body: z.string().min(3).max(4000),
      tone: z.enum(["professional", "friendly", "concise"]).default("professional"),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const out = await callAi([
      { role: "system", content: `Rewrite the text with correct grammar in a ${data.tone} tone. Preserve intent. Return only the rewritten text.` },
      { role: "user", content: data.body },
    ]);
    return { rewritten: out };
  });
