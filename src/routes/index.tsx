import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SotTokHero, SotTokTheme } from "@/components/SotTokWelcome";

export const Route = createFileRoute("/")({ component: Splash });

function Splash() {
  const navigate = useNavigate();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void supabase.auth.getSession().then(({ data }) => {
        void navigate({ to: data.session ? "/feed" : "/login" });
      }).catch(() => { void navigate({ to: "/login" }); });
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [navigate]);
  return <main className="st-page flex flex-col items-center justify-center px-5 text-center">
    <SotTokTheme />
    <SotTokHero splash />
    <div className="mt-8 text-2xl font-bold text-yellow-300">SOT TOK</div>
    <p className="mt-2 text-white/85">নিজের পরিচয় নিজেই তৈরি করো</p>
    <div className="mt-6 h-2 w-56 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-label="Loading"><div className="h-full w-full origin-left animate-[sot-load_5s_linear_forwards] rounded-full bg-gradient-to-r from-pink-500 via-purple-500 via-cyan-400 to-orange-400" /></div><style>{`@keyframes sot-load { from { transform:scaleX(0) } to { transform:scaleX(1) } } @media (prefers-reduced-motion: reduce) { @keyframes sot-load { from, to { transform:scaleX(1) } } }`}</style>
    <p className="mt-3 text-sm">5s loading...</p>
  </main>;
}
