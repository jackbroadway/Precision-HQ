import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { UrgencyBanner } from "@/components/apply/UrgencyBanner";
import { ApplyGate } from "@/components/apply/ApplyGate";
import { ApplyHero } from "@/components/apply/ApplyHero";
import { MentorBio } from "@/components/apply/MentorBio";
import { MentorshipOverview } from "@/components/apply/MentorshipOverview";
import { CoveragePillars } from "@/components/apply/CoveragePillars";
import { ProcessSteps } from "@/components/apply/ProcessSteps";
import { ProofLink } from "@/components/apply/ProofLink";
import { StickyApplyBar } from "@/components/apply/StickyApplyBar";

export const metadata = {
  title: "1:1 Mentorship — Precision HQ",
  description:
    "Apply for Precision HQ's private 1:1 trading mentorship with Jack.",
};

// Netlify's build-time form parser scans the static HTML for a form with
// data-netlify, not the interactive wizard (which submits via fetch, never
// a real <form> POST). This has to render unconditionally regardless of
// sign-in state — ApplyGate normally shows nothing else but the login
// screen, so without this sitting outside the gate, the static export
// would never contain the form and Netlify would stop recognizing it.
const hiddenDetectionForm = (
  <form
    name="mentorship-application"
    data-netlify="true"
    netlify-honeypot="bot-field"
    hidden
  >
    <input type="hidden" name="form-name" value="mentorship-application" />
    <input name="bot-field" />
    <input name="strugglesConsistency" />
    <input name="blocker" />
    <input name="fullName" />
    <input name="email" />
    <input name="phone" />
    <input name="country" />
    <input name="experience" />
    <input name="readyToInvest" />
  </form>
);

export default function ApplyPage() {
  return (
    <>
      {hiddenDetectionForm}
      <ApplyGate>
        <UrgencyBanner />
        <Nav withBanner />
        <main>
          <ApplyHero />
          <MentorBio />
          <MentorshipOverview />
          <CoveragePillars />
          <ProcessSteps />
          <ProofLink />
        </main>
        <Footer />
        <StickyApplyBar />
      </ApplyGate>
    </>
  );
}
