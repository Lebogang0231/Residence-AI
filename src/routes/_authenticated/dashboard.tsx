import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard } from "@/components/glass-card";
import { Inbox, Megaphone, AlertOctagon, Users, Bot, ArrowRight, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — AI Uni Students" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = Route.useRouteContext();
  const [stats, setStats] = useState({ messages: 0, updates: 0, alerts: 0, members: 0 });
  const [updates, setUpdates] = useState<Array<{ id: string; title: string; category: string; created_at: string }>>([]);
  const [complaints, setComplaints] = useState<Array<{ id: string; title: string; status: string; priority: string }>>([]);

  useEffect(() => {
    (async () => {
      const [m, u, a, p, uf, cf] = await Promise.all([
        supabase.from("messages").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).eq("is_read", false),
        supabase.from("residence_updates").select("id", { count: "exact", head: true }),
        supabase.from("emergency_alerts").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("residence_updates").select("id,title,category,created_at").order("created_at", { ascending: false }).limit(4),
        supabase.from("complaints").select("id,title,status,priority").eq("user_id", user.id).order("created_at", { ascending: false }).limit(4),
      ]);
      setStats({ messages: m.count ?? 0, updates: u.count ?? 0, alerts: a.count ?? 0, members: p.count ?? 0 });
      setUpdates(uf.data ?? []);
      setComplaints(cf.data ?? []);
    })();
  }, [user.id]);

  const cards = [
    { label: "Unread", value: stats.messages, icon: Inbox, to: "/messages", tint: "from-primary/40 to-primary/10" },
    { label: "Updates", value: stats.updates, icon: Megaphone, to: "/updates", tint: "from-secondary/40 to-secondary/10" },
    { label: "Alerts", value: stats.alerts, icon: AlertOctagon, to: "/emergency", tint: "from-destructive/40 to-destructive/10" },
    { label: "Members", value: stats.members, icon: Users, to: "/members", tint: "from-warning/40 to-warning/10" },
  ] as const;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome back<span className="gradient-text">.</span>
        </h1>
        <p className="text-sm text-muted-foreground">Here's what's happening in your residence today.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="group">
            <GlassCard className={`bg-gradient-to-br ${c.tint} hover:scale-[1.02] transition-transform`}>
              <div className="flex items-center justify-between">
                <c.icon className="h-5 w-5 opacity-80" />
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition" />
              </div>
              <div className="mt-3 text-3xl font-extrabold">{c.value}</div>
              <div className="text-xs text-muted-foreground">{c.label}</div>
            </GlassCard>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <GlassCard>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Residence Updates</h2>
            <Link to="/updates" className="text-xs text-primary hover:underline">See all</Link>
          </div>
          <ul className="space-y-2">
            {updates.length === 0 && <li className="text-sm text-muted-foreground">Nothing new.</li>}
            {updates.map((u) => (
              <li key={u.id} className="rounded-xl bg-muted/40 p-3">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-primary">{u.category}</span>
                  <span>{new Date(u.created_at).toLocaleDateString()}</span>
                </div>
                <div className="mt-1 font-medium">{u.title}</div>
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Your Complaints</h2>
            <Link to="/complaints" className="text-xs text-primary hover:underline">See all</Link>
          </div>
          <ul className="space-y-2">
            {complaints.length === 0 && (
              <li className="text-sm text-muted-foreground">
                No complaints yet.{" "}
                <Link to="/complaints" className="text-primary hover:underline">Report an issue</Link>
              </li>
            )}
            {complaints.map((c) => (
              <li key={c.id} className="flex items-center justify-between rounded-xl bg-muted/40 p-3">
                <div>
                  <div className="font-medium">{c.title}</div>
                  <div className="text-xs text-muted-foreground">Priority: {c.priority}</div>
                </div>
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary">{c.status}</span>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>

      <GlassCard className="bg-gradient-to-r from-primary/20 to-secondary/20">
        <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-primary/20 p-3"><Bot className="h-6 w-6 text-primary" /></div>
            <div>
              <div className="font-semibold">Ask the AI Assistant</div>
              <div className="text-sm text-muted-foreground">Draft complaints, summarize messages, or ask about your residence.</div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="secondary"><Link to="/complaints"><Wrench className="h-4 w-4" /> New complaint</Link></Button>
            <Button asChild><Link to="/assistant"><Bot className="h-4 w-4" /> Open chat</Link></Button>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
