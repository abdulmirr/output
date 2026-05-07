import Link from "next/link";
import Image from "next/image";
// Import from button-variants directly — components/ui/button.tsx is
// "use client", so calling buttonVariants() from this server component
// would throw "buttonVariants is on the client" at render time.
import { buttonVariants } from "@/components/ui/button-variants";
import { BackgroundGrid } from "@/components/ui/background-snippets";
import { cn } from "@/lib/utils";

/**
 * Simple welcome / sign-in screen shown to signed-out users when the app is
 * running inside the desktop wrapper (server-side gated by
 * `process.env.OUTPUT_DESKTOP === '1'`). Replaces the marketing landing page
 * — the desktop user already chose to install Output, they don't need a
 * pitch, just a way in.
 *
 * Visual language matches the (auth) layout — same BackgroundGrid, same
 * centered card style as /login.
 */
export function DesktopWelcome() {
  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 overflow-hidden">
      <div className="fixed inset-0 z-0">
        <BackgroundGrid />
      </div>

      <div className="relative z-10 w-full max-w-[400px]">
        <div className="rounded-2xl border border-border/50 bg-card/60 backdrop-blur-xl shadow-2xl shadow-black/5 dark:shadow-black/20 p-8 sm:p-10 space-y-7 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="flex flex-col items-center text-center space-y-4">
            <Image
              src="/output-logo.svg"
              alt="Output"
              width={48}
              height={52}
              className="h-12 w-auto"
              priority
            />
            <div className="space-y-1.5">
              <h1 className="text-3xl font-semibold tracking-tight">
                Welcome to Output
              </h1>
              <p className="text-sm text-muted-foreground">
                Track work blocks, tasks, and habits — without leaving your desk.
              </p>
            </div>
          </div>

          {/* Base-UI's Button doesn't support asChild, so apply the class
              variants directly to <Link>. Same visual as a real Button. */}
          <div className="space-y-3">
            <Link
              href="/login"
              className={cn(buttonVariants({ size: "lg" }), "w-full")}
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "w-full"
              )}
            >
              Create account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
