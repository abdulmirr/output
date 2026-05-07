import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LandingNav } from "@/components/landing/landing-nav";
import { HeroSection } from "@/components/landing/hero-section";
import { ShowcaseSection } from "@/components/landing/showcase-section";
import { PlatformBanner } from "@/components/landing/platform-banner";
import { Footer } from "@/components/landing/footer";
import { BackgroundGrid } from "@/components/ui/background-snippets";
import { DesktopWelcome } from "@/components/desktop/welcome";

async function AuthRedirect() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/output");
  return null;
}

export default function Home() {
  // The desktop app's main window loads `/` on launch. We don't want to greet
  // the user with a marketing landing page — they already installed the app.
  // Show a small welcome / sign-in screen instead. The env var is set by
  // electron/src/main/server-bootstrap.ts when it spawns the Next server.
  const isDesktop = process.env.OUTPUT_DESKTOP === "1";

  if (isDesktop) {
    return (
      <>
        <Suspense fallback={null}>
          <AuthRedirect />
        </Suspense>
        <DesktopWelcome />
      </>
    );
  }

  return (
    <div className="relative min-h-screen">
      <Suspense fallback={null}>
        <AuthRedirect />
      </Suspense>
      <BackgroundGrid />
      <LandingNav />
      <Suspense fallback={null}>
        <HeroSection />
      </Suspense>
      <PlatformBanner />
      <ShowcaseSection />
      <Footer />
    </div>
  );
}
