import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard } from "@/components/glass-card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search } from "lucide-react";

type Profile = { id: string; name: string | null; surname: string | null; student_number: string | null; residence: string | null; room_number: string | null; role: string };

export const Route = createFileRoute("/_authenticated/members")({
  head: () => ({ meta: [{ title: "Members — AI Uni Students" }] }),
  component: Page,
});

function Page() {
  const [items, setItems] = useState<Profile[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    supabase.from("profiles").select("id,name,surname,student_number,residence,room_number,role")
      .order("surname").then(({ data }) => setItems((data ?? []) as Profile[]));
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((p) =>
      [p.name, p.surname, p.student_number, p.residence, p.room_number, p.role]
        .filter(Boolean).join(" ").toLowerCase().includes(s),
    );
  }, [items, q]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Residence Members</h1>
        <p className="text-sm text-muted-foreground">Find residents, room numbers, and staff.</p>
      </div>

      <GlassCard>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name, room, residence…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
      </GlassCard>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p) => {
          const full = [p.name, p.surname].filter(Boolean).join(" ") || p.student_number || "Student";
          const initials = (p.name?.[0] ?? "") + (p.surname?.[0] ?? "") || "S";
          return (
            <GlassCard key={p.id} className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-primary-foreground">
                  {initials.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="font-semibold truncate">{full}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {p.residence || "—"} · Room {p.room_number || "—"}
                </div>
                <div className="text-[10px] uppercase tracking-wide text-primary">{p.role}</div>
              </div>
            </GlassCard>
          );
        })}
        {filtered.length === 0 && <GlassCard className="md:col-span-2 lg:col-span-3">No members found.</GlassCard>}
      </div>
    </div>
  );
}
