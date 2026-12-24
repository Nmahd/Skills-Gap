"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Layers,
  FolderGit2,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SkillGapLogo } from "@/components/skillgap-logo";
import { cn } from "@/lib/utils";

interface AppShellProps {
  userEmail: string | null;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Command Center", icon: LayoutDashboard },
  { href: "/skills", label: "My Profile & Skills", icon: Layers },
  { href: "/projects", label: "Proof Portfolio", icon: FolderGit2 },
];

export function AppShell({ userEmail, children }: AppShellProps) {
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

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] text-[#111827]">
      {/* Desktop Left Navigation Sidebar (240px) */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[#E4E4E7] bg-[#FFFFFF] lg:flex">
        <div className="flex h-16 items-center border-b border-[#E4E4E7] px-5">
          <Link href="/dashboard" aria-label="SkillGap Dashboard">
            <SkillGapLogo size="sm" />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href === "/dashboard" && pathname.startsWith("/jds/"));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#FAF9F6] text-[#111827] ring-1 ring-[#E4E4E7]"
                    : "text-[#52525B] hover:bg-[#FAF9F6] hover:text-[#111827]"
                )}
              >
                <Icon className="h-4 w-4" strokeWidth={1.5} />
                {item.label}
              </Link>
            );
          })}
        </nav>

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
          <div className="border-b border-[#E4E4E7] bg-[#FFFFFF] p-3 lg:hidden">
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium",
                      active
                        ? "bg-[#FAF9F6] text-[#111827] ring-1 ring-[#E4E4E7]"
                        : "text-[#52525B]"
                    )}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.5} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-3 flex items-center justify-between border-t border-[#E4E4E7] pt-3">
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
