import type { Metadata } from "next";
import Script from "next/script";
import { Inter, IBM_Plex_Mono } from "next/font/google";
import { links } from "@/lib/config";
import "./globals.css";

// Headings and body both use Inter now (a clean, plain sans — no more
// condensed display face) — two separate font instances so Tailwind's
// font-heading / font-body classes can pick different weights of the
// same family via their own CSS variables.
const interHeading = Inter({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-heading",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

const siteUrl = "https://precisionhq.io";
const title = "Precision HQ | Trading Education for Gold and FX";
const description =
  "Precision HQ teaches a high to low trading method across Daily, 4H and 15M timeframes on XAUUSD, GBPUSD and EURUSD. Free Telegram community, paid membership and 1:1 mentorship with Jack.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  appleWebApp: {
    title: "Precision HQ",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title,
    description,
    url: siteUrl,
    siteName: "Precision HQ",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og-image.png"],
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: "Precision HQ",
  url: siteUrl,
  logo: `${siteUrl}/og-image.png`,
  description,
  sameAs: [links.instagram, links.tiktok, links.joinFree],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${interHeading.variable} ${inter.variable} ${ibmPlexMono.variable}`}
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        {children}
        <Script
          async
          src="https://plausible.io/js/pa-IxRVjlVPafBtZl75Ba9yu.js"
          strategy="afterInteractive"
        />
        <Script id="plausible-queue" strategy="beforeInteractive">
          {`window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};
  plausible.init()`}
        </Script>
      </body>
    </html>
  );
}
