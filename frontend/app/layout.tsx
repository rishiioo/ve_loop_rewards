import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import "bootstrap/dist/css/bootstrap.min.css";
import { AppProviders } from "@/components/app-providers";

export const metadata: Metadata = {
  title: "VELoop Rewards | Daily Streak",
  description:
    "Log in daily, build your streak, and unlock rewards with VELoop Rewards.",
  generator: "v0.app",
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0b0618",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AppProviders>{children}</AppProviders>
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  );
}
