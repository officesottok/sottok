import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { fetchFollowingSet, setFollow } from "@/lib/social";
import { fetchMyLikes, likeVideo, unlikeVideo, formatCompact, countView, downloadVideo } from "@/lib/engagement";
import { signVideo } from "@/lib/social";
import { CommentsSheet } from "@/components/CommentsSheet";

export const Route = createFileRoute("/feed")({ component: VigoHome });

function VigoHome() {
  const navigate = useNavigate();
  const feedRef = useRef<HTMLDivElement>(null);
  const [sound, setSound] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const { user } = useAuth();
  const [videos, setVideos] = useState<any[]>([]);
  const [profilesMap, setProfilesMap] = useState<any>({});
  const [tab, setTab] = useState("foryou");
  const [followingSet, setFollowingSet] = useState<Set<string>>(new Set());
  const [myLikes, setMyLikes] = useState<Set<string>>(new Set());
  const [avatars, setAvatars] = useState<Record<string, string>>({});
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [commentsFor, setCommentsFor] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: v } = await supabase.from("videos").select("*").eq("visibility", "public").eq("is_deleted", false).order("created_at", { ascending: false }).limit(50);
      if (v) { setVideos(v); setActive(v[0]?.id ?? null); const entries = await Promise.all(v.map(async (item: any) => { try { return [item.id, await signVideo(item.video_url)] as const; } catch { return [item.id, ""] as const; } })); setUrls(Object.fromEntries(entries)); }
      const { data: p } = await supabase.from("profiles").select("*");
      if (p) { const m: any = {}; p.forEach((x: any) => m[x.id] = x); setProfilesMap(m); const entries = await Promise.all(p.map(async (x: any) => [x.id, x.avatar_url ? await signVideo(x.avatar_url).catch(() => "") : ""] as const)); setAvatars(Object.fromEntries(entries)); }
      if (user) { setFollowingSet(new Set(await fetchFollowingSet(user.id))); setMyLikes(await fetchMyLikes(v?.map((x: any) => x.id) ?? [], user.id)); }
    })();
  }, [user]);

  const shown = tab === "following" ? videos.filter((v: any) => followingSet.has(v.user_id)) : videos;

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

  

  return (
    <div className="mx-auto max-w-[480px] bg-black text-white h-[100dvh] relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 z-20 flex justify-center items-center gap-6 pt-4 pb-5 bg-gradient-to-b from-black/70 to-transparent">
        <button onClick={() => setTab("following")} className={`text-[18px] ${tab === "following" ? "font-bold" : "text-white/60"}`}>Following</button>
        <button onClick={() => setTab("foryou")} className={`text-[18px] ${tab === "foryou" ? "font-bold" : "text-white/60"}`}>For You</button>
        
      </div>

      <div ref={feedRef} className="h-full overflow-y-auto snap-y snap-mandatory overscroll-y-contain" onScroll={() => { const el = feedRef.current; if (el) { const i = Math.round(el.scrollTop / el.clientHeight); setActive(shown[i]?.id ?? null); } }}>
      {shown.length === 0 && <div className="h-full flex items-center justify-center text-white/70">{tab === "following" ? "কোনো ফলো করা ভিডিও নেই" : "এখনও কোনো ভিডিও নেই"}</div>}
      {shown.map((v: any) => {
        const owner = profilesMap[v.user_id] || {};
        const name = owner.full_name || owner.username || "SOT TOK User";
        const uname = owner.username || owner.sottok_id || "sottok_user";
        const avatar = avatars[v.user_id] || v.user_avatar || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200";
        const isFollowing = followingSet.has(v.user_id);
        const isLiked = myLikes.has(v.id);
        return (
          <div key={v.id} className="h-full snap-start snap-always relative overflow-hidden">
            {v.video_url ? <video ref={el => { if (el) { if (active === v.id) { el.muted = !sound; void el.play().catch(() => {}); } else { el.pause(); } } }} src={urls[v.id] || undefined} className="w-full h-full object-cover" loop playsInline onClick={() => setSound(x => !x)} onPlay={() => user && countView(v.id)} /> : <img src={v.thumbnail_url || "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800"} className="w-full h-full object-cover" alt="" />}
            <button onClick={() => setSound(x => !x)} className="absolute top-16 right-3 bg-black/50 px-3 py-1 rounded-full text-[12px]">{sound ? "🔊 সাউন্ড চালু" : "🔇 সাউন্ড বন্ধ"}</button>
            

            <div className="absolute right-3 bottom-28 flex flex-col items-center gap-3">
              <div className="relative">
                <img src={avatar} onClick={() => navigate({ to: "/id/$sotId", params: { sotId: owner.sottok_id || "" } })} className="h-12 w-12 rounded-full object-cover border-2 border-white cursor-pointer" alt="" />
                {user?.id !== v.user_id && <button onClick={() => onFollow(v.user_id, name)} className={`absolute -bottom-2 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full flex items-center justify-center text-[14px] font-bold ${isFollowing ? "bg-white text-red-500" : "bg-red-500 text-white"}`}>{isFollowing ? "✓" : "+"}</button>}
              </div>
              <button onClick={() => onLike(v.id)} className="flex flex-col items-center"><span className="text-[32px]">{isLiked ? "❤️" : "🤍"}</span><span className="text-[12px]">{formatCompact(Math.max(0, (v.likes || 0) + (isLiked ? 1 : 0)))}</span></button>
              <button onClick={() => setCommentsFor(v.id)} className="flex flex-col items-center"><span className="text-[32px]">💬</span><span className="text-[12px]">{v.comments_count || 0}</span></button>
              <button onClick={async () => { if (!owner.sottok_id) return toast.error("SOT ID পাওয়া যায়নি"); const url = `${window.location.origin}/id/${encodeURIComponent(owner.sottok_id)}`; try { if (navigator.share) await navigator.share({ title: "SOT TOK", url }); else { await navigator.clipboard.writeText(url); toast.success("লিংক কপি হয়েছে"); } } catch { /* Share cancelled or unavailable */ } }} className="flex flex-col items-center"><span className="text-[30px]">↗️</span><span className="text-[12px]">Share</span></button>
              <button onClick={() => urls[v.id] ? downloadVideo(urls[v.id], v.id) : toast.error("ভিডিও এখনও প্রস্তুত নয়")} className="flex flex-col items-center"><span className="text-[30px]">⬇️</span><span className="text-[12px]">ডাউনলোড</span></button>
              
            </div>

            <div className="absolute left-3 bottom-20 right-20 drop-shadow-lg">
              <div className="flex items-center gap-2">
                <img src={avatar} onClick={() => owner.sottok_id && navigate({ to: "/id/$sotId", params: { sotId: owner.sottok_id } })} className="h-9 w-9 rounded-full object-cover border-2 border-white cursor-pointer" alt="" />
                <div className="flex-1">
                  <p className="font-bold text-[16px]">{name}</p>
                  <p className="text-[12px] text-white/70">@{uname} • {formatCompact(v.views || 0)} views • SOT TOK</p>
                </div>
                {user?.id !== v.user_id && <button onClick={() => onFollow(v.user_id, name)} className={`px-3 py-1.5 rounded-full text-[12px] font-bold ${isFollowing ? "bg-white text-black" : "bg-red-500 text-white"}`}>{isFollowing ? "✓ Following" : "+ Follow"}</button>}
              </div>
              <p className="text-[14px] mt-2">{v.caption || v.title || "SOT TOK - নিজের পরিচয় নিজেই তৈরি করো"}</p>
              <p className="text-[13px] text-white/70 mt-1">🎵 Original sound - SOT TOK Artist</p>
            </div>
          </div>
        );
      })}

      </div>
      {commentsFor && <CommentsSheet videoId={commentsFor} onClose={() => setCommentsFor(null)} />}

      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-black flex justify-around py-2 border-t border-white/10 z-30">
        <button onClick={() => navigate({ to: "/feed" })} className="flex flex-col items-center"><span className="text-[22px]">🏠</span><span className="text-[11px]">হোম</span></button>
        <button onClick={() => navigate({ to: "/explore" })} className="flex flex-col items-center"><span className="text-[22px]">🔍</span><span className="text-[11px]">এক্সপ্লোরার</span></button>
        <button onClick={() => navigate({ to: "/create" })} className="bg-[#1877F2] px-5 py-1 rounded-xl text-[22px] font-bold">+</button>
        <button onClick={() => navigate({ to: "/activity" })} className="flex flex-col items-center"><span className="text-[22px]">🔔</span><span className="text-[11px]">অ্যাক্টিভিটি</span></button>
        <button onClick={() => navigate({ to: "/profile" })} className="flex flex-col items-center"><span className="text-[22px]">👤</span><span className="text-[11px]">প্রোফাইল</span></button>
      </div>
    </div>
  );
}