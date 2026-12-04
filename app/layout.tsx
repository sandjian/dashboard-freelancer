import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
import "./globals.css";
import { DomPatch } from "@/components/dom-patch";

const urbanist = Urbanist({
  variable: "--font-urbanist",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://dashboard-freelancer-gray.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "AVALON — Intelligent Finance for Freelancers",
    template: "%s | AVALON",
  },
  description:
    "Dashboard financiero inteligente para freelancers: controla liquidez real, facturación, gastos, tarjetas, bancos y agenda operativa desde un solo lugar.",
  applicationName: "AVALON",
  keywords: [
    "dashboard financiero",
    "freelancer",
    "gestión financiera",
    "facturación",
    "control de gastos",
    "cash flow",
    "liquidez",
    "AVALON",
  ],
  authors: [{ name: "AVALON Finance" }],
  creator: "AVALON Finance",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    alternateLocale: ["en_US"],
    url: SITE_URL,
    siteName: "AVALON",
    title: "AVALON — Intelligent Finance for Freelancers",
    description:
      "Controla tu liquidez real, facturación, egresos, tarjetas y agenda operativa en un entorno financiero de precisión.",
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        secureUrl: `${SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "AVALON — Intelligent Finance for Freelancers Dashboard",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AVALON — Intelligent Finance for Freelancers",
    description:
      "Dashboard financiero inteligente para freelancers: liquidez, facturación, egresos, tarjetas y agenda en tiempo real.",
    images: [`${SITE_URL}/og-image.png`],
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "32x32" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  other: {
    google: "notranslate",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ecece9" },
    { media: "(prefers-color-scheme: dark)", color: "#09090a" },
  ],
  width: "device-width",
  initialScale: 1,
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');var d=document.documentElement;if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){d.classList.add('dark');d.dataset.theme='dark';}else{d.classList.remove('dark');d.dataset.theme='light';}d.dataset.palette='mono';}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      translate="no"
      className={`${urbanist.variable} notranslate`}
      data-palette="mono"
      suppressHydrationWarning
    >
      <head>
        <meta name="google" content="notranslate" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased font-sans">
        <DomPatch />
        {children}
      </body>
    </html>
  );
}
