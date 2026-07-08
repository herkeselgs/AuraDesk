import { LandingNav } from "@/components/landing/LandingNav";
import { Hero } from "@/components/landing/Hero";
import { FeatureGrid } from "@/components/landing/FeatureGrid";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { CtaFooter } from "@/components/landing/CtaFooter";

export default function HomePage() {
  return (
    <main className="relative">
      <LandingNav />
      <Hero />
      <HowItWorks />
      <FeatureGrid />
      <CtaFooter />
    </main>
  );
}
