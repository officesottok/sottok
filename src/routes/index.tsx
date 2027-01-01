import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SotTokHero, SotTokTheme } from "@/components/SotTokWelcome";
import mahalayaSplash from "@/assets/mahalaya-splash.jpg.asset.json";

const DESC = "SOT TOK — ভারতের ছোট ভিডিও, ক্রিয়েটর ও কমিউনিটির অ্যাপ।";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SOT TOK" },
      { name: "description", content: DESC },
      { property: "og:title", content: "SOT TOK" },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Splash,
});

function Splash() {
  const navigate = useNavigate();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void supabase.auth.getSession().then(({ data }) => {
        void navigate({ to: data.session ? "/feed" : "/login" });
      }).catch(() => { void navigate({ to: "/login" }); });
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [navigate]);
  return <main className="st-page relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-5 text-center">
    <img src={mahalayaSplash.url} alt="SOT TOK" fetchPriority="high" width={720} height={1280} className="absolute inset-0 h-full w-full object-cover" />
    <div aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-black/50 via-black/35 to-black/85" />
    <div className="relative z-10 flex flex-col items-center">
      <SotTokTheme />
      <SotTokHero splash />
      <div className="mt-8 text-3xl font-extrabold tracking-[2px] text-white">SOT TOK</div>
      <p className="mt-2 text-white/90">নিজের পরিচয় নিজেই তৈরি করো</p>
      <div className="mt-6 h-2 w-56 overflow-hidden rounded-full bg-white/25" role="progressbar" aria-label="অ্যাপ খুলছে">
        <div className="h-full w-full origin-left animate-[sot-load_6s_linear_forwards] rounded-full bg-gold" />
      </div>
      <style>{`@keyframes sot-load { from { transform:scaleX(0) } to { transform:scaleX(1) } } @media (prefers-reduced-motion: reduce) { @keyframes sot-load { from, to { transform:scaleX(1) } } }`}</style>
      <p className="mt-3 text-sm text-white/80">SOT TOK খুলছে…</p>
    </div>
  </main>;
}
