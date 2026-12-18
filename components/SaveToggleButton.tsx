"use client";

import { Bookmark } from "lucide-react";
import clsx from "clsx";
import { toggleSaved, useCollegeList } from "@/lib/collegeList";

export default function SaveToggleButton({
  collegeId,
  className,
  size = "sm",
}: {
  collegeId: string;
  className?: string;
  /** "lg" is a 44px tap target, for places a phone user taps it directly. */
  size?: "sm" | "lg";
}) {
  const { state } = useCollegeList();
  const saved = state.entries[collegeId] !== undefined;

  return (
    <button
      type="button"
      aria-label={saved ? "Remove from my list" : "Save this school"}
      title={saved ? "Remove from my list" : "Save this school"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSaved(collegeId);
      }}
      className={clsx(
        "flex shrink-0 items-center justify-center rounded-full transition-colors duration-150",
        size === "lg" ? "h-11 w-11" : "h-6 w-6",
        saved
          ? "bg-gold-500 text-navy-950"
          : size === "lg"
            ? "bg-white text-navy-900 hover:bg-sand-100"
            : "bg-slate-100 text-slate-400 hover:bg-slate-200",
        className
      )}
    >
      <Bookmark className={size === "lg" ? "h-5 w-5" : "h-3.5 w-3.5"} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
