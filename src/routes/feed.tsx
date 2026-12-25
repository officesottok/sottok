import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
export const Route = createFileRoute("/feed")({ component: Home });
function Home() {
  const nav = useNavigate(); const { user } = useAuth();
  const [vids, setVids] = useState<any[]>([]); const [prof, setProf] = useState<any>({});
  const [tab, setTab] = useState("foryou"); const [fol, setFol] = useState<string[]>([]);
  const [liked, setLiked] = useState<string[]>([]); const [cmt, setCmt] = useState<any>(null);
  const [txt, setTxt] = useState(""); const [cmts, setCmts] = useState<any[]>([]);
  useEffect(() => { (async () => {
    const { data: v } = await supabase.from("videos").select("*").order("created_at", { ascending: false }).limit(30);
    if (v) setVids(v);
    const { data: p } = await supabase.from("profiles").select("*");
    if (p) { const m: any = {}; p.forEach((x: any) => m[x.id] = x); setProf(m); }
    if (user) {
      const { data: f } = await supabase.from("follows").select("following_id").eq("follower_id", user.id);
      if (f) setFol(f.map((x: any) => x.following_id));
      const { data: l } = await supabase.from("video_likes").select("video_id").eq("user_id", user.id);
      if (l) setLiked(l.map((x: any) => x.video_id));
    }
  })(); }, [user]);
  const shown = tab === "following" && user ? vids.filter((v: any) => fol.includes(v.user_id)) : vids;
  const follow = async (id: string) => {
    if (!user) return toast.error("Login করো");
    if (fol.includes(id)) { await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", id); setFol(fol.filter((x) => x !== id)); }
    else { await supabase.from("follows").insert({ follower_id: user.id, following_id: id }); setFol([...fol, id]); toast.success("Follow করলে ❤️"); }
  };
  const like = async (id: string) => {
    if (!user) return toast.error("Login করো");
    if (liked.includes(id)) { await supabase.from("video_likes").delete().eq("user_id", user.id).eq("video_id", id); setLiked(liked.filter((x) => x !== id)); }
    else { await supabase.from("video_likes").insert({ user_id: user.id, video_id: id }); setLiked([...liked, id]); }
  };
  const openC = async (v: any) => { setCmt(v); const { data } = await supabase.from("video_comments").select("*").eq("video_id", v.id).order("created_at", { ascending: false }); if (data) setCmts(data); };
  const sendC = async () => { if (!user || !txt.trim()) return; await supabase.from("video_comments").insert({ video_id: cmt.id, user_id: user.id, content: txt }); setTxt(""); openC(cmt); };
  if (!vids.length) return <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex items-center justify-center">লোডিং...</div>;
  return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative">
      <div className="absolute top-0 left-0 right-0 z-20 flex justify-center gap-6 pt-3">
        <button onClick={() => setTab("following")} className={tab === "following" ? "font-bold" : "text-white/60"}>Following</button>
        <button onClick={() => setTab("foryou")} className={tab === "foryou" ? "font-bold" : "text-white/60"}>For You</button>
      </div>
      {shown.map((v: any) => {
        const o = prof[v.user_id] || {}; const name = o.full_name || o.username || "SOT TOK User";
        const av = o.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200";
        const isF = fol.includes(v.user_id); const isL = liked.includes(v.id);
        return (
          <div key={v.id} className="h-[100vh] relative">
            <video src={v.video_url} className="w-full h-full object-cover" autoPlay muted loop playsInline preload="auto" />
            <span className="absolute top-14 right-3 bg-black/50 px-3 py-1 rounded-full text-[12px]">Tap for sound</span>
            <span className="absolute top-24 left-3 bg-black/60 px-3 py-1.5 rounded-full text-[13px] font-bold">🏆 আজকের Top 1</span>
            <div className="absolute right-3 bottom-32 flex flex-col items-center gap-4">
              <div className="relative"><img src={av} onClick={() => nav({ to: `/user/${v.user_id}` })} className="h-12 w-12 rounded-full border-2 border-white object-cover" alt="" />
                {user?.id !== v.user_id && <button onClick={() => follow(v.user_id)} className={`absolute -bottom-2 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full font-bold ${isF ? "bg-white text-red-500" : "bg-red-500"}`}>{isF ? "✓" : "+"}</button>}</div>
              <button onClick={() => like(v.id)} className="flex flex-col items-center"><span className="text-[32px]">{isL ? "❤️" : "🤍"}</span><span className="text-[12px]">{(v.likes_count || 0) + (isL ? 1 : 0)}</span></button>
              <button onClick={() => openC(v)} className="flex flex-col items-center"><span className="text-[32px]">💬</span><span className="text-[12px]">{v.comments_count || 0}</span></button>
              <button onClick={() => toast.success("শেয়ার হয়ে গেছে")} className="flex flex-col items-center"><span className="text-[30px]">↗️</span><span className="text-[12px]">Share</span></button>
              <button onClick={() => { const a = document.createElement("a"); a.href = v.video_url; a.download = `SOTTOK-${v.id}.mp4`; a.click(); toast.success("ডাউনলোড হয়ে গেছে ❤️"); }} className="flex flex-col items-center"><span className="text-[30px]">⬇️</span><span className="text-[12px]">ডাউনলোড</span></button>
            </div>
            <div className="absolute left-3 bottom-24 right-20">
              <div className="flex items-center gap-2"><img src={av} className="h-9 w-9 rounded-full border-2 border-white object-cover" alt="" />
                <div className="flex-1"><p className="font-bold">{name}</p><p className="text-[12px] text-white/70">@{o.username || "sottok_user"} • SOT TOK ID: {o.sottok_id || o.username}</p></div>
                {user?.id !== v.user_id && <button onClick={() => follow(v.user_id)} className={`px-3 py-1.5 rounded-full text-[12px] font-bold ${isF ? "bg-white text-black" : "bg-red-500"}`}>{isF ? "✓ Following" : "+ Follow"}</button>}</div>
              <p className="text-[14px] mt-2">{v.caption || "SOT TOK - নিজের পরিচয় নিজেই তৈরি করো"}</p>
              <p className="text-[13px] text-white/70">🎵 Original sound - SOT TOK</p>
            </div>
          </div>
        );
      })}
      {cmt && <div className="fixed inset-0 bg-black/70 z-50 flex items-end justify-center"><div className="bg-white text-black w-full max-w-[420px] rounded-t-2xl p-4 max-h-[60vh] overflow-y-auto"><div className="flex justify-between"><b>কমেন্ট</b><button onClick={() => setCmt(null)}>❌</button></div>{cmts.map((c: any) => <p key={c.id} className="mt-2 text-[14px]"><b>{prof[c.user_id]?.full_name || "User"}: </b>{c.content}</p>)}<div className="flex gap-2 mt-3"><input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="কমেন্ট লেখো..." className="flex-1 border rounded-full px-3 py-2" /><button onClick={sendC} className="bg-[#1877F2] text-white px-4 rounded-full font-bold">পাঠাও</button></div></div></div>}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-black flex justify-around py-2 border-t border-white/10 z-30">
        <button onClick={() => nav({ to: "/feed" })} className="flex flex-col items-center"><span className="text-[22px]">🏠</span><span className="text-[11px]">হোম</span></button>
        <button onClick={() => nav({ to: "/feed" })} className="flex flex-col items-center"><span className="text-[22px]">🔍</span><span className="text-[11px]">এক্সপ্লোরার</span></button>
        <button onClick={() => nav({ to: "/create" })} className="bg-[#1877F2] px-5 py-1 rounded-xl text-[22px] font-bold">+</button>
        <button onClick={() => nav({ to: "/feed" })} className="flex flex-col items-center"><span className="text-[22px]">🔔</span><span className="text-[11px]">ইনবক্স</span></button>
        <button onClick={() => nav({ to: "/profile" })} className="flex flex-col items-center"><span className="text-[22px]">👤</span><span className="text-[11px]">প্রোফাইল</span></button>
      </div>
    </div>
  );
}