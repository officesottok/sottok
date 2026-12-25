import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { fetchFollowingSet, setFollow } from "@/lib/social";
import { fetchMyLikes, likeVideo, unlikeVideo, formatCompact, countView, downloadVideo } from "@/lib/engagement";
import { CommentsSheet } from "@/components/CommentsSheet";

export const Route = createFileRoute("/feed")({ component: VigoHome });

function VigoHome() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [videos, setVideos] = useState<any[]>([]);
  const [profilesMap, setProfilesMap] = useState<any>({});
  const [tab, setTab] = useState("foryou");
  const [followingSet, setFollowingSet] = useState<Set<string>>(new Set());
  const [myLikes, setMyLikes] = useState<Set<string>>(new Set());
  const [commentsFor, setCommentsFor] = useState<string | null>(null);

  // ===== অরিজিনাল ভিডিও - একটাও ডিলিট হবে না, আগের মতোই আসবে =====
  useEffect(() => {
    (async () => {
      const { data: v } = await supabase.from("videos").select("*").order("created_at", { ascending: false }).limit(50);
      if (v) setVideos(v);
      const { data: p } = await supabase.from("profiles").select("*");
      if (p) { const m: any = {}; p.forEach((x: any) => m[x.id] = x); setProfilesMap(m); }
      if (user) {
        setFollowingSet(new Set(await fetchFollowingSet(user.id)));
        setMyLikes(new Set(await fetchMyLikes(user.id)));
      }
    })();
  }, [user]);

  const shown = tab === "following" && user ? videos.filter((v: any) => followingSet.has(v.user_id)) : videos;

  const onFollow = async (id: string, name: string) => {
    if (!user) return toast.error("আগে Login করো");
    const now = !followingSet.has(id);
    await setFollow(user.id, id, now);
    setFollowingSet(prev => { const n = new Set(prev); if (now) n.add(id); else n.delete(id); return n; });
    toast.success(now ? `${name} কে Follow করলে ❤️` : `${name} কে Unfollow করলে`);
  };
  const onLike = async (id: string) => {
    if (!user) return toast.error("আগে Login করো");
    if (myLikes.has(id)) { await unlikeVideo(id, user.id); setMyLikes(prev => { const n = new Set(prev); n.delete(id); return n; }); }
    else { await likeVideo(id, user.id); setMyLikes(prev => new Set(prev).add(id)); }
  };

  if (videos.length === 0) return <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex items-center justify-center">লোডিং... ⏳</div>;

  return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative">
      {/* ===== হোমপেজ উপরে - Vigo মতো ===== */}
      <div className="absolute top-0 left-0 right-0 z-20 flex justify-center gap-6 pt-3">
        <button onClick={() => setTab("following")} className={`text-[18px] ${tab === "following" ? "font-bold" : "text-white/60"}`}>Following</button>
        <button onClick={() => setTab("foryou")} className={`text-[18px] ${tab === "foryou" ? "font-bold" : "text-white/60"}`}>For You</button>
        <button onClick={() => navigate({ to: "/live" })} className="bg-red-500 px-3 py-1 rounded-full text-[12px] font-bold">🔴 LIVE</button>
      </div>

      {shown.map((v: any) => {
        const owner = profilesMap[v.user_id] || {};
        const name = owner.full_name || owner.username || "SOT TOK User";
        const uname = owner.username || owner.sottok_id || "sottok_user";
        const avatar = owner.avatar_url || v.user_avatar || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200";
        const isFollowing = followingSet.has(v.user_id);
        const isLiked = myLikes.has(v.id);
        return (
          <div key={v.id} className="h-[100vh] relative">
            {v.video_url ? <video src={v.video_url} className="w-full h-full object-cover" autoPlay muted loop playsInline onPlay={() => user && countView(v.id, user.id)} /> : <img src={v.thumbnail_url || "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800"} className="w-full h-full object-cover" alt="" />}
            <span className="absolute top-14 right-3 bg-black/50 px-3 py-1 rounded-full text-[12px]">Tap for sound</span>
            <span className="absolute top-24 left-3 bg-black/60 px-3 py-1.5 rounded-full text-[13px] font-bold">🏆 আজকের Top 1</span>

            {/* ডানদিকে - Vigo মতো */}
            <div className="absolute right-3 bottom-32 flex flex-col items-center gap-4">
              <div className="relative">
                <img src={avatar} onClick={() => navigate({ to: `/user/${v.user_id}` })} className="h-12 w-12 rounded-full object-cover border-2 border-white cursor-pointer" alt="" />
                {user?.id !== v.user_id && <button onClick={() => onFollow(v.user_id, name)} className={`absolute -bottom-2 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full flex items-center justify-center text-[14px] font-bold ${isFollowing ? "bg-white text-red-500" : "bg-red-500 text-white"}`}>{isFollowing ? "✓" : "+"}</button>}
              </div>
              <button onClick={() => onLike(v.id)} className="flex flex-col items-center"><span className="text-[32px]">{isLiked ? "❤️" : "🤍"}</span><span className="text-[12px]">{formatCompact((v.likes || 0) + (isLiked ? 1 : 0))}</span></button>
              <button onClick={() => setCommentsFor(v.id)} className="flex flex-col items-center"><span className="text-[32px]">💬</span><span className="text-[12px]">{v.comments_count || 0}</span></button>
              <button onClick={() => toast.success("শেয়ার হয়ে গেছে")} className="flex flex-col items-center"><span className="text-[30px]">↗️</span><span className="text-[12px]">Share</span></button>
              <button onClick={() => downloadVideo(v.video_url, v.id)} className="flex flex-col items-center"><span className="text-[30px]">⬇️</span><span className="text-[12px]">ডাউনলোড</span></button>
              <button onClick={() => toast.success("Save হয়ে গেছে")} className="flex flex-col items-center"><span className="text-[30px]">🔖</span><span className="text-[12px]">Save</span></button>
            </div>

            {/* নিচে - তার আসল ছবি + নাম + ID + Follow - Vigo মতো */}
            <div className="absolute left-3 bottom-24 right-20">
              <div className="flex items-center gap-2">
                <img src={avatar} onClick={() => navigate({ to: `/user/${v.user_id}` })} className="h-9 w-9 rounded-full object-cover border-2 border-white cursor-pointer" alt="" />
                <div className="flex-1">
                  <p className="font-bold text-[16px]">{name}</p>
                  <p className="text-[12px] text-white/70">@{uname} • {formatCompact(v.views || 0)} views</p>
                </div>
                {user?.id !== v.user_id && <button onClick={() => onFollow(v.user_id, name)} className={`px-3 py-1.5 rounded-full text-[12px] font-bold ${isFollowing ? "bg-white text-black" : "bg-red-500 text-white"}`}>{isFollowing ? "✓ Following" : "+ Follow"}</button>}
              </div>
              <p className="text-[14px] mt-2">{v.caption || v.title || "SOT TOK - নিজের পরিচয় নিজেই তৈরি করো"}</p>
              <p className="text-[13px] text-white/70 mt-1">🎵 Original sound - SOT TOK Artist • SOT TOK</p>
            </div>
          </div>
        );
      })}

      {commentsFor && <CommentsSheet videoId={commentsFor} onClose={() => setCommentsFor(null)} />}

      {/* ===== নিচে - Vigo মতো - হোম, এক্সপ্লোরার, +, ইনবক্স, প্রোফাইল ===== */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-black flex justify-around py-2 border-t border-white/10 z-30">
        <button onClick={() => navigate({ to: "/feed" })} className="flex flex-col items-center text-white"><span className="text-[22px]">🏠</span><span className="text-[11px]">হোম</span></button>
        <button onClick={() => navigate({ to: "/feed" })} className="flex flex-col items-center"><span className="text-[22px]">🔍</span><span className="text-[11px]">এক্সপ্লোরার</span></button>
        <button onClick={() => navigate({ to: "/create" })} className="bg-[#1877F2] px-5 py-1 rounded-xl text-[22px] font-bold">+</button>
        <button onClick={() => navigate({ to: "/live" })} className="flex flex-col items-center"><span className="text-[22px]">🔴</span><span className="text-[11px]">লাইভ</span></button>
        <button onClick={() => navigate({ to: "/profile" })} className="flex flex-col items-center"><span className="text-[22px]">👤</span><span className="text-[11px]">প্রোফাইল</span></button>
      </div>
    </div>
  );
}