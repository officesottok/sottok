import { createFileRoute, Link } from "@tanstack/react-router";
import { downloadVideo, fetchFollowingSet, setFollow } from "@/lib/social";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Heart, MessageCircle, Share2, Bookmark, Plus, Music2, Check, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/BottomNav";
import { CommentsSheet } from "@/components/CommentsSheet";
import { useAuth } from "@/lib/auth";
import { countView, fetchMyLikes, formatCompact, likeVideo, unlikeVideo } from "@/lib/engagement";

const DESC = "ভারতের শর্ট ভিডিও ফিড - ড্যান্স, কমেডি, রান্না আর ফ্যামিলি ভিডিও।";

export const Route = createFileRoute("/feed")({
  head: () => ({
    meta: [
      { title: "For You - SOT TOK" },
      { name: "description", content: DESC },
      { property: "og:title", content: "For You - SOT TOK" },
    ],
  }),
  component: FeedPage,
});

function FeedPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"foryou" | "following">("foryou");
  const [profilesMap, setProfilesMap] = useState<any>({});
  const [followingSet, setFollowingSet] = useState<Set<string>>(new Set());
  const [myLikes, setMyLikes] = useState<Set<string>>(new Set());
  const [commentsFor, setCommentsFor] = useState<string | null>(null);

  // ===== পুরোনো - প্রোফাইল ম্যাপ, আসল DP =====
  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("profiles").select("*");
      if (data) { const m: any = {}; data.forEach((x: any) => m[x.id] = x); setProfilesMap(m); }
      if (user) {
        const f = await fetchFollowingSet(user.id);
        setFollowingSet(new Set(f));
        const l = await fetchMyLikes(user.id);
        setMyLikes(new Set(l));
      }
    })();
  }, [user]);

  // ===== পুরোনো - ভিডিও আনা, পুরোনো ভিডিও সব আসবে =====
  const { data, fetchNextPage, hasNextPage, isLoading } = useInfiniteQuery({
    queryKey: ["feed-videos", tab],
    queryFn: async ({ pageParam = 0 }) => {
      const { data, error } = await supabase.from("videos").select("*").order("created_at", { ascending: false }).range(pageParam, pageParam + 9);
      if (error) throw error;
      return data || [];
    },
    getNextPageParam: (lastPage, allPages) => lastPage.length === 10 ? allPages.length * 10 : undefined,
    initialPageParam: 0,
  });

  const videos = useMemo(() => (data?.pages || []).flat(), [data]);
  // Following ট্যাবে শুধু Follow করা লোকের ভিডিও
  const shownVideos = tab === "following" && user ? videos.filter((v: any) => followingSet.has(v.user_id)) : videos;

  const onLike = async (videoId: string) => {
    if (!user) return toast.error("আগে Login করো");
    if (myLikes.has(videoId)) { await unlikeVideo(videoId, user.id); setMyLikes(prev => { const n = new Set(prev); n.delete(videoId); return n; }); }
    else { await likeVideo(videoId, user.id); setMyLikes(prev => new Set(prev).add(videoId)); }
  };

  const onFollow = async (targetId: string, name: string) => {
    if (!user) return toast.error("আগে Login করো");
    const isNow = !followingSet.has(targetId);
    await setFollow(user.id, targetId, isNow);
    setFollowingSet(prev => { const n = new Set(prev); if (isNow) n.add(targetId); else n.delete(targetId); return n; });
    toast.success(isNow ? `${name} কে Follow করলে ❤️` : `${name} কে Unfollow করলে`);
  };

  if (isLoading) return <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex items-center justify-center">লোডিং হচ্ছে... ⏳</div>;

  return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative">
      {/* উপরে - Vigo মতো - Following / For You / LIVE */}
      <div className="absolute top-0 left-0 right-0 z-20 flex justify-center gap-5 pt-3">
        <button onClick={() => setTab("following")} className={`text-[17px] ${tab === "following" ? "font-bold" : "text-white/60"}`}>Following</button>
        <button onClick={() => setTab("foryou")} className={`text-[17px] ${tab === "foryou" ? "font-bold" : "text-white/60"}`}>For You</button>
        <Link to="/live" className="bg-red-500 px-3 py-1 rounded-full text-[12px] font-bold">🔴 LIVE</Link>
      </div>

      {shownVideos.length === 0 && <div className="h-[80vh] flex flex-col items-center justify-center px-6 text-center"><p className="text-[18px] font-bold">এখনো কোনো ভিডিও নেই</p><p className="text-white/60 text-[13px] mt-1">Following ট্যাবে Follow করা লোকের ভিডিও আসবে</p></div>}

      {shownVideos.map((v: any) => {
        const owner = profilesMap[v.user_id] || {};
        const name = owner.full_name || owner.username || v.username || "SOT TOK User";
        const avatar = owner.avatar_url || v.user_avatar || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200";
        const isFollowing = followingSet.has(v.user_id);
        const isLiked = myLikes.has(v.id);
        return (
          <div key={v.id} className="h-[100vh] relative snap-start">
            {/* ভিডিও - পুরোনো ভিডিও */}
            {v.video_url ? <video src={v.video_url} className="w-full h-full object-cover" autoPlay muted loop playsInline onPlay={() => user && countView(v.id, user.id)} /> : <img src={v.thumbnail_url || "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800"} className="w-full h-full object-cover" alt="" />}
            <span className="absolute top-14 right-3 bg-black/50 px-3 py-1 rounded-full text-[12px]">Tap for sound</span>

            {/* ডানদিকে - Vigo মতো */}
            <div className="absolute right-3 bottom-32 flex flex-col items-center gap-4">
              <div className="relative">
                <img src={avatar} className="h-12 w-12 rounded-full object-cover border-2 border-white" alt="" />
                {user?.id !== v.user_id && (
                  <button onClick={() => onFollow(v.user_id, name)} className={`absolute -bottom-2 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full flex items-center justify-center text-[12px] font-bold ${isFollowing ? "bg-white text-red-500" : "bg-red-500 text-white"}`}>{isFollowing ? <Check size={12} /> : <Plus size={12} />}</button>
                )}
              </div>
              <button onClick={() => onLike(v.id)} className="flex flex-col items-center"><Heart size={32} fill={isLiked ? "red" : "white"} color={isLiked ? "red" : "white"} /><span className="text-[12px]">{formatCompact((v.likes || 0) + (isLiked ? 1 : 0))}</span></button>
              <button onClick={() => setCommentsFor(v.id)} className="flex flex-col items-center"><MessageCircle size={32} /><span className="text-[12px]">{v.comments_count || 0}</span></button>
              <button onClick={() => toast.success("শেয়ার হয়ে গেছে 🔗")} className="flex flex-col items-center"><Share2 size={30} /><span className="text-[12px]">Share</span></button>
              <button onClick={() => downloadVideo(v.video_url, v.id)} className="flex flex-col items-center"><Download size={30} /><span className="text-[12px]">ডাউনলোড</span></button>
              <button onClick={() => toast.success("Save হয়ে গেছে 🔖")} className="flex flex-col items-center"><Bookmark size={30} /><span className="text-[12px]">Save</span></button>
            </div>

            {/* নিচে - Vigo মতো */}
            <div className="absolute left-3 bottom-28 right-20">
              <p className="font-bold text-[17px]">{name} {isFollowing ? "✓" : ""}</p>
              <p className="text-[12px] text-white/70">{formatCompact(v.views || 0)} views</p>
              <p className="text-[14px] mt-1">{v.caption || v.title || "SOT TOK - নিজের পরিচয় নিজেই তৈরি করো"}</p>
              <p className="text-[12px] text-white/70 mt-1 flex items-center gap-1"><Music2 size={12} /> Original sound - SOT TOK</p>
            </div>
          </div>
        );
      })}

      {hasNextPage && <button onClick={() => fetchNextPage()} className="w-full py-3 bg-zinc-900 text-center text-[13px]">আরো ভিডিও দেখো ↓</button>}
      {commentsFor && <CommentsSheet videoId={commentsFor} onClose={() => setCommentsFor(null)} />}
      <BottomNav />
    </div>
  );
}