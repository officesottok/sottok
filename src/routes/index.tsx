import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/")({ component: Splash });

function Splash() {
  const navigate = useNavigate();
  const [second, setSecond] = useState(false);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", month: "numeric", day: "numeric"
  }).formatToParts(new Date());
  const month = Number(parts.find(p => p.type === "month")?.value);
  const day = Number(parts.find(p => p.type === "day")?.value);
  const festive = (month === 12 && day === 25) || (month === 1 && day === 1);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (festive && !second) setSecond(true);
      else void navigate({ to: "/feed" });
    }, festive ? 3000 : 0);
    return () => window.clearTimeout(timer);
  }, [navigate, festive, second]);
  if (!festive) return null;
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-black p-6 text-center text-white">
      <div className="text-6xl" aria-hidden>{second ? "🎉" : "🎄"}</div>
      <h1 className="text-4xl font-bold">{second ? "Happy New Year" : "শুভ বড়দিন"}</h1>
      <p className="text-xl">{second ? "শুভ নববর্ষ" : "২৫ ডিসেম্বর · Merry Christmas"}</p>
      <p className="text-sm text-white/70">SOT TOK</p>
    </div>
  );
}
