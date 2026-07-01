import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard } from "@/components/glass-card";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Ambulance, Flame, Shield, HeartPulse, Siren, Building2 } from "lucide-react";

const TYPES = [
  { id: "medical", label: "Medical Emergency", icon: HeartPulse, big: true },
  { id: "fire", label: "Fire", icon: Flame },
  { id: "security", label: "Security", icon: Shield },
  { id: "police", label: "Police", icon: Siren },
  { id: "ambulance", label: "Ambulance", icon: Ambulance },
  { id: "campus_security", label: "Campus Security", icon: Building2 },
] as const;

export const Route = createFileRoute("/_authenticated/emergency")({
  head: () => ({ meta: [{ title: "Emergency — AI Uni Students" }] }),
  component: Page,
});

function Page() {
  const { user } = Route.useRouteContext();
  const [room, setRoom] = useState<string>("");
  const [pending, setPending] = useState<(typeof TYPES)[number] | null>(null);

  useEffect(() => {
    supabase.from("profiles").select("room_number").eq("id", user.id).maybeSingle().then(({ data }) => {
      setRoom(data?.room_number ?? "");
    });
  }, [user.id]);

  const trigger = async () => {
    if (!pending) return;
    const { error } = await supabase.from("emergency_alerts").insert({
      user_id: user.id, type: pending.id as any, room_number: room || null, message: pending.label,
    });
    setPending(null);
    if (error) return toast.error(error.message);
    toast.success(`${pending.label} alert sent. Help is on the way.`);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Emergency Centre</h1>
        <p className="text-sm text-muted-foreground">Your room ({room || "not set"}) and name are automatically attached.</p>
      </div>

      <GlassCard className="bg-gradient-to-br from-destructive/40 to-destructive/10">
        <button
          onClick={() => setPending(TYPES[0])}
          className="w-full rounded-2xl bg-destructive px-6 py-10 text-2xl font-extrabold uppercase tracking-wide text-destructive-foreground shadow-[0_0_60px_-10px_var(--destructive)] hover:brightness-110 transition"
        >
          <HeartPulse className="mx-auto mb-2 h-10 w-10" />
          Medical Emergency
        </button>
      </GlassCard>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {TYPES.slice(1).map((t) => (
          <GlassCard key={t.id} className="cursor-pointer text-center hover:scale-[1.03] transition" onClick={() => setPending(t)}>
            <t.icon className="mx-auto h-6 w-6 text-destructive" />
            <div className="mt-2 text-sm font-semibold">{t.label}</div>
          </GlassCard>
        ))}
      </div>

      <AlertDialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent className="glass-strong">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm: {pending?.label}</AlertDialogTitle>
            <AlertDialogDescription>
              This will send an alert with your name and room {room || "(not set)"}. Only use in a real emergency.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button variant="destructive" onClick={trigger}>Send alert</Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
