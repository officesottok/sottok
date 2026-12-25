import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/feed")({ component: FeedPage });

function FeedPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [videos, setVideos] = useState<any[]>([]);
  const [profilesMap, setProfilesMap] = useState<any>({});
  const [tab, setTab] = useState("foryou");
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [liked, setLiked] = useState<Set<string>>(new Set());

  useEffect(() => {
    (async () => {
      const { data: v } = await supabase.from("videos").select("*").order("created_at", { ascending: false }).limit(30);
      if (v) setVideos(v);
      const { data: p } = await supabase.from("profiles").select("*");
      if (p) { const m: any = {}; p.forEach((x: any) => m[x.id] = x); setProfilesMap(m); }
    })();
  }, []);

  const current = videos[0];
  const owner = current ? (profilesMap[current.user_id] || {}) : {};
  const name = owner.full_name || owner.username || "@kolkataofficial";
  const avatar = owner.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200";

  return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative pb-16">
      {/* উপরে - Vigo মতো */}
      <div className="absolute top-0 left-0 right-0 z-20 flex justify-center gap-6 pt-3">
        <button onClick={() => setTab("following")} className={`text-[18px] ${tab === "following" ? "font-bold text-white" : "text-white/60"}`}>Following</button>
        <button onClick={() => setTab("foryou")} className={`text-[18px] ${tab === "foryou" ? "font-bold text-white" : "text-white/60"}`}>For You</button>
        <button onClick={() => navigate({ to: "/live" })} className="bg-red-500 px-3 py-1 rounded-full text-[13px] font-bold">🔴 LIVE</button>
      </div>

      {/* ভিডিও - Vigo মতো ফুল স্ক্রিন */}
      <div className="h-[100vh] relative">
        <img src={current?.thumbnail_url || "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800"} className="w-full h-full object-cover" alt="" />
        <span className="absolute top-14 right-3 bg-black/50 px-3 py-1 rounded-full text-[12px]">Tap for sound</span>
        <span className="absolute top-24 left-3 bg-black/60 px-3 py-1.5 rounded-full text-[13px] font-bold">🏆 আজকের Top 1</span>

        {/* ডানদিকে - Vigo মতো */}
        <div className="absolute right-3 bottom-32 flex flex-col items-center gap-4">
          <div className="relative">
            <img src={avatar} className="h-12 w-12 rounded-full object-cover border-2 border-white" alt="" />
            <button onClick={() => { if (!current) return; setFollowed(prev => { const n = new Set(prev); if (n.has(current.user_id)) n.delete(current.user_id); else n.add(current.user_id); return n; }); toast.success(followed.has(current?.user_id) ? "Unfollow করলে" : "Follow করলে ❤️"); }} className={`absolute -bottom-2 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full flex items-center justify-center text-[12px] font-bold ${followed.has(current?.user_id) ? "bg-white text-red-500" : "bg-red-500 text-white"}`}>{followed.has(current?.user_id) ? "✓" : "+"}</button>
          </div>
          <button onClick={() => { if (current) setLiked(prev => { const n = new Set(prev); if (n.has(current.id)) n.delete(current.id); else n.add(current.id); return n; }); }} className="flex flex-col items-center"><span className="text-[32px]">{liked.has(current?.id) ? "❤️" : "🤍"}</span><span className="text-[12px]">{(current?.likes || 4) + (liked.has(current?.id) ? 1 : 0)}</span></button>
          <button onClick={() => toast.success("কমেন্ট খুলছে 💬")} className="flex flex-col items-center"><span className="text-[32px]">💬</span><span className="text-[12px]">0</span></button>
          <button onClick={() => toast.success("শেয়ার হয়ে গেছে 🔗")} className="flex flex-col items-center"><span className="text-[32px]">↗️</span><span className="text-[12px]">Share</span></button>
          <button onClick={() => toast.success("ডাউনলোড হচ্ছে ⬇️")} className="flex flex-col items-center"><span className="text-[32px]">⬇️</span><span className="text-[12px]">ডাউনলোড</span></button>
          <button onClick={() => toast.success("Save হয়ে গেছে 🔖")} className="flex flex-col items-center"><span className="text-[32px]">🔖</span><span className="text-[12px]">Save</span></button>
        </div>

        {/* নিচে - Vigo মতো */}
        <div className="absolute left-3 bottom-24 right-20">
          <p className="font-bold text-[17px]">{name}</p>
          <p className="text-[13px] text-white/80">{current?.views || 173} views</p>
          <p className="text-[14px] mt-1">{current?.caption || "অবশেষে খুঁজে পাওয়া গেল সেই ভাইরাল ভিডিও।"} #kolkata #Worldgroup #saheb</p>
          <p className="text-[13px] text-white/70 mt-1">🎵 Original sound - SOT TOK Artist</p>
        </div>
      </div>

      {/* নিচে নেভিগেশন - Vigo মতো */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-black flex justify-around py-2 border-t border-white/10 z-30">
        <button onClick={() => navigate({ to: "/feed" })} className="flex flex-col items-center text-[#1877F2]"><span className="text-[22px]">🏠</span><span className="text-[11px]">হোম</span></button>
        <button onClick={() => navigate({ to: "/live" })} className="flex flex-col items-center"><span className="text-[22px]">🔴</span><span className="text-[11px]">লাইভ</span></button>
        <button onClick={() => navigate({ to: "/create" })} className="bg-[#1877F2] px-5 py-1 rounded-xl text-[22px] font-bold">+</button>
        <button className="flex flex-col items-center"><span className="text-[22px]">🔔</span><span className="text-[11px]">ইনবক্স</span></button>
        <button onClick={() => navigate({ to: "/profile" })} className="flex flex-col items-center"><span className="text-[22px]">👤</span><span className="text-[11px]">প্রোফাইল</span></button>
      </div>
    </div>
  );
}