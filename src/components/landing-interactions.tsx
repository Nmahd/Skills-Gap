"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { id: "how-it-works", label: "How it works" },
  { id: "workspace", label: "Workspace" },
  { id: "who-its-for", label: "Who it's for" },
  { id: "faq", label: "FAQ" },
] as const;

export function LandingNav() {
  const [activeId, setActiveId] = useState<string>("how-it-works");

  useEffect(() => {
    const sections = NAV_LINKS.map((link) =>
      document.getElementById(link.id)
    ).filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-25% 0px -55% 0px",
        threshold: [0.1, 0.35, 0.6],
      }
    );

    for (const section of sections) {
      observer.observe(section);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <nav
      aria-label="Primary sections"
      className="hidden items-center gap-8 text-sm font-medium md:flex"
    >
      {NAV_LINKS.map((link) => {
        const isActive = activeId === link.id;
        return (
          <a
            key={link.id}
            href={`#${link.id}`}
            onClick={() => setActiveId(link.id)}
            className={cn(
              "relative py-1 transition-colors duration-200",
              isActive
                ? "text-[#101828]"
                : "text-[#52525B] hover:text-[#101828]"
            )}
          >
            {link.label}
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-x-0 -bottom-0.5 h-0.5 origin-left rounded-full bg-[#C2410C] transition-transform duration-200 ease-out",
                isActive ? "scale-x-100" : "scale-x-0"
              )}
            />
          </a>
        );
      })}
    </nav>
  );
}

interface FaqItem {
  q: string;
  a: string;
}

export function LandingFaqAccordion({ items }: { items: readonly FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-2xl border border-[#E4E4E7] bg-[#FFFFFF]">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.q} className="transition-colors hover:bg-[#FAF9F6]/60">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 p-6 text-left"
            >
              <span className="text-base font-semibold text-[#101828]">
                {item.q}
              </span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-[#52525B] transition-transform duration-200 ease-out",
                  isOpen && "rotate-180 text-[#C2410C]"
                )}
                strokeWidth={1.75}
              />
            </button>
            <div
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-200 ease-out",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <p className="px-6 pb-6 text-sm leading-relaxed text-[#52525B]">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
