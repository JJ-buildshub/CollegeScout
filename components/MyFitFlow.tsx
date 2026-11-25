"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import clsx from "clsx";
import { validSatScore } from "@/lib/gpa";
import { US_STATES } from "@/lib/states";
import type { Grade } from "@/lib/types";
import {
  setUcCappedGpaSelfReported,
  setYearGpa,
  updateProfile,
  type StudentProfile,
} from "@/lib/profile";
import InterestPicker from "@/components/InterestPicker";
import GpaByYearForm from "@/components/GpaByYearForm";
import UcCappedGpaField from "@/components/UcCappedGpaField";
import AcademicCalibrator from "@/components/AcademicCalibrator";

export type FlowStep = 1 | 2 | 3 | 4 | 5;
export const FLOW_STEPS: FlowStep[] = [1, 2, 3, 4, 5];

const GRADES: Grade[] = [9, 10, 11, 12];

function OptionButton({
  selected,
  onClick,
  title,
  sub,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  sub?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={clsx(
        "flex min-h-[72px] flex-col justify-center gap-1 rounded-2xl border-2 px-5 py-4 text-left transition-colors",
        selected ? "border-navy-900 bg-navy-900 text-white" : "border-slate-200 bg-white text-navy-900 hover:border-navy-900"
      )}
    >
      <span className="flex items-center gap-2 text-lg font-bold">
        {selected && <Check className="h-5 w-5 shrink-0 text-gold-400" strokeWidth={3} />}
        {title}
      </span>
      {sub && <span className={clsx("text-[15px]", selected ? "text-gold-100" : "text-slate-500")}>{sub}</span>}
    </button>
  );
}

function StepHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-navy-900 sm:text-4xl">{title}</h1>
      {children && <p className="mt-2 text-base text-slate-500">{children}</p>}
    </div>
  );
}

/**
 * My Fit's five questions, one per screen. Every answer is written to the
 * profile the moment it changes (same store as before), so leaving halfway
 * keeps what was entered; the step itself is only view state.
 */
