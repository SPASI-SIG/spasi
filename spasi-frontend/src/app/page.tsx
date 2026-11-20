import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { CurvedTextRibbon } from "@/components/landing/CurvedTextRibbon";
import { BentoFeatures } from "@/components/landing/BentoFeatures";
import { WorkflowSection } from "@/components/landing/WorkflowSection";
import { SectorShowcase } from "@/components/landing/SectorShowcase";
import { FaqSection } from "@/components/landing/FaqSection";
import { Footer } from "@/components/landing/Footer";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 selection:bg-accent-soft selection:text-accent-hover">
      <Navbar />

      <main id="main-content" className="flex-1">
        <HeroSection />
        <CurvedTextRibbon className="bg-slate-50" />
        <BentoFeatures />
        <WorkflowSection />
        <SectorShowcase />
        <FaqSection />
      </main>

      <Footer />
    </div>
  );
}
