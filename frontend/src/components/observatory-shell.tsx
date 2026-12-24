import { Link, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  AudioWaveform,
  Camera,
  Compass,
  GitMerge,
  LayoutDashboard,
  Menu,
  Moon,
  Radio,
  Sparkles,
  Sun,
  Upload,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useObservatory } from "@/context/observatory-context";
import { cn } from "@/lib/utils";

interface NavItem {
  to: "/" | "/audio" | "/vision" | "/discovery" | "/fusion" | "/ecology";
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

export function ObservatoryShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { stats, stations } = useObservatory();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [dark]);

  const navItems: NavItem[] = [
    { to: "/", label: "Overview", icon: LayoutDashboard },
    { to: "/audio", label: "Acoustic Analysis", icon: AudioWaveform },
    { to: "/vision", label: "Visual Analysis", icon: Camera },
    {
      to: "/discovery",
      label: "Unknown Discovery",
      icon: Sparkles,
      badge: stats.unknownPendingCount > 0 ? stats.unknownPendingCount : undefined,
    },
    { to: "/fusion", label: "Multimodal Intelligence", icon: GitMerge },
    { to: "/ecology", label: "Ecological Insights", icon: Compass },
  ];

  const SidebarNav = (
    <div className="flex h-full flex-col justify-between bg-sidebar text-sidebar-foreground">
      <div>
        <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight">VanaVerse</div>
            <div className="text-[11px] font-medium text-muted-foreground">
              Biodiversity Intelligence
            </div>
          </div>
        </div>

        <div className="px-3 py-4">
          <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Observatory Modules
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-xs"
                      : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <Badge
                      variant="secondary"
                      className="h-5 min-w-5 justify-center bg-novelty/20 px-1.5 text-[11px] font-semibold text-novelty"
                    >
                      {item.badge}
                    </Badge>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="border-t border-sidebar-border p-4">
        <div className="rounded-lg border border-sidebar-border bg-card/70 p-3">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="flex items-center gap-1.5 text-foreground">
              <Radio className="h-3.5 w-3.5 text-vision" />
              Sensor Network
            </span>
            <span className="tabular-nums text-muted-foreground">
              {stats.onlineStationsCount}/{stations.length} online
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-vision transition-all"
              style={{
                width: `${Math.round((stats.onlineStationsCount / stations.length) * 100)}%`,
              }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Western Ghats Grid</span>
            <span className="font-mono">48 kHz · 4K IR</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border lg:block">
        <div className="sticky top-0 h-screen">{SidebarNav}</div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon-sm" className="lg:hidden">
                  <Menu className="h-4 w-4" />
                  <span className="sr-only">Open navigation</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                {SidebarNav}
              </SheetContent>
            </Sheet>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {actions}
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setDark((d) => !d)}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
