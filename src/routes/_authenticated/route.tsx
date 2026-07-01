import { createFileRoute, Outlet, redirect, useNavigate, Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { BrandLockup } from "@/components/brand-logo";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard, Inbox, AlertOctagon, Megaphone, Users, Bot, Settings, LogOut, Sun, Moon, Bell, Wrench,
} from "lucide-react";

const items = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Messages", url: "/messages", icon: Inbox },
  { title: "Complaints", url: "/complaints", icon: Wrench },
  { title: "Residence Updates", url: "/updates", icon: Megaphone },
  { title: "Emergency", url: "/emergency", icon: AlertOctagon },
  { title: "Members", url: "/members", icon: Users },
  { title: "AI Assistant", url: "/assistant", icon: Bot },
  { title: "Settings", url: "/settings", icon: Settings },
] as const;

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    const user = data.user ?? ({ id: "guest", email: "guest@demo" } as any);
    return { user };
  },
  component: AuthedLayout,
});

function AuthedLayout() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [displayName, setDisplayName] = useState<string>(user.email ?? "");

  useEffect(() => {
    let ok = true;
    supabase.from("profiles").select("name,surname").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (!ok || !data) return;
      const n = [data.name, data.surname].filter(Boolean).join(" ").trim();
      if (n) setDisplayName(n);
    });
    return () => { ok = false; };
  }, [user.id]);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <Sidebar collapsible="icon">
          <SidebarHeader className="p-3">
            <BrandLockup />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((item) => {
                    const active = pathname === item.url || pathname.startsWith(item.url + "/");
                    return (
                      <SidebarMenuItem key={item.url}>
                        <SidebarMenuButton asChild isActive={active}>
                          <Link to={item.url} className="flex items-center gap-2">
                            <item.icon className="h-4 w-4" />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-3">
            <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start">
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </SidebarFooter>
        </Sidebar>

        <div className="flex flex-1 flex-col">
          <header className="glass sticky top-0 z-30 flex h-14 items-center justify-between border-b px-3">
            <div className="flex items-center gap-2">
              <SidebarTrigger />
              <div className="hidden text-sm text-muted-foreground sm:block">
                Welcome, <span className="font-medium text-foreground">{displayName || "student"}</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {user.id === "guest" && (
                <Button variant="outline" size="sm" asChild>
                  <Link to="/auth">Sign in</Link>
                </Button>
              )}
              <Button variant="ghost" size="icon" aria-label="Notifications"><Bell className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
