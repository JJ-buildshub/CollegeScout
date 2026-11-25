"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { HelpCircle, Pencil, Rocket, Shield, Target } from "lucide-react";
import { colleges, displayedAdmitRate, getCollegeById } from "@/lib/colleges";
import { evaluateCollegeFit, personalizeForAudience, validSatScore } from "@/lib/gpa";
import { US_STATES, stateName } from "@/lib/states";
import { INTEREST_TAXONOMY } from "@/lib/interests";
import type { FitCategory, FitResult } from "@/lib/types";
import { computeGpaSummary, updateProfile, useProfile } from "@/lib/profile";
import { listEntries, useCollegeList } from "@/lib/collegeList";
import FitCollegeCard from "@/components/FitCollegeCard";
import FitResultsList from "@/components/FitResultsList";
import SchoolStatusBadge from "@/components/SchoolStatusBadge";
import MyFitFlow, { type FlowStep } from "@/components/MyFitFlow";

function sortByAdmitRateThenName(a: FitResult, b: FitResult): number {
  const diff = displayedAdmitRate(b.college).value - displayedAdmitRate(a.college).value;
  if (diff !== 0) return diff;
  return a.college.name.localeCompare(b.college.name);
}

function distanceFromRange(r: FitResult): number {
  if (r.rangeLow !== null && r.rangeHigh !== null) {
    if (r.studentGpaUsed < r.rangeLow) return r.rangeLow - r.studentGpaUsed;
    if (r.studentGpaUsed > r.rangeHigh) return r.studentGpaUsed - r.rangeHigh;
    return 0;
  }
  if (r.sat) {
    const points = r.sat.score < r.sat.low ? r.sat.low - r.sat.score : r.sat.score > r.sat.high ? r.sat.score - r.sat.high : 0;
    return points * 0.0025;
  }
  return Infinity;
}

function sortByRangeDistanceThenName(a: FitResult, b: FitResult): number {
  const diff = distanceFromRange(a) - distanceFromRange(b);
  if (diff !== 0) return diff;
  return a.college.name.localeCompare(b.college.name);
}

const GROUP_ORDER: FitCategory[] = ["Safety", "Target", "Reach", "Unrated"];

// Display labels only — the underlying FitCategory values ("Safety"/"Target"/
// "Reach"/"Unrated") stay as-is since lib/gpa.ts's classification logic keys
// off them.
const BUCKET_META: Record<FitCategory, { label: string; short: string; icon: typeof Shield; description: string; accent: string }> = {
  Safety: {
    label: "Likely for You",
    icon: Shield,
    description: "Schools where your GPA (and SAT score, if you entered one) is at or above the middle of the typical admitted range, at a broad enough admit rate that admission would be unlikely to surprise you.",
    accent: "border-emerald-200 bg-emerald-50/50",
    short: "Likely",
  },
  Target: {
    label: "Target for You",
    icon: Target,
    description: "Schools where your GPA fits the typical admitted range, or where a low admit rate still keeps admission realistically competitive.",
    accent: "border-amber-200 bg-amber-50/50",
    short: "Target",
  },
  Reach: {
    label: "Reach for You",
    icon: Rocket,
    description: "Schools where your GPA is below range, or where a low admit rate makes admission uncertain regardless of GPA.",
    accent: "border-rose-200 bg-rose-50/50",
    short: "Reach",
  },
  Unrated: {
    label: "Not enough data to estimate",
    icon: HelpCircle,
    description: "Schools that don't publish a GPA range and don't have a usable admit-rate estimate either.",
    accent: "border-slate-200 bg-slate-50/50",
    short: "Not enough data",
  },
};

