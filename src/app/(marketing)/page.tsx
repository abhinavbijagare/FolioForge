import { Hero } from "@/components/marketing/hero";
import { TemplateGallery } from "@/components/marketing/template-gallery";
import { Faq, Features, FinalCta, HowItWorks, ReadmeShowcase, ResumeAndCustomize } from "@/components/marketing/sections";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <Features />
      <TemplateGallery />
      <ReadmeShowcase />
      <ResumeAndCustomize />
      <Faq />
      <FinalCta />
    </>
  );
}
