import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard } from "@/components/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useTheme } from "@/components/theme-provider";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — AI Uni Students" }] }),
  component: Page,
});

function Page() {
  const { user } = Route.useRouteContext();
  const { theme, toggle } = useTheme();
  const [profile, setProfile] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [newPass, setNewPass] = useState("");

  useEffect(() => {
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => setProfile(data ?? {}));
  }, [user.id]);

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      name: profile.name, surname: profile.surname, residence: profile.residence,
      room_number: profile.room_number, phone: profile.phone,
    }).eq("id", user.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
  };

  const changePass = async () => {
    if (newPass.length < 8) return toast.error("Password must be at least 8 characters");
    const { error } = await supabase.auth.updateUser({ password: newPass });
    if (error) return toast.error(error.message);
    setNewPass("");
    toast.success("Password updated");
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your profile, appearance, and security.</p>
      </div>

      <GlassCard className="space-y-3">
        <h2 className="font-semibold">Appearance</h2>
        <div className="flex items-center justify-between">
          <div>
            <div className="font-medium">Dark mode</div>
            <div className="text-xs text-muted-foreground">Currently: {theme}</div>
          </div>
          <Switch checked={theme === "dark"} onCheckedChange={toggle} />
        </div>
      </GlassCard>

      <GlassCard className="space-y-3">
        <h2 className="font-semibold">Profile</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label>Name</Label><Input value={profile.name ?? ""} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
          <div><Label>Surname</Label><Input value={profile.surname ?? ""} onChange={(e) => setProfile({ ...profile, surname: e.target.value })} /></div>
          <div><Label>Residence</Label><Input value={profile.residence ?? ""} onChange={(e) => setProfile({ ...profile, residence: e.target.value })} /></div>
          <div><Label>Room #</Label><Input value={profile.room_number ?? ""} onChange={(e) => setProfile({ ...profile, room_number: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Phone</Label><Input value={profile.phone ?? ""} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></div>
        </div>
        <Button onClick={save} disabled={saving}>Save changes</Button>
      </GlassCard>

      <GlassCard className="space-y-3">
        <h2 className="font-semibold">Password</h2>
        <div>
          <Label>New password</Label>
          <Input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} minLength={8} />
        </div>
        <Button variant="secondary" onClick={changePass}>Update password</Button>
      </GlassCard>
    </div>
  );
}
