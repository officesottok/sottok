import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/feed")({ component: SotTokHome });

function SotTokHome() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [videos, setVideos] = useState<any[]>([]);
  const [profilesMap, setProfilesMap] = useState<any>({});
  const [tab, setTab] = useState("foryou");
  const [following, setFollowing] = useState<string[]>([]);
  const [liked, setLiked] = useState<string[]>([]);
  const [commentsFor, setCommentsFor] = useState<any>(null);
  const [commentText, setCommentText] = useState("");
  const [comments, setComments] = useState<any[]>([]);

  // অরিজিনাল ভিডিও + অরিজিনাল প্রোফাইল - কিছু ডিলিট হবে না
  useEffect(() => {
    (async () => {
      const { data: v } = await supabase.from("videos").select("*").order("created_at", { ascending: false }).limit(50);
      if (v) setVideos(v);
      const { data: p } = await supabase.from("profiles").select("*");
      if (p) { const m: any = {}; p.forEach((x: any) => m[x.id] = x); setProfilesMap(m); }
      if (user) {
        const { data: f } = await supabase.from("follows").select("following_id").eq("follower_id", user.id);
        if (f) setFollowing(f.map((x: any) => x.following_id));
        const { data: l } = await supabase.from("video_likes").select("video_id").eq("user_id", user.id);
        if (l) setLiked(l.map((x: any) => x.video_id));
      }
    })();
  }, [user]);

  const shown = tab === "following" && user ? videos.filter((v: any) => following.includes(v.user_id)) : videos;

  const onFollow = async (id: string, name: string) => {
    if (!user) return toast.error("আগে Login করো");
    const isF = following.includes(id);
    if (isF) {
      await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", id);
      setFollowing(following.filter((x) => x !== id));
      toast.success(`${name} কে Unfollow করলে`);
    } else {
      await supabase.from("follows").insert({ follower_id: user.id, following_id: id });
      setFollowing([...following, id]);
      toast.success(`${name} কে Follow করলে ❤️`);
    }
  };

  const onLike = async (id: string) => {
    if (!user) return toast.error("আগে Login করো");
    const isL = liked.includes(id);
    if (isL) {
      await supabase.from("video_likes").delete().eq("user_id", user.id).eq("video_id", id);
      setLiked(liked.filter((x) => x !== id));
    } else {
      await supabase.from("video_likes").insert({ user_id: user.id, video_id: id });
      setLiked([...liked, id]);
    }
  };

  const openComments = async (v: any) => {
    setCommentsFor(v);
    const { data } = await supabase.from("video_comments").select("*").eq("video_id", v.id).order("created_at", { ascending: false });
    if (data) setComments(data);
  };

  const sendComment = async () => {
    if (!user || !commentText.trim() || !commentsFor) return;
    await supabase.from("video_comments").insert({ video_id: commentsFor.id, user_id: user.id, content: commentText });
    setCommentText("");
    openComments(commentsFor);
    toast.success("কমেন্ট হয়ে গেছে ❤️");
  };

  if (videos.length === 0) return <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex items-center justify-center">লোডিং... ⏳</div>;

  return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative">
      {/* উপরে - Vigo স্টাইল, নাম SOT TOK */}
      <div className="absolute top-0 left-0 right-0 z-20 flex justify-center items-center gap-5 pt-3">
        <button onClick={() => setTab("following")} className={`text-[17px] ${tab === "following" ? "font-bold" : "text-white/60"}`}>Following</button>
        <button onClick={() => setTab("foryou")} className={`text-[17px] ${tab === "foryou" ? "font-bold" : "text-white/60"}`}>For You</button>
        <button onClick={() => navigate({ to: "/live" })} className="bg-red-500 px-3 py-1 rounded-full text-[12px] font-bold">🔴 LIVE</button>
      </div>

      {shown.map((v: any) => {
        const owner = profilesMap[v.user_id] || {};
        const name = owner.full_name || owner.username || "SOT TOK User";
        const uname = owner.username || owner.sottok_id || "sottok_user";
        const avatar = owner.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200";
        const isFollowing = following.includes(v.user_id);
        const isLiked = liked.includes(v.id);
        return (
          <div key={v.id} className="h-[100vh] relative snap-start">
            {v.video_url ? <video src={v.video_url} className="w-full h-full object-cover" autoPlay muted loop playsInline /> : <img src={v.thumbnail_url || "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800"} className="w-full h-full object-cover" alt="" />}
            <span className="absolute top-14 right-3 bg-black/50 px-3 py-1 rounded-full text-[12px]">Tap for sound</span>

            {/* ডানদিকে - Vigo স্টাইল */}
            <div className="absolute right-3 bottom-32 flex flex-col items-center gap-4">
              <div className="relative">
                <img src={avatar} onClick={() => navigate({ to: `/user/${v.user_id}` })} className="h-12 w-12 rounded-full object-cover border-2 border-white" alt="" />
                {user?.id !== v.user_id && <button onClick={() => onFollow(v.user_id, name)} className={`absolute -bottom-2 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full flex items-center justify-center text-[14px] font-bold ${isFollowing ? "bg-white text-red-500" : "bg-red-500 text-white"}`}>{isFollowing ? "✓" : "+"}</button>}
              </div>
              <button onClick={() => onLike(v.id)} className="flex flex-col items-center"><span className="text-[32px]">{isLiked ? "❤️" : "🤍"}</span><span className="text-[12px]">{(v.likes_count || v.likes || 0) + (isLiked ? 1 : 0)}</span></button>
              <button onClick={() => openComments(v)} className="flex flex-col items-center"><span className="text-[32px]">💬</span><span className="text-[12px]">{v.comments_count || 0}</span></button>
              <button onClick={() => toast.success("শেয়ার হয়ে গেছে")} className="flex flex-col items-center"><span className="text-[30px]">↗️</span><span className="text-[12px]">Share</span></button>
              <button onClick={() => toast.success("Save হয়ে গেছে")} className="flex flex-col items-center"><span className="text-[30px]">🔖</span><span className="text-[12px]">Save</span></button>
            </div>

            {/* নিচে - অরিজিনাল নাম + অরিজিনাল ID */}
            <div className="absolute left-3 bottom-24 right-20">
              <div className="flex items-center gap-2">
                <img src={avatar} onClick={() => navigate({ to: `/user/${v.user_id}` })} className="h-9 w-9 rounded-full object-cover border-2 border-white" alt="" />
                <div className="flex-1">
                  <p className="font-bold text-[16px]">{name}</p>
                  <p className="text-[12px] text-white/70">@{uname} • SOT TOK ID: {owner.sottok_id || uname}</p>
                </div>
                {user?.id !== v.user_id && <button onClick={() => onFollow(v.user_id, name)} className={`px-3 py-1.5 rounded-full text-[12px] font-bold ${isFollowing ? "bg-white text-black" : "bg-red-500 text-white"}`}>{isFollowing ? "✓ Following" : "+ Follow"}</button>}
              </div>
              <p className="text-[14px] mt-2">{v.caption || v.title || "SOT TOK - নিজের পরিচয় নিজেই তৈরি করো"}</p>
              <p className="text-[13px] text-white/70 mt-1">🎵 Original sound - SOT TOK</p>
            </div>
          </div>
        );
      })}

      {/* কমেন্ট - ভেতরেই আছে */}
      {commentsFor && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-end justify-center">
          <div className="bg-white text-black w-full max-w-[420px] rounded-t-2xl p-4 max-h-[60vh] overflow-y-auto">
            <div className="flex justify-between"><p className="font-bold">কমেন্ট • {commentsFor.caption || "SOT TOK"}</p><button onClick={() => setCommentsFor(null)}>❌</button></div>
            {comments.map((c: any) => <div key={c.id} className="flex gap-2 mt-3"><img src={profilesMap[c.user_id]?.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200"} className="h-8 w-8 rounded-full object-cover" alt="" /><div><p className="font-bold text-[13px]">{profilesMap[c.user_id]?.full_name || "SOT TOK User"}</p><p className="text-[13px]">{c.content}</p></div></div>)}
            <div className="flex gap-2 mt-4"><input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="কমেন্ট লেখো..." className="flex-1 border rounded-full px-3 py-2" /><button onClick={sendComment} className="bg-[#1877F2] text-white px-4 rounded-full font-bold">পাঠাও</button></div>
          </div>
        </div>
      )}

      {/* নিচে - Vigo স্টাইল */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-black flex justify-around py-2 border-t border-white/10 z-30">
        <button onClick={() => navigate({ to: "/feed" })} className="flex flex-col items-center"><span className="text-[22px]">🏠</span><span className="text-[11px]">হোম</span></button>
        <button onClick={() => navigate({ to: "/feed" })} className="flex flex-col items-center"><span className="text-[22px]">🔍</span><span className="text-[11px]">এক্সপ্লোরার</span></button>
        <button onClick={() => navigate({ to: "/create" })} className="bg-[#1877F2] px-5 py-1 rounded-xl text-[22px] font-bold">+</button>
        <button onClick={() => navigate({ to: "/live" })} className="flex flex-col items-center"><span className="text-[22px]">🔴</span><span className="text-[11px]">লাইভ</span></button>
        <button onClick={() => navigate({ to: "/profile" })} className="flex flex-col items-center"><span className="text-[22px]">👤</span><span className="text-[11px]">প্রোফাইল</span></button>
      </div>
    </div>
  );
}