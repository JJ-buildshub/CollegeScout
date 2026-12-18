import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

import HomeDiscover from "@/components/home/HomeDiscover";
import PriceComparison from "@/components/home/PriceComparison";
import HomeDueSoon from "@/components/HomeDueSoon";

/**
 * In the order a student uses them:
 *
 *   1 hero: "Find colleges for" + split-flap board + interest picker
 *   2 four schools for those interests, hardest to easiest to get into
 *   3 listed price vs. what aided families paid, for any two schools
 *   4 upcoming deadlines
 */
export default function HomePage() {
  return (
    <div>
      <HomeDiscover />
      <div className="mt-10 sm:mt-14">
        <PriceComparison />
      </div>
      <div className="mt-10 sm:mt-14">
        <HomeDueSoon />
      </div>
      <p className="mt-10 text-center text-sm text-slate-500 sm:mt-14">
        Every fact links to the page it came from.{" "}
        <Link href="/about-data" className="py-3.5 font-semibold text-navy-900 underline underline-offset-2 hover:text-gold-600">
          About CollegeScout
        </Link>
      </p>
    </div>
  );
}
