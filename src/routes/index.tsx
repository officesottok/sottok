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
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [navigate]);
  return <main className="st-page flex flex-col items-center justify-center px-5 text-center">
    <SotTokTheme />
    <SotTokHero splash />
    <div className="mt-8 text-2xl font-bold text-yellow-300">Welcome to SOT TOK ❤️</div>
    <p className="mt-2 text-white/85">Your Short Video World</p>
    <div className="st-load mt-6" aria-label="Loading" />
    <p className="mt-3 text-sm">Loading... Please Wait</p>
  </main>;
}