export default function MyFitFlow({
  profile,
  step,
  hasUsableGpa,
  onStep,
  onFinish,
}: {
  profile: StudentProfile;
  step: FlowStep;
  hasUsableGpa: boolean;
  onStep: (step: FlowStep) => void;
  onFinish: () => void;
}) {
  const forStudent = profile.planningFor === "student";
  const satInvalid = profile.satScore !== null && !validSatScore(profile.satScore);

  // Grade drives which GPA years step 5 asks for, so it's the one answer the
  // flow can't go past without. The last step needs at least one GPA.
  const canContinue = step === 2 ? profile.grade !== null : step === 5 ? hasUsableGpa : true;
  const nextHint =
    step === 2 && !canContinue
      ? "Pick a grade to continue."
      : step === 5 && !canContinue
        ? "Enter at least one year's GPA to see your fit."
        : null;

  const goNext = () => (step === 5 ? onFinish() : onStep((step + 1) as FlowStep));

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between text-sm text-slate-500">
          <span className="text-xs font-bold uppercase tracking-wide text-gold-600">My Fit</span>
          <span>
            Step {step} of {FLOW_STEPS.length}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
          {FLOW_STEPS.map((n) => (
            <div key={n} className={clsx("h-1.5 rounded-full", n <= step ? "bg-navy-900" : "bg-sand-200")} />
          ))}
        </div>
      </div>

      <section className="space-y-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-10">
        {step === 1 && (
          <>
            <StepHeading title="Who are you planning for?">Your answers stay in this browser.</StepHeading>
            <div className="grid gap-3 sm:grid-cols-2">
              <OptionButton
                selected={profile.planningFor === "self"}
                onClick={() => updateProfile({ planningFor: "self" })}
                title="Myself"
                sub="I'm in high school"
              />
              <OptionButton
                selected={profile.planningFor === "student"}
                onClick={() => updateProfile({ planningFor: "student" })}
                title="My student"
                sub="I'm a parent, counselor or mentor"
              />
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <StepHeading title={forStudent ? "What grade is your student in?" : "What grade are you in?"}>
              Next comes the GPA for each year so far.
            </StepHeading>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {GRADES.map((g) => (
                <OptionButton
                  key={g}
                  selected={profile.grade === g}
                  onClick={() => updateProfile({ grade: g })}
                  title={`${g}th grade`}
                />
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <StepHeading title={forStudent ? "Where does your student live?" : "Where do you live?"}>
              Public universities admit in-state students at different rates.
            </StepHeading>
            <div className="flex max-w-md flex-col gap-2">
              <label htmlFor="home-state" className="text-[15px] font-semibold text-navy-900">
                Home state
              </label>
              <select
                id="home-state"
                value={profile.homeState ?? ""}
                onChange={(e) => updateProfile({ homeState: e.target.value || null })}
                className="min-h-[52px] rounded-xl border-2 border-slate-200 bg-white px-4 text-base text-navy-900 outline-none focus:border-navy-900"
              >
                <option value="">Choose a state</option>
                {US_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  updateProfile({ homeState: null });
                  onStep(4);
                }}
                className="mt-1 min-h-[44px] self-start text-[15px] font-semibold text-navy-900 underline underline-offset-2 hover:text-navy-700"
              >
                Skip — use overall admit rates
              </button>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <StepHeading title={forStudent ? "What is your student into?" : "What are you into?"}>
              Pick up to 3. &ldquo;Not sure yet&rdquo; is a fine answer.
            </StepHeading>
            <InterestPicker
              interests={profile.interests}
              undecided={profile.undecided}
              onChange={({ interests, undecided }) => updateProfile({ interests, undecided })}
            />
          </>
        )}

        {step === 5 && (
          <>
            <StepHeading title="Grades so far">Unweighted GPA for each year, from the transcript.</StepHeading>
            {profile.grade === null ? (
              <p className="text-base text-slate-500">
                <button
                  type="button"
                  onClick={() => onStep(2)}
                  className="font-semibold text-navy-900 underline underline-offset-2"
                >
                  Pick a grade
                </button>{" "}
                first, so we know which years to ask for.
              </p>
            ) : (
              <GpaByYearForm profile={profile} onYearChange={(grade, entry) => setYearGpa(grade, entry)} />
            )}

            <div>
              <label htmlFor="sat" className="font-semibold text-navy-900">
                SAT score <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <input
                id="sat"
                type="number"
                inputMode="numeric"
                value={profile.satScore ?? ""}
                min={400}
                max={1600}
                step={10}
                placeholder="e.g. 1250"
                onChange={(e) => updateProfile({ satScore: e.target.value === "" ? null : parseInt(e.target.value, 10) })}
                className="mt-2 block w-36 rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 text-base text-navy-900 outline-none focus:border-navy-900"
              />
              {satInvalid && (
                <p className="mt-1.5 text-sm font-semibold text-rose-700">Enter a score from 400 to 1600. Until then it isn&apos;t used.</p>
              )}
            </div>

            <details className="group border-t border-slate-100 pt-5" open={profile.ucCappedGpaSelfReported !== null || undefined}>
              <summary className="min-h-[44px] cursor-pointer font-semibold text-navy-900">
                Applying to a University of California campus?
              </summary>
              <div className="mt-3 space-y-5">
                <UcCappedGpaField value={profile.ucCappedGpaSelfReported} onChange={(v) => setUcCappedGpaSelfReported(v)} />
                <AcademicCalibrator />
              </div>
            </details>
          </>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => onStep((step - 1) as FlowStep)}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full px-4 font-semibold text-navy-900 hover:bg-sand-100"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center justify-end gap-3">
            {nextHint && <span className="text-sm text-slate-500">{nextHint}</span>}
            <button
              type="button"
              onClick={goNext}
              disabled={!canContinue}
              className="inline-flex min-h-[52px] items-center gap-1.5 rounded-full bg-gold-400 px-7 text-base font-bold text-navy-950 hover:bg-gold-300 disabled:cursor-not-allowed disabled:bg-sand-200 disabled:text-slate-400"
            >
              {step === 5 ? "See my fit" : "Continue"} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
