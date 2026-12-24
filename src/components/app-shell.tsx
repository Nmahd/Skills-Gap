"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Layers,
  Target,
  Flame,
  FolderGit2,
  LogOut,
  Menu,
  X,
  Check,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SkillGapLogo } from "@/components/skillgap-logo";
import { cn } from "@/lib/utils";

export interface SidebarStats {
  skillsCount: number;
  rolesCount: number;
  completedDays: number;
  totalDays: number;
  projectsCount: number;
  shippedProjects: number;
  avgMatch: number;
}

interface AppShellProps {
  userEmail: string | null;
  stats: SidebarStats;
  children: React.ReactNode;
}

export function AppShell({ userEmail, stats, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth");
    router.refresh();
  }

  const journeyItems = [
    {
      step: 1,
      href: "/skills",
      label: "Skills",
      icon: Layers,
      done: stats.skillsCount > 0,
      badge: `${stats.skillsCount}`,
      isActive: pathname === "/skills",
    },
    {
      step: 2,
      href: "/roles",
      label: "Target Roles",
      icon: Target,
      done: stats.rolesCount > 0,
      badge: `${stats.rolesCount}`,
      isActive: pathname === "/roles" || pathname.startsWith("/jds/"),
    },
    {
      step: 3,
      href: "/sprints",
      label: "Active Sprint",
      icon: Flame,
      done: stats.totalDays > 0 && stats.completedDays === stats.totalDays,
      badge:
        stats.totalDays > 0
          ? `${stats.completedDays}/${stats.totalDays}`
          : "0/7",
      isActive: pathname === "/sprints",
    },
    {
      step: 4,
      href: "/projects",
      label: "Proof Portfolio",
      icon: FolderGit2,
      done: stats.shippedProjects > 0,
      badge: `${stats.projectsCount}`,
      isActive: pathname === "/projects",
    },
  ];

  const overviewActive = pathname === "/dashboard";

  function renderNavContent(onNavigate?: () => void) {
    return (
      <>
        {/* Overview */}
        <div className="px-3 pt-3">
          <p className="mb-1.5 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#71717A]">
            Home
          </p>
          <Link
            href="/dashboard"
            onClick={onNavigate}
            className={cn(
              "flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-all",
              overviewActive
                ? "bg-[#111827] text-[#FFFFFF] shadow-xs"
                : "text-[#52525B] hover:bg-[#FAF9F6] hover:text-[#111827]"
            )}
          >
            <span className="flex items-center gap-2.5">
              <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} />
              Overview
            </span>
            {stats.avgMatch > 0 && (
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                  overviewActive
                    ? "bg-[#FFFFFF]/15 text-[#FFFFFF]"
                    : "bg-[#F0FDFA] text-[#0F766E]"
                )}
              >
                {stats.avgMatch}%
              </span>
            )}
          </Link>
        </div>

        {/* Step-by-Step Journey */}
        <div className="mt-5 px-3">
          <p className="mb-1.5 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#71717A]">
            Your Journey
          </p>
          <nav className="space-y-1">
            {journeyItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "group flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-all",
                    item.isActive
                      ? "bg-[#FAF9F6] text-[#111827] ring-1 ring-[#E4E4E7]"
                      : "text-[#52525B] hover:bg-[#FAF9F6] hover:text-[#111827]"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-semibold transition-colors",
                        item.done
                          ? "bg-[#0F766E] text-[#FFFFFF]"
                          : item.isActive
                          ? "bg-[#111827] text-[#FFFFFF]"
                          : "border border-[#D4D4D8] bg-[#FFFFFF] text-[#71717A] group-hover:border-[#111827] group-hover:text-[#111827]"
                      )}
                    >
                      {item.done ? (
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      ) : (
                        item.step
                      )}
                    </span>
                    <Icon className="h-3.5 w-3.5 shrink-0 opacity-75" strokeWidth={1.75} />
                    <span>{item.label}</span>
                  </span>

                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium",
                      item.isActive
                        ? "bg-[#FFFFFF] text-[#111827] ring-1 ring-[#E4E4E7]"
                        : "bg-[#F4F4F5] text-[#52525B]"
                    )}
                  >
                    {item.badge}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      </>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] text-[#111827]">
      {/* Desktop Left Navigation Sidebar (256px) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E4E4E7] bg-[#FFFFFF] lg:flex">
        <div className="flex h-16 items-center border-b border-[#E4E4E7] px-5">
          <Link href="/dashboard" aria-label="SkillGap Dashboard">
            <SkillGapLogo size="sm" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavContent()}</div>

        {/* Readiness Mini-Meter */}
        <div className="mx-3 mb-3 rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#111827]">Role Readiness</span>
            <span className="font-mono font-semibold text-[#0F766E]">
              {stats.avgMatch}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4E4E7]">
            <div
              className="h-full rounded-full bg-[#0F766E] transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(4, stats.avgMatch))}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-[#71717A]">
            {stats.totalDays > 0
              ? `${stats.completedDays}/${stats.totalDays} sprint days done`
              : "Ship a 7-day sprint to boost"}
          </p>
        </div>

        <div className="border-t border-[#E4E4E7] p-4">
          {userEmail && (
            <p className="mb-2.5 truncate font-mono text-xs text-[#52525B]">
              {userEmail}
            </p>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#52525B] transition-colors hover:border-[#111827] hover:text-[#111827] disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar & Drawer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-[#E4E4E7] bg-[#FFFFFF] px-4 lg:hidden">
          <Link href="/dashboard" aria-label="SkillGap Dashboard">
            <SkillGapLogo size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation"
            className="rounded-md border border-[#E4E4E7] p-1.5 text-[#111827]"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </header>

        {mobileOpen && (
          <div className="border-b border-[#E4E4E7] bg-[#FFFFFF] pb-3 lg:hidden">
            {renderNavContent(() => setMobileOpen(false))}
            <div className="mx-3 mt-3 flex items-center justify-between border-t border-[#E4E4E7] pt-3">
              <span className="truncate font-mono text-xs text-[#52525B]">
                {userEmail}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="rounded-md border border-[#E4E4E7] px-2.5 py-1 text-xs font-medium text-[#111827]"
              >
                Sign out
              </button>
            </div>
          </div>
        )}

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
