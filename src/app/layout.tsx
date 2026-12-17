import type { Metadata } from "next";
import "./globals.css";
import { ProgrammeProvider } from "@/context/ProgrammeContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "ImpactLens AI — NGO Programme Intelligence Platform",
  description:
    "Convert NGO programme data into understandable, evidence-based insights.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <ProgrammeProvider>
          <AppShell>{children}</AppShell>
        </ProgrammeProvider>
      </body>
    </html>
  );
}
