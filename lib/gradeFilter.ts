"use client";

import { createLocalStore } from "./store";
import { useProfile } from "./profile";
import type { Grade } from "./types";

/**
 * The "Your grade now" filter shared by Scholarships, Internships & Programs and the deadlines page,
 * so a grade picked on one page is still picked after following a link to another. Until the
 * student picks one here, it starts from the grade in their profile. Choosing "All" is kept as a
 * choice of its own, so it isn't replaced by the profile grade on the next page.
 */
type GradeFilterState = { grade: Grade | "all" | null };

const VALID: ReadonlyArray<Grade | "all"> = [9, 10, 11, 12, "all"];

const store = createLocalStore<GradeFilterState>("collegescout:grade-filter", { grade: null }, 1, (raw) => {
  const grade = (raw as GradeFilterState | null)?.grade;
  return { grade: VALID.includes(grade as Grade | "all") ? (grade as Grade | "all") : null };
});

/** The grade to filter by (null means every grade) and a setter that every page shares. */
export function useGradeFilter(): [Grade | null, (grade: Grade | null) => void] {
  const [state, setState] = store.useStore();
  const { profile } = useProfile();
  const chosen = state.grade ?? profile.grade ?? "all";
  return [chosen === "all" ? null : chosen, (grade) => setState({ grade: grade ?? "all" })];
}

/** Forgets the picked grade. Part of "Reset my data." */
export function resetGradeFilter() {
  store.reset();
}
