import { cn } from "@/lib/utils";

interface SkillGapLogoProps {
  className?: string;
  markOnly?: boolean;
  size?: "sm" | "md" | "lg";
}

export function SkillGapLogo({
  className,
  markOnly = false,
  size = "md",
}: SkillGapLogoProps) {
  const iconSize = size === "sm" ? 22 : size === "lg" ? 34 : 26;
  const textClass =
    size === "sm"
      ? "text-sm"
      : size === "lg"
      ? "text-2xl"
      : "text-lg";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Bottom-left Deep Navy square */}
        <rect x="2" y="23" width="10.5" height="10.5" fill="#101828" />
        {/* Center Burnt Terracotta bridge square */}
        <rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#C2410C" />
        {/* Top-right Deep Navy square */}
        <rect x="23" y="2" width="10.5" height="10.5" fill="#101828" />
      </svg>

      {!markOnly && (
        <span
          className={cn(
            "font-bold tracking-[-0.035em] text-[#101828]",
            textClass
          )}
        >
          SkillGap
        </span>
      )}
    </span>
  );
}
