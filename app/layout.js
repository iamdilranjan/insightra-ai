import "@/styles/chat.css";
import "@/styles/pages.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const OG_TITLE = "Insightra — Chat with your documents";
const OG_DESC =
  "An agent that routes, retrieves, grades its sources and self-corrects before answering — with citations you can trust. Turn documents into mind maps, quizzes, infographics and briefs.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: OG_TITLE, template: "%s · Insightra" },
  description: OG_DESC,
  applicationName: "Insightra",
  openGraph: {
    title: OG_TITLE,
    description: OG_DESC,
    url: SITE_URL,
    siteName: "Insightra",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: OG_TITLE,
    description: OG_DESC,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-bs-theme="light">
      <head>
        {/* favicon / apple icon / share image come from app/icon.png, apple-icon.png, opengraph-image.png */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.7.0/dist/tabler-icons.min.css"
        />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css"
        />
        {/* Theme design system served statically so its url() assets aren't bundled */}
        <link rel="stylesheet" href="/theme.css" />
        {/* Palette override — loaded LAST so it re-brands theme tokens */}
        <link rel="stylesheet" href="/palette.css" />
      </head>
      <body className="nb-body-root">{children}</body>
    </html>
  );
}
