import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard } from "@/components/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Inbox, Send, FileEdit, Trash, Sparkles, Loader2, Wand2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { summarizeText, rewriteText } from "@/lib/ai.functions";

type Msg = {
  id: string; sender_id: string; recipient_id: string | null; subject: string;
  body: string; folder: string; is_read: boolean; is_draft: boolean; created_at: string;
};
type Profile = { id: string; name: string | null; surname: string | null };

const FOLDERS = [
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "sent", label: "Sent", icon: Send },
  { id: "drafts", label: "Drafts", icon: FileEdit },
  { id: "trash", label: "Trash", icon: Trash },
] as const;

export const Route = createFileRoute("/_authenticated/messages")({
  head: () => ({ meta: [{ title: "Messages — AI Uni Students" }] }),
  component: Page,
});

function Page() {
  const { user } = Route.useRouteContext();
  const [folder, setFolder] = useState<(typeof FOLDERS)[number]["id"]>("inbox");
  const [items, setItems] = useState<Msg[]>([]);
  const [selected, setSelected] = useState<Msg | null>(null);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [composeOpen, setComposeOpen] = useState(false);

  const load = async () => {
    let q = supabase.from("messages").select("*").order("created_at", { ascending: false });
    if (folder === "inbox") q = q.eq("recipient_id", user.id).eq("folder", "inbox");
    if (folder === "sent") q = q.eq("sender_id", user.id).eq("folder", "sent");
    if (folder === "drafts") q = q.eq("sender_id", user.id).eq("folder", "drafts");
    if (folder === "trash") q = q.eq("folder", "trash");
    const { data } = await q;
    setItems((data ?? []) as Msg[]);
  };

  useEffect(() => { load(); }, [folder, user.id]);

  useEffect(() => {
    supabase.from("profiles").select("id,name,surname").then(({ data }) => {
      const map: Record<string, Profile> = {};
      (data ?? []).forEach((p) => (map[p.id] = p as Profile));
      setProfiles(map);
    });
  }, []);

  const openMsg = async (m: Msg) => {
    setSelected(m);
    if (folder === "inbox" && !m.is_read) {
      await supabase.from("messages").update({ is_read: true }).eq("id", m.id);
      setItems((prev) => prev.map((x) => (x.id === m.id ? { ...x, is_read: true } : x)));
    }
  };

  const trash = async (m: Msg) => {
    await supabase.from("messages").update({ folder: "trash" }).eq("id", m.id);
    setSelected(null); load();
  };

  const nameOf = (id: string | null) => {
    if (!id) return "—";
    const p = profiles[id];
    return p ? `${p.name ?? ""} ${p.surname ?? ""}`.trim() || id.slice(0, 6) : id.slice(0, 6);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-sm text-muted-foreground">Internal residence inbox with AI writing help.</p>
        </div>
        <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> Compose</Button></DialogTrigger>
          <ComposeDialog onDone={() => { setComposeOpen(false); load(); }} profiles={profiles} />
        </Dialog>
      </div>

      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <GlassCard className="h-fit p-2">
          {FOLDERS.map((f) => (
            <button
              key={f.id}
              onClick={() => { setFolder(f.id); setSelected(null); }}
              className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm transition ${folder === f.id ? "bg-primary/15 text-primary font-semibold" : "hover:bg-muted"}`}
            >
              <f.icon className="h-4 w-4" /> {f.label}
            </button>
          ))}
        </GlassCard>

        <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
          <GlassCard className="p-2 max-h-[70vh] overflow-y-auto">
            {items.length === 0 && <div className="p-4 text-sm text-muted-foreground">Nothing here.</div>}
            {items.map((m) => {
              const other = folder === "sent" ? m.recipient_id : m.sender_id;
              return (
                <button
                  key={m.id}
                  onClick={() => openMsg(m)}
                  className={`w-full rounded-xl p-3 text-left transition ${selected?.id === m.id ? "bg-primary/10" : "hover:bg-muted"}`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{nameOf(other)}</span>
                    <span className="text-muted-foreground">{new Date(m.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className={`truncate ${!m.is_read && folder === "inbox" ? "font-semibold" : ""}`}>{m.subject || "(no subject)"}</div>
                  <div className="truncate text-xs text-muted-foreground">{m.body}</div>
                </button>
              );
            })}
          </GlassCard>

          <GlassCard className="min-h-[50vh]">
            {selected ? <MessageView msg={selected} nameOf={nameOf} onTrash={() => trash(selected)} /> : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Select a message to read</div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}

function MessageView({ msg, nameOf, onTrash }: { msg: Msg; nameOf: (id: string | null) => string; onTrash: () => void }) {
  const sumFn = useServerFn(summarizeText);
  const rewriteFn = useServerFn(rewriteText);
  const [summary, setSummary] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const summarize = async () => {
    setLoading(true);
    try {
      const r = await sumFn({ data: { body: msg.body } });
      setSummary(r.summary);
    } catch (e) { toast.error((e as Error).message); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold">{msg.subject || "(no subject)"}</h3>
          <div className="text-xs text-muted-foreground">From {nameOf(msg.sender_id)} · {new Date(msg.created_at).toLocaleString()}</div>
        </div>
        <div className="flex gap-1">
          <Button variant="secondary" size="sm" onClick={summarize} disabled={loading}>
            {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} Summarize
          </Button>
          <Button variant="ghost" size="icon" onClick={onTrash} aria-label="Delete"><Trash className="h-4 w-4" /></Button>
        </div>
      </div>
      {summary && (
        <div className="rounded-xl bg-primary/10 p-3 text-sm">
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase text-primary"><Sparkles className="h-3 w-3" /> AI Summary</div>
          <pre className="whitespace-pre-wrap font-sans text-sm">{summary}</pre>
        </div>
      )}
      <div className="whitespace-pre-wrap text-sm">{msg.body}</div>
    </div>
  );
}

function ComposeDialog({ onDone, profiles }: { onDone: () => void; profiles: Record<string, Profile> }) {
  const { user } = Route.useRouteContext();
  const rewriteFn = useServerFn(rewriteText);
  const [recipient, setRecipient] = useState<string>("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [rewriting, setRewriting] = useState(false);

  const options = useMemo(
    () => Object.values(profiles).filter((p) => p.id !== user.id),
    [profiles, user.id],
  );

  const doRewrite = async () => {
    if (!body.trim()) return;
    setRewriting(true);
    try {
      const r = await rewriteFn({ data: { body, tone: "professional" } });
      setBody(r.rewritten);
      toast.success("AI polished your message.");
    } catch (e) { toast.error((e as Error).message); }
    finally { setRewriting(false); }
  };

  const send = async (draft = false) => {
    if (!draft && !recipient) return toast.error("Choose a recipient");
    setSaving(true);
    const { error } = await supabase.from("messages").insert({
      sender_id: user.id,
      recipient_id: draft ? null : recipient,
      subject, body,
      folder: draft ? "drafts" : "sent",
      is_draft: draft,
    });
    if (!draft && recipient) {
      // Also create a copy for recipient's inbox
      await supabase.from("messages").insert({
        sender_id: user.id, recipient_id: recipient, subject, body, folder: "inbox",
      });
    }
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(draft ? "Draft saved" : "Message sent");
    onDone();
  };

  return (
    <DialogContent className="glass-strong max-w-xl">
      <DialogHeader><DialogTitle>New message</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <div>
          <Label>To</Label>
          <Select value={recipient} onValueChange={setRecipient}>
            <SelectTrigger><SelectValue placeholder="Choose recipient" /></SelectTrigger>
            <SelectContent>
              {options.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {`${p.name ?? ""} ${p.surname ?? ""}`.trim() || p.id.slice(0, 6)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Subject</Label>
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
        </div>
        <div>
          <Label>Message</Label>
          <Textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
          <Button variant="secondary" size="sm" onClick={doRewrite} disabled={rewriting} className="mt-2">
            {rewriting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />} AI: polish grammar & tone
          </Button>
        </div>
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={() => send(true)} disabled={saving}>Save draft</Button>
        <Button onClick={() => send(false)} disabled={saving}>Send</Button>
      </DialogFooter>
    </DialogContent>
  );
}
