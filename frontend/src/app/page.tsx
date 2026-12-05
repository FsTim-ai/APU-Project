import Link from "next/link";
import HireLanding from "@/components/home/HireLanding";
import { CreatorCta, HowItWorks } from "@/components/home/Sections";

export default function Home() {
  return (
    <div className="space-y-16 sm:space-y-20">
      <HireLanding />
      <HowItWorks />
      <p className="text-center text-sm text-muted">Looking for a ready-made agent instead?{" "}
        <Link href="/agents" className="font-semibold text-primary hover:underline">Browse the marketplace</Link></p>
      <CreatorCta />
    </div>
  );
}
