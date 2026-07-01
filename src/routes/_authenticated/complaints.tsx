import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard } from "@/components/glass-card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Sparkles, Loader2, Wrench, Plus } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { generateComplaint } from "@/lib/ai.functions";

type Complaint = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  room_number: string | null;
  created_at: string;
};

const CATEGORIES = ["water","electricity","internet","plumbing","furniture","security","noise","cleaning","laundry","other"] as const;
const PRIORITIES = ["low","medium","high","emergency"] as const;

const statusTint: Record<string, string> = {
  pending: "bg-warning/20 text-warning-foreground",
  assigned: "bg-secondary/20 text-secondary-foreground",
  in_progress: "bg-primary/20 text-primary",
  resolved: "bg-success/20 text-success-foreground",
  closed: "bg-muted text-muted-foreground",
};

export const Route = createFileRoute("/_authenticated/complaints")({
  head: () => ({ meta: [{ title: "Complaints — AI Uni Students" }] }),
  component: Page,
});

function Page() {
  const { user } = Route.useRouteContext();
  const [items, setItems] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("complaints").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setItems((data ?? []) as Complaint[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user.id]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Complaints</h1>
          <p className="text-sm text-muted-foreground">Report issues in your room or residence — with an AI assist.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4" /> New complaint</Button>
          </DialogTrigger>
          <NewComplaintDialog onDone={() => { setOpen(false); load(); }} />
        </Dialog>
      </div>

      {loading ? (
        <GlassCard>Loading…</GlassCard>
      ) : items.length === 0 ? (
        <GlassCard className="text-center py-14">
          <Wrench className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">You haven't submitted any complaints yet.</p>
        </GlassCard>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((c) => (
            <GlassCard key={c.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary uppercase">{c.category}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusTint[c.status] ?? ""}`}>{c.status.replace("_"," ")}</span>
              </div>
              <div className="font-semibold">{c.title}</div>
              <p className="text-sm text-muted-foreground line-clamp-3">{c.description}</p>
              <div className="flex justify-between text-xs text-muted-foreground pt-2 border-t border-border/50">
                <span>Priority: <b className="text-foreground">{c.priority}</b></span>
                <span>{new Date(c.created_at).toLocaleString()}</span>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}

function NewComplaintDialog({ onDone }: { onDone: () => void }) {
  const { user } = Route.useRouteContext();
  const genFn = useServerFn(generateComplaint);
  const [raw, setRaw] = useState("");
  const [title, setTitle] = useState("");
  const [improved, setImproved] = useState("");
  const [category, setCategory] = useState<string>("other");
  const [priority, setPriority] = useState<string>("medium");
  const [roomNumber, setRoomNumber] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("profiles").select("room_number").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data?.room_number) setRoomNumber(data.room_number);
    });
  }, [user.id]);

  const runAi = async () => {
    if (!raw.trim()) return toast.error("Describe your issue first");
    setAiLoading(true);
    try {
      const r = await genFn({ data: { raw } });
      setTitle(r.title);
      setImproved(r.improved);
      setCategory(r.category);
      setPriority(r.priority);
      toast.success("AI cleaned up your complaint.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setAiLoading(false); }
  };

  const submit = async () => {
    if (!title || !improved) return toast.error("Add a title and description");
    setSaving(true);
    const { data, error } = await supabase.from("complaints").insert({
      user_id: user.id,
      title, description: improved,
      ai_generated_text: improved,
      category: category as any,
      priority: priority as any,
      room_number: roomNumber || null,
    }).select("id").single();
    if (error) { setSaving(false); return toast.error(error.message); }
    if (data) {
      await supabase.from("complaint_events").insert({ complaint_id: data.id, event_type: "created", note: "Complaint submitted" });
    }
    setSaving(false);
    toast.success("Complaint submitted.");
    setRaw(""); setTitle(""); setImproved("");
    onDone();
  };

  return (
    <DialogContent className="glass-strong max-w-lg">
      <DialogHeader><DialogTitle>New complaint</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <div>
          <Label htmlFor="raw">Describe your issue</Label>
          <Textarea id="raw" rows={3} placeholder="e.g. my shower not working since friday" value={raw} onChange={(e) => setRaw(e.target.value)} />
          <Button variant="secondary" className="mt-2 w-full" onClick={runAi} disabled={aiLoading}>
            {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} AI: improve & categorise
          </Button>
        </div>

        <div>
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="desc">Description</Label>
          <Textarea id="desc" rows={4} value={improved} onChange={(e) => setImproved(e.target.value)} />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Priority</Label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="room">Room #</Label>
            <Input id="room" value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} />
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button onClick={submit} disabled={saving}>{saving && <Loader2 className="h-4 w-4 animate-spin" />} Submit</Button>
      </DialogFooter>
    </DialogContent>
  );
}