function MatcherContent() {
  const searchParams = useSearchParams();
  const { profile } = useProfile();
  const { state: collegeListState } = useCollegeList();

  const scrollTarget = searchParams.get("college");
  // Nothing below renders until mounted: the profile lives in localStorage, so the server can't
  // know which step (or results) to show, and a returning visitor shouldn't see step 1 flash first.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Only handles the "Your Schools" full-card case (id "fit-saved-<id>"); a target that instead
  // lives in one of the Reach/Target/Likely buckets is scrolled to and expanded by
  // FitResultsList itself, which owns the plain "fit-<id>" ids there.
  useEffect(() => {
    if (!scrollTarget || !mounted) return;
    const el = document.getElementById(`fit-saved-${scrollTarget}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-2", "ring-gold-500");
      setTimeout(() => el.classList.remove("ring-2", "ring-gold-500"), 2500);
    }
  }, [scrollTarget, mounted]);

  const gpaSummary = useMemo(() => computeGpaSummary(profile), [profile]);
  const hasUsableGpa = gpaSummary.cumulativeUnweighted !== null;

  // Non-UC schools only: compared against unweighted GPA, same as always.
  const unweightedGpa = gpaSummary.cumulativeUnweighted ?? 0;

  const interestFieldIds = profile.undecided ? [] : profile.interests.map((i) => i.fieldId);

  // A temporary "compare as another state" scenario always wins over the saved home state
  // when set — see the Step 2 control below and lib/profile.ts's note on residencyScenario.
  const effectiveHomeState = profile.residencyScenario ?? profile.homeState;

  const fitResults = useMemo(() => {
    if (!hasUsableGpa) return [];
    const results: FitResult[] = [];
    for (const college of colleges) {
      // UC schools ignore unweightedGpa and satScore entirely (see evaluateUcFit in
      // lib/gpa.ts) — only ucCappedGpaSelfReported (or null, for a Limited-data estimate)
      // ever affects a UC result.
      const fit = evaluateCollegeFit(
        college,
        profile.ucCappedGpaSelfReported,
        unweightedGpa,
        undefined,
        effectiveHomeState,
        profile.satScore ?? undefined
      );
      if (fit) results.push(fit);
    }
    return results;
  }, [hasUsableGpa, unweightedGpa, effectiveHomeState, profile.satScore, profile.ucCappedGpaSelfReported]);

  const fitById = useMemo(() => new Map(fitResults.map((r) => [r.college.id, r])), [fitResults]);

  const savedEntries = listEntries(collegeListState).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  const residencyStatusText = profile.residencyScenario
    ? `Comparing as if you lived in ${stateName(profile.residencyScenario) ?? profile.residencyScenario} — a temporary scenario. Your saved home state (${
        profile.homeState ? stateName(profile.homeState) ?? profile.homeState : "not set"
      }) is unchanged.`
    : profile.homeState
      ? `Using your ${stateName(profile.homeState) ?? profile.homeState} residency — in-state rates for ${
          stateName(profile.homeState) ?? profile.homeState
        } schools, out-of-state elsewhere.`
      : "Showing overall admit rates for every school.";

  const buckets: Record<FitCategory, FitResult[]> = {
    Safety: fitResults.filter((r) => r.category === "Safety").sort(sortByRangeDistanceThenName),
    Target: fitResults.filter((r) => r.category === "Target").sort(sortByRangeDistanceThenName),
    Reach: fitResults.filter((r) => r.category === "Reach").sort(sortByRangeDistanceThenName),
    Unrated: fitResults.filter((r) => r.category === "Unrated").sort(sortByAdmitRateThenName),
  };

  // The step is view state only — every answer is already saved to the profile as it changes.
  // Until someone moves through the flow on this visit: a profile with a GPA opens on results,
  // one with a grade but no GPA picks up at the grades step, and anyone else starts at the top.
  const [chosenView, setChosenView] = useState<FlowStep | "results" | null>(null);
  const view: FlowStep | "results" = chosenView ?? (hasUsableGpa ? "results" : profile.grade !== null ? 5 : 1);
  const goTo = (next: FlowStep | "results") => {
    setChosenView(next);
    window.scrollTo({ top: 0 });
  };

  const forStudent = profile.planningFor === "student";
  const homeName = profile.homeState ? stateName(profile.homeState) ?? profile.homeState : null;
  const scenarioName = profile.residencyScenario ? stateName(profile.residencyScenario) ?? profile.residencyScenario : null;

  const interestText = profile.undecided
    ? "Not sure yet"
    : profile.interests
        .map((i) => INTEREST_TAXONOMY.find((f) => f.id === i.fieldId)?.label)
        .filter(Boolean)
        .join(", ") || "None picked";

  const gpaText = hasUsableGpa
    ? [
        `${gpaSummary.cumulativeUnweighted?.toFixed(2)} unweighted`,
        profile.satScore !== null && validSatScore(profile.satScore) ? `SAT ${profile.satScore}` : null,
        profile.ucCappedGpaSelfReported !== null ? `UC capped ${profile.ucCappedGpaSelfReported.toFixed(2)}` : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "Not entered";

  const answers: { step: FlowStep; label: string; value: string }[] = [
    { step: 1, label: "Planning for", value: forStudent ? "My student" : "Myself" },
    { step: 2, label: "Grade", value: profile.grade ? `${profile.grade}th grade` : "Not set" },
    { step: 3, label: "Home state", value: homeName ?? "Not set — overall admit rates" },
    { step: 4, label: "Interests", value: interestText },
    { step: 5, label: "GPA", value: gpaText },
  ];

  if (!mounted) return null;

  const rail = (
    <aside aria-label="Your answers" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card lg:sticky lg:top-20">
      <h2 className="text-base font-bold text-navy-900">Your answers</h2>
      <dl className="mt-1 divide-y divide-slate-100">
        {answers.map((a) => (
          <div key={a.step} className="flex items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <dt className="text-sm text-slate-500">{a.label}</dt>
              <dd className="mt-0.5 text-[15px] font-semibold text-navy-900">{a.value}</dd>
            </div>
            {view !== a.step && (
              <button
                type="button"
                onClick={() => goTo(a.step)}
                aria-label={`Edit ${a.label.toLowerCase()}`}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full px-2.5 text-sm font-semibold text-navy-900 hover:bg-sand-100"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
            )}
          </div>
        ))}
      </dl>
      {view !== "results" && hasUsableGpa && (
        <button
          type="button"
          onClick={() => goTo("results")}
          className="mt-3 min-h-[44px] w-full rounded-full border-2 border-navy-900 px-4 text-sm font-bold text-navy-900 hover:bg-sand-100"
        >
          See my fit
        </button>
      )}
    </aside>
  );

  const visibleBuckets = GROUP_ORDER.filter((c) => c !== "Unrated" || buckets.Unrated.length > 0);

  const results = (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-gold-600">Your work · My Fit</p>
        <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-navy-900 sm:text-[44px]">
          {forStudent ? "Here's where your student stands." : "Here's where you stand."}
        </h1>
        {hasUsableGpa && (
          <p className="text-base text-slate-600 sm:text-lg">
            {gpaSummary.cumulativeUnweighted?.toFixed(2)} GPA ·{" "}
            {scenarioName ? `compared as a ${scenarioName} resident` : homeName ? `${homeName} resident` : "overall admit rates"} ·{" "}
            {fitResults.length} schools
          </p>
        )}
        <button
          type="button"
          onClick={() => goTo(1)}
          className="min-h-[44px] text-sm font-semibold text-navy-900 underline underline-offset-2 lg:hidden"
        >
          Edit answers
        </button>
      </header>

      {!hasUsableGpa ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-base text-slate-600">Add at least one year of unweighted GPA to see likely, target and reach schools.</p>
          <button
            type="button"
            onClick={() => goTo(profile.grade === null ? 2 : 5)}
            className="mt-5 inline-flex min-h-[52px] items-center rounded-full bg-gold-400 px-7 text-base font-bold text-navy-950 hover:bg-gold-300"
          >
            Add grades
          </button>
        </div>
      ) : (
        <>
          <div className={`grid gap-2 sm:gap-3 ${visibleBuckets.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
            {visibleBuckets.map((category) => {
              const { short, icon: Icon, accent } = BUCKET_META[category];
              return (
                <a
                  key={category}
                  href={`#bucket-${category}`}
                  className={`flex flex-col gap-1 rounded-2xl border p-3.5 transition-shadow hover:shadow-cardHover sm:p-5 ${accent}`}
                >
                  <span className="flex items-center gap-2 text-[15px] font-bold text-navy-900">
                    <Icon className="h-4 w-4" /> {short}
                  </span>
                  <span className="font-display text-3xl font-extrabold leading-none text-navy-900 sm:text-4xl">{buckets[category].length}</span>
                </a>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-sand-100 px-5 py-4">
            <label htmlFor="compare-state" className="font-semibold text-navy-900">
              Compare as another state
            </label>
            <select
              id="compare-state"
              value={profile.residencyScenario ?? ""}
              onChange={(e) => updateProfile({ residencyScenario: e.target.value || null })}
              className="min-h-[44px] rounded-xl border-2 border-slate-200 bg-white px-3 text-[15px] text-navy-900 outline-none focus:border-navy-900"
            >
              <option value="">{homeName ? `${homeName} (saved home state)` : "Overall admit rates"}</option>
              {US_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
            {profile.residencyScenario && (
              <button
                type="button"
                onClick={() => updateProfile({ residencyScenario: null })}
                className="min-h-[44px] text-sm font-semibold text-navy-900 underline underline-offset-2 hover:text-navy-700"
              >
                Clear
              </button>
            )}
            <p className="w-full text-sm text-slate-500">{residencyStatusText}</p>
          </div>

          {savedEntries.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-navy-900">Your schools</h2>
              <p className="mt-1 text-sm text-slate-500">Every school you&apos;ve saved or applied to.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {savedEntries.map((entry) => {
                  const fit = fitById.get(entry.collegeId);
                  const college = getCollegeById(entry.collegeId);
                  if (fit) {
                    return (
                      <FitCollegeCard
                        key={entry.collegeId}
                        id={`fit-saved-${entry.collegeId}`}
                        result={fit}
                        planningFor={profile.planningFor}
                        interestFieldIds={interestFieldIds}
                      />
                    );
                  }
                  if (!college) return null;
                  return (
                    <div key={entry.collegeId} id={`fit-saved-${entry.collegeId}`} className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
                      <h3 className="text-sm font-extrabold text-navy-900">{college.name}</h3>
                      <p className="text-sm text-slate-500">{college.location}</p>
                      <div className="mt-3">
                        <SchoolStatusBadge status={entry.status} round={entry.round} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {GROUP_ORDER.map((category) => {
            const { label, icon: Icon, description, accent } = BUCKET_META[category];
            const bucketResults = buckets[category];
            if (category === "Unrated" && bucketResults.length === 0) return null;
            return (
              <section key={category} id={`bucket-${category}`} className={`scroll-mt-24 rounded-2xl border p-5 ${accent}`}>
                <div className="flex items-center gap-2">
                  <Icon className="h-5 w-5 text-navy-900" />
                  <h2 className="text-xl font-bold text-navy-900">{label}</h2>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-sm font-bold text-navy-900 shadow-card">{bucketResults.length}</span>
                </div>
                <p className="mt-1 text-sm text-slate-500">{personalizeForAudience(description, profile.planningFor)}</p>

                {bucketResults.length > 0 ? (
                  <FitResultsList
                    results={bucketResults}
                    planningFor={profile.planningFor}
                    interestFieldIds={interestFieldIds}
                    scrollTarget={scrollTarget}
                  />
                ) : (
                  <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white/60 py-8 text-center text-sm text-slate-500">
                    No schools land here with this GPA.
                  </div>
                )}
              </section>
            );
          })}
        </>
      )}
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      <div className="min-w-0">
        {view === "results" ? (
          results
        ) : (
          <MyFitFlow profile={profile} step={view} hasUsableGpa={hasUsableGpa} onStep={goTo} onFinish={() => goTo("results")} />
        )}
      </div>
      {rail}
    </div>
  );
}


export default function MatcherPage() {
  return (
    <Suspense fallback={null}>
      <MatcherContent />
    </Suspense>
  );
}
