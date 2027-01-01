import { Nav } from "@/components/Nav";
import { VideoHero } from "@/components/preview/VideoHero";
import { CoreInstruments } from "@/components/CoreInstruments";
import { Problem } from "@/components/Problem";
import { Method } from "@/components/Method";
import { Testimonials } from "@/components/Testimonials";
import { FAQ } from "@/components/FAQ";
import { FinalCTA } from "@/components/FinalCTA";
import { Footer } from "@/components/Footer";
import { ScrollNudge } from "@/components/ScrollNudge";

// Credibility (the funded account pass certificates) is disabled for now,
// per Jack's request — not deleted, just not rendered, so it's a one-line
// re-add later. Re-import and drop <Credibility /> back in below Method
// when he wants it back.

// Offers (the free/VIP/Elite pricing section) is disabled for now, per
// Jack's request - not deleted, just not rendered. The hero's "Get Free
// Trade Ideas" button is the only join-free CTA now.

// Indicator (the Precision Sniper homepage section) is disabled for now,
// per Jack's request - not deleted, just not rendered. Members with
// access still reach it through its own tile on /dashboard.

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <VideoHero embedded />
        <CoreInstruments />
        <Testimonials />
        <Problem />
        <Method />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
      <ScrollNudge />
    </>
  );
}
