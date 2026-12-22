import "./globals.css";
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { cn } from "@/lib/utils";
import { THEME_SCRIPT } from "@/lib/theme-script";

const plex_sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
});

const plex_mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  title: "Dawaare",
  description: "Sales, stock and customer debts for the Dawaare shop.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f8" },
    { media: "(prefers-color-scheme: dark)", color: "#101214" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The theme script adds the "dark" class before React loads.
    <html
      lang="en"
      className={cn(plex_sans.variable, plex_mono.variable)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 4000,
            className:
              "!max-w-md !rounded-lg !border !border-border !bg-popover !px-3 !py-2 !text-sm !text-foreground !shadow-panel",
            success: {
              iconTheme: { primary: "var(--success)", secondary: "var(--popover)" },
            },
            error: {
              duration: 6000,
              iconTheme: { primary: "var(--danger)", secondary: "var(--popover)" },
            },
          }}
        />
      </body>
    </html>
  );
}
