import type { Metadata } from "next";
import "./globals.css";

const origin = "https://georgema2011-dot.github.io";
const description = "Ma Shun Ngai George is a Singapore-based spatial and industrial designer working across interiors, products, services and inclusive experiences.";

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: "Ma Shun Ngai George - Spatial and Industrial Designer",
  description,
  alternates: { canonical: "/" },
  authors: [{ name: "Ma Shun Ngai George", url: origin }],
  creator: "Ma Shun Ngai George",
  publisher: "Ma Shun Ngai George",
  category: "Design portfolio",
  verification: { google: "IuylxL2o64qCTyz18frQQ431_S-cfZF4ltb401RuVjY" },
  keywords: ["spatial designer", "industrial designer", "interior design", "product design", "inclusive design", "Singapore designer", "design portfolio"],
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "Ma Shun Ngai George - Spatial and Industrial Designer",
    description,
    type: "website",
    url: "/",
    images: [{ url: "/og-portfolio.png", width: 1736, height: 909, alt: "Ma Shun Ngai George, spatial and industrial design portfolio" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ma Shun Ngai George - Spatial and Industrial Designer",
    description,
    images: ["/og-portfolio.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const person = {
    "@id": `${origin}/#person`,
    "@type": "Person",
    name: "Ma Shun Ngai George",
    url: origin,
    email: "mailto:georgema2011@gmail.com",
    jobTitle: "Spatial and Industrial Designer",
    homeLocation: { "@type": "Place", name: "Singapore" },
    description,
    image: `${origin}/og-portfolio.png`,
    knowsAbout: ["Spatial design", "Industrial design", "Inclusive design", "Service design"],
    sameAs: ["https://github.com/georgema2011-dot"],
  };
  const website = {
    "@id": `${origin}/#website`,
    "@type": "WebSite",
    name: "Ma Shun Ngai George — Design Portfolio",
    url: origin,
    description,
    inLanguage: "en",
    author: { "@id": `${origin}/#person` },
  };
  const structuredData = { "@context": "https://schema.org", "@graph": [person, website] };
  return <html lang="en"><body>{children}<div className="portfolio-download"><a href="/george-ma-portfolio.pdf" download="George-Ma-Portfolio.pdf">Download portfolio PDF <span>13.6 MB</span></a></div><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structuredData)}}/></body></html>;
}
