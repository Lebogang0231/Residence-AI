import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard } from "@/components/glass-card";
import { Megaphone } from "lucide-react";

type Update = { id: string; title: string; body: string; category: string; created_at: string };

export const Route = createFileRoute("/_authenticated/updates")({
  head: () => ({ meta: [{ title: "Residence Updates — AI Uni Students" }] }),
  component: Page,
});

function Page() {
  const [items, setItems] = useState<Update[]>([]);
  useEffect(() => {
    supabase.from("residence_updates").select("*").order("created_at", { ascending: false })
      .then(({ data }) => setItems((data ?? []) as Update[]));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Residence Updates</h1>
        <p className="text-sm text-muted-foreground">News, maintenance, events, and outages.</p>
      </div>
      {items.length === 0 && <GlassCard>No updates yet.</GlassCard>}
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((u) => (
          <GlassCard key={u.id}>
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-primary/15 p-2"><Megaphone className="h-4 w-4 text-primary" /></div>
              <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-xs uppercase text-secondary-foreground">{u.category}</span>
              <span className="ml-auto text-xs text-muted-foreground">{new Date(u.created_at).toLocaleString()}</span>
            </div>
            <h3 className="mt-3 font-semibold">{u.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{u.body}</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
