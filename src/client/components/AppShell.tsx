import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  type LucideIcon,
  Menu,
  Plane,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { cn } from "../libs/cn.ts";
import { roleLabels } from "../libs/labels.ts";
import { useProfile } from "../libs/ProfileContext.tsx";
import { RoleBadge } from "./ui/Badge.tsx";
import { Button } from "./ui/Button.tsx";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  managerOnly?: boolean;
}

const navItems: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/issues", label: "Issues", icon: ClipboardList },
  { to: "/aircraft", label: "Aircraft", icon: Plane },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/people", label: "People", icon: Users, managerOnly: true },
  { to: "/profile", label: "Profile", icon: UserCircle },
];

export function AppShell() {
  const { profile, actingRole, isServiceManager } = useProfile();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setDrawerOpen(false), [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const visibleItems = navItems.filter((item) => !item.managerOnly || isServiceManager);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-blue-700 focus:shadow"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden"
            aria-label="Open navigation"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
            icon={<Menu className="size-5" aria-hidden="true" />}
          />
          <NavLink
            to="/"
            className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
              <Plane className="size-5 -rotate-45" aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-slate-900">
                Skyline Ops
              </span>
              <span className="hidden text-[11px] text-slate-500 sm:block">
                Aircraft maintenance
              </span>
            </span>
          </NavLink>
          <div className="ml-auto flex items-center gap-2.5">
            <div className="max-w-24 text-right sm:max-w-none">
              <p className="truncate text-xs font-semibold text-slate-800">{profile.person.name}</p>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Acting as {roleLabels[actingRole]}
              </p>
            </div>
            <RoleBadge role={actingRole} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1500px]">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 flex-col border-r border-slate-200 bg-white/70 px-3 py-4 lg:flex">
          <nav aria-label="Primary" className="flex flex-1 flex-col gap-1">
            {visibleItems.map((item) => <SidebarLink key={item.to} item={item} />)}
          </nav>
          <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Demo operator
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-800">{profile.person.name}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
              <RoleBadge role={actingRole} />
              <span className="whitespace-nowrap text-[11px] text-slate-500">
                Directory: {roleLabels[profile.person.role]}
              </span>
            </div>
          </div>
        </aside>

        <main id="main-content" className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6">
          <Outlet />
        </main>
      </div>

      {drawerOpen
        ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-slate-900/40"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white px-3 py-3 shadow-xl"
            >
              <div className="flex items-center justify-between px-1 pb-3">
                <span className="text-sm font-semibold text-slate-900">Navigation</span>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Close navigation"
                  onClick={() => setDrawerOpen(false)}
                  icon={<X className="size-4" aria-hidden="true" />}
                />
              </div>
              <nav aria-label="Mobile primary" className="flex flex-1 flex-col gap-1">
                {visibleItems.map((item) => <SidebarLink key={item.to} item={item} />)}
              </nav>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm font-semibold text-slate-800">{profile.person.name}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <RoleBadge role={actingRole} />
                  <span className="whitespace-nowrap text-[11px] text-slate-500">
                    Directory: {roleLabels[profile.person.role]}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )
        : null}
    </div>
  );
}

function SidebarLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end === true}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
          isActive
            ? "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
        )}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {item.label}
    </NavLink>
  );
}
