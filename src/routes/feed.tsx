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
  const [downloading, setDownloading] = useState<string | null>(null);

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

  // প্রথম ভিডিও আগে লোড হবে - ফার্স্ট চলবে
  useEffect(() => {
    if (videos.length > 0 && videos[0]?.video_url) {
      const link = document.createElement("link");
      link.rel = "preload"; link.as = "video"; link.href = videos[0].video_url;
      document.head.appendChild(link);
    }
  }, [videos]);

  const shown = tab === "following" && user ? videos.filter((v: any) => following.includes(v.user_id)) : videos;

  const onFollow = async (id: string, name: string) => {
    if (!user) return toast.error("আগে Login করো");
    const isF = following.includes(id);
    if (isF) { await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", id); setFollowing(following.filter((x) => x !== id)); toast.success(`${name} কে Unfollow করলে`); }
    else { await supabase.from("follows").insert({ follower_id: user.id, following_id: id }); setFollowing([...following, id]); toast.success(`${name} কে Follow করলে ❤️`); }
  };

  const onLike = async (id: string) => {
    if (!user) return toast.error("আগে Login করো");
    const isL = liked.includes(id);
    if (isL) { await supabase.from("video_likes").delete().eq("user_id", user.id).eq("video_id", id); setLiked(liked.filter((x) => x !== id)); }
    else { await supabase.from("video_likes").insert({ user_id: user.id, video_id: id }); setLiked([...liked, id]); }
  };

  const openComments = async (v: any) => {
    setCommentsFor(v);
    const { data } = await supabase.from("video_comments").select("*").eq("video_id", v.id).order("created_at", { ascending: false });
    if (data) setComments(data);
  };
  const sendComment = async () => {
    if (!user || !commentText.trim() || !commentsFor) return;
    await supabase.from("video_comments").insert({ video_id: commentsFor.id, user_id: user.id, content: commentText });
    setCommentText(""); openComments(commentsFor); toast.success("কমেন্ট হয়ে গেছে ❤️");
  };

  // ===== ডাউনলোড - SOT TOK ওয়াটারমার্ক সহ - Vigo মতো =====
  const downloadWithWatermark = async (v: any) => {
    try {
      setDownloading(v.id); toast.success("ডাউনলোড হচ্ছে... ওয়াটারমার্ক লাগানো হচ্ছে ⏳");
      const video = document.createElement("video");
      video.src = v.video_url; video.crossOrigin = "anonymous"; video.muted = true; video.playsInline = true;
      await new Promise((res) => { video.onloadedmetadata = () => res(true); });
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 720; canvas.height = video.videoHeight || 1280;
      const ctx = canvas.getContext("2d")!;
      const stream = (canvas as any).captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
      const chunks: any[] = []; recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = `SOTTOK-${v.id}.webm`; a.click();
        URL.revokeObjectURL(url); setDownloading(null); toast.success("ডাউনলোড হয়ে গেছে ❤️ SOT TOK ওয়াটারমার্ক সহ");
      };
      video.play(); recorder.start();
      const draw = () => {
        if (video.ended || video.paused) { recorder.stop(); return; }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        // SOT TOK ওয়াটারমার্ক - ডান নিচে + মাঝখানে হালকা
        ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(canvas.width - 260, canvas.height - 70, 240, 50);
        ctx.fillStyle = "#fff"; ctx.font = `bold 28px Arial`; ctx.fillText("SOT TOK", canvas.width - 240, canvas.height - 35);
        ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.font = `bold 36px Arial`; ctx.fillText("SOT TOK", 20, 50);
        requestAnimationFrame(draw);
      };
      draw();
    } catch { setDownloading(null); // যদি ওয়াটারমার্কে আটকে যায়, তাহলে এমনিই ডাউনলোড হবে
      const a = document.createElement("a"); a.href = v.video_url; a.download = `SOTTOK-${v.id}.mp4`; a.target = "_blank"; a.click(); toast.success("ডাউনলোড হয়ে গেছে ❤️");
    }
  };

  if (videos.length === 0) return <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex items-center justify-center">লোডিং... ⏳</div>;

  return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative">
      <div className="absolute top-0 left-0 right-0 z-20 flex justify-center gap-6 pt-3">
        <button onClick={() => setTab("following")} className={`text-[17px] ${tab === "following" ? "font-bold" : "text-white/60"}`}>Following</button>
        <button onClick={() => setTab("foryou")} className={`text-[17px] ${tab === "foryou" ? "font-bold" : "text-white/60"}`}>For You</button>
      </div>

      {shown.map((v: any) => {
        const owner = profilesMap[v.user_id] || {};
        const name = owner.full_name || owner.username || "SOT TOK User";
        const uname = owner.username || owner.sottok_id || "sottok_user";
        const avatar = owner.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200";
        const isFollowing = following.includes(v.user_id);
        const isLiked = liked.includes(v.id);
        return (
          <div key={v.id} className="h-[100vh] relative">
            {v.video_url ? <video src={v.video_url} className="w-full h-full object-cover" autoPlay muted loop playsInline preload="auto" poster={v.thumbnail_url || ""} onCanPlay={(e: any) => e.target.play().catch(() => {})} /> : <img src={v.thumbnail_url || "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800"} className="w-full h-full object-cover" alt="" />}
            <span className="absolute top-14 right-3 bg-black/50 px-3 py-1 rounded-full text-[12px]">Tap for sound</span>
            <div className="absolute right-3 bottom-32 flex flex-col items-center gap-4">
              <div className="relative">
                <img src={avatar} onClick={() => navigate({ to: `/user/${v.user_id}` })} className="h-12 w-12 rounded-full object-cover border-2 border-white" alt="" />
                {user?.id !== v.user_id && <button onClick={() => onFollow(v.user_id, name)} className={`absolute -bottom-2 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full flex items-center justify-center text-[14px] font-bold ${isFollowing ? "bg-white text-red-500" : "bg-red-500 text-white"}`}>{isFollowing ? "✓" : "+"}</button>}
              </div>
              <button onClick={() => onLike(v.id)} className="flex flex-col items-center"><span className="text-[32px]">{isLiked ? "❤️" : "🤍"}</span><span className="text-[12px]">{(v.likes_count || v.likes || 0) + (isLiked ? 1 : 0)}</span></button>
              <button onClick={() => openComments(v)} className="flex flex-col items-center"><span className="text-[32px]">💬</span><span className="text-[12px]">{v.comments_count || 0}</span></button>
              <button onClick={() => toast.success("শেয়ার হয়ে গেছে")} className="flex flex-col items-center"><span className="text-[30px]">↗️</span><span className="text-[12px]">Share</span></button>
              <button onClick={() => downloadWithWatermark(v)} className="flex flex-col items-center"><span className="text-[30px]">⬇️</span><span className="text-[12px]">{downloading === v.id ? "হচ্ছে..." : "ডাউনলোড"}</span></button>
            </div>
            <div className="absolute left-3 bottom-24 right-20">
              <div className="flex items-center gap-2">
                <img src={avatar} onClick={() => navigate({ to: `/user/${v.user_id}` })} className="h-9 w-9 rounded-full object-cover border-2 border-white" alt="" />
                <div className="flex-1"><p className="font-bold text-[16px]">{name}</p><p className="text-[12px] text-white/70">@{uname} • SOT TOK ID: {owner.sottok_id || uname}</p></div>
                {user?.id !== v.user_id && <button onClick={() => onFollow(v.user_id, name)} className={`px-3 py-1.5 rounded-full text-[12px] font-bold ${isFollowing ? "bg-white text-black" : "bg-red-500 text-white"}`}>{isFollowing ? "✓ Following" : "+ Follow"}</button>}
              </div>
              <p className="text-[14px] mt-2">{v.caption || v.title || "SOT TOK - নিজের পরিচয় নিজেই তৈরি করো"}</p>
              <p className="text-[13px] text-white/70 mt-1">🎵 Original sound - SOT TOK</p>
            </div>
          </div>
        );
      })}

      {commentsFor && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-end justify-center">
          <div className="bg-white text-black w-full max-w-[420px] rounded-t-2xl p-4 max-h-[60vh] overflow-y-auto">
            <div className="flex justify-between"><p class