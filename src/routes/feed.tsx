import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
export const Route = createFileRoute("/feed")({ component: AllInOne });
function AllInOne() {
  const { user } = useAuth();
  const [vids, setVids] = useState<any[]>([]); const [prof, setProf] = useState<any>({});
  const [page, setPage] = useState<"feed" | "profile" | "search">("feed");
  const [selUser, setSelUser] = useState<any>(null); const [tab, setTab] = useState("foryou");
  const [fol, setFol] = useState<string[]>([]); const [liked, setLiked] = useState<string[]>([]);
  const [q, setQ] = useState(""); const [cmt, setCmt] = useState<any>(null); const [txt, setTxt] = useState(""); const [cmts, setCmts] = useState<any[]>([]);
  useEffect(() => { (async () => {
    const { data: v } = await supabase.from("videos").select("*").order("created_at", { ascending: false }).limit(40); if (v) setVids(v);
    const { data: p } = await supabase.from("profiles").select("*"); if (p) { const m: any = {}; p.forEach((x: any) => m[x.id] = x); setProf(m); }
    if (user) {
      const { data: f } = await supabase.from("follows").select("following_id").eq("follower_id", user.id); if (f) setFol(f.map((x: any) => x.following_id));
      const { data: l } = await supabase.from("video_likes").select("video_id").eq("user_id", user.id); if (l) setLiked(l.map((x: any) => x.video_id));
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
  const openProfile = (u: any) => { setSelUser(u); setPage("profile"); };
  // 1st 2nd 3rd - আজকে কে কটা ভিডিও করেছে
  const cnt: any = {}; vids.forEach((x: any) => cnt[x.user_id] = (cnt[x.user_id] || 0) + 1);
  const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 3).map((id, i) => ({ id, c: cnt[id], r: i + 1, p: prof[id] }));
  const users = Object.values(prof).filter((u: any) => (u.full_name || "").toLowerCase().includes(q.toLowerCase()) || (u.username || "").toLowerCase().includes(q.toLowerCase()));
  const myVids = selUser ? vids.filter((v: any) => v.user_id === selUser.id) : [];

  // ===== প্রোফাইল পেজ - একই ফাইলের ভেতরে, তাই 404 আসবে না =====
  if (page === "profile" && selUser) return (
    <div className="mx-auto max-w-[420px] bg-white min-h-screen pb-20">
      <button onClick={() => setPage("feed")} className="p-3">⬅️ ফিরে যাও</button>
      <div className="flex flex-col items-center">
        <img src={selUser.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200"} className="h-24 w-24 rounded-full object-cover border-4 border-pink-100" alt="" />
        <p className="font-bold text-[20px] mt-2">{selUser.full_name || selUser.username}</p>
        <p className="text-[13px] text-gray-500">@{selUser.username} • SOT TOK ID: {selUser.sottok_id || selUser.username}</p>
        <p className="text-[13px] text-center px-4 mt-1">{selUser.bio || "SOT TOK - নিজের পরিচয় নিজেই তৈরি করো ❤️"}</p>
        {user?.id !== selUser.id && <button onClick={() => follow(selUser.id)} className={`px-6 py-2 rounded-full font-bold mt-3 ${fol.includes(selUser.id) ? "bg-gray-200" : "bg-red-500 text-white"}`}>{fol.includes(selUser.id) ? "✓ Following" : "+ Follow"}</button>}
      </div>
      <p className="font-bold p-3">ভিডিও • {myVids.length}টা</p>
      <div className="grid grid-cols-3 gap-[2px]">{myVids.map((v: any) => <video key={v.id} src={v.video_url} className="aspect-[3/4] object-cover w-full" muted playsInline onClick={(e: any) => e.target.play()} />)}</div>
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-white flex justify-around py-2 border-t"><button onClick={() => setPage("feed")}>🏠 হোম</button><button onClick={() => setPage("search")}>🔍 এক্সপ্লোরার</button><button onClick={() => setPage("feed")}>👤 প্রোফাইল</button></div>
    </div>
  );

  // ===== সার্চ পেজ - একই ফাইলের ভেতরে =====
  if (page === "search") return (
    <div className="mx-auto max-w-[420px] bg-white min-h-screen pb-20">
      <div className="p-3 flex gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 সার্চ করো..." className="flex-1 border rounded-full px-4 py-2" /><button onClick={() => setPage("feed")}>❌</button></div>
      <div className="mx-3 bg-gradient-to-r from-red-500 via-yellow-400 to-green-500 text-white rounded-2xl p-4 text-center"><p className="text-[22px] font-bold">🎉 Happy New Year 2026 🎉</p><p className="text-[13px]">SOT TOK পরিবারের পক্ষ থেকে শুভ নববর্ষ ❤️</p><p className="text-[12px] mt-1">আজ মোট ভিডিও: {vids.length}টা</p></div>
      <p className="font-bold p-3">🏆 আজকের Top 3</p>
      {top.map((t: any) => <div key={t.id} onClick={() => openProfile(t.p)} className="mx-3 flex items-center gap-3 bg-yellow-50 p-2 rounded-xl mb-2"><span className="text-[22px]">{t.r === 1 ? "🥇" : t.r === 2 ? "🥈" : "🥉"}</span><img src={t.p?.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200"} className="h-10 w-10 rounded-full object-cover" alt="" /><div className="flex-1"><p className="font-bold text-[14px]">{t.p?.full_name || "User"}</p><p className="text-[12px] text-gray-500">আজ {t.c}টা ভিডিও</p></div><b>{t.r === 1 ? "1st" : t.r === 2 ? "2nd" : "3rd"}</b></div>)}
      <p className="font-bold p-3">🎵 Lip-sync করো - তাদের মিউজিক নিয়ে</p>
      <div className="grid grid-cols-2 gap-2 px-3">{vids.map((v: any) => <div key={v.id} className="relative rounded-xl overflow-hidden"><video src={v.video_url} className="w-full aspect-[3/4] object-cover" muted playsInline onClick={(e: any) => e.target.play()} /><button onClick={() => toast.success("এই মিউজিকে Lip-sync শুরু ❤️")} className="absolute bottom-2 left-2 right-2 bg-[#1877F2] text-white text-[12px] py-1.5 rounded-full font-bold">🎤 Lip-sync করো</button></div>)}</div>
      <p className="font-bold p-3">👤 সবাইকে খুঁজে দেখো</p>
      {users.map((u: any) => <div key={u.id} onClick={() => openProfile(u)} className="flex items-center gap-3 px-3 py-2"><img src={u.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200"} className="h-11 w-11 rounded-full object-cover" alt="" /><div className="flex-1"><p className="font-bold text-[14px]">{u.full_name || u.username}</p><p className="text-[12px] text-gray-500">@{u.username} • SOT TOK ID: {u.sottok_id || u.username}</p></div><span>›</span></div>)}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-white flex justify-around py-2 border-t"><button onClick={() => setPage("feed")}>🏠 হোম</button><button onClick={() => setPage("search")}>🔍 এক্সপ্লোরার</button><button onClick={() => setPage("feed")}>👤 প্রোফাইল</button></div>
    </div>
  );

  // ===== হোম / ফিড =====
  if (!vids.length) return <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex items-center justify-center">লোডিং...</div>;
  return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative">
      <div className="absolute top-0 left-0 right-0 z-20 flex justify-center gap-6 pt-3"><button onClick={() => setTab("following")} className={tab === "following" ? "font-bold" : "text-white/60"}>Following</button><button onClick={() => setTab("foryou")} className={tab === "foryou" ? "font-bold" : "text-white/60"}>For You</button></div>
      {shown.map((v: any) => {
        const o = prof[v.user_id] || {}; const name = o.full_name || o.username || "SOT TOK User"; const av = o.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200";
        const isF = fol.includes(v.user_id); const isL = liked.includes(v.id);
        return (
          <div key={v.id} className="h-[100vh] relative">
            <video src={v.video_url} className="w-full h-full object-cover" autoPlay muted loop playsInline preload="auto" />
            <span className="absolute top-14 right-3 bg-black/50 px-3 py-1 rounded-full text-[12px]">Tap for sound</span>
            <span className="absolute top-24 left-3 bg-black/60 px-3 py-1.5 rounded-full text-[13px] font-bold">🏆 আজকের Top 1</span>
            <div className="absolute right-3 bottom-32 flex flex-col items-center gap-4">
              <div className="relative"><img src={av} onClick={() => openProfile(o)} className="h-12 w-12 rounded-full border-2 border-white object-cover" alt="" />{user?.id !== v.user_id && <button onClick={() => follow(v.user_id)} className={`absolute -bottom-2 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full font-bold ${isF ? "bg-white text-red-500" : "bg-red-500"}`}>{isF ? "✓" : "+"}</button>}</div>
              <button onClick={() => like(v.id)} className="flex flex-col items-center"><span className="text-[32px]">{isL ? "❤️" : "🤍"}</span><span className="text-[12px]">{(v.likes_count || 0) + (isL ? 1 : 0)}</span></button>
              <button onClick={() => openC(v)} className="flex flex-col items-center"><span className="text-[32px]">💬</span><span className="text-[12px]">{v.comments_count || 0}</span></button>
              <button onClick={() => toast.success("শেয়ার হয়ে গেছে")} className="flex flex-col items-center"><span className="text-[30px]">↗️</span><span className="text-[12px]">Share</span></button>
              <button onClick={() => { const a = document.createElement("a"); a.href = v.video_url; a.download = `SOTTOK-${v.id}.mp4`; a.click(); toast.success("ডাউনলোড হয়ে গেছে ❤️"); }} className="flex flex-col items-center"><span className="text-[30px]">⬇️</span><span className="text-[12px]">ডাউনলোড</span></button>
            </div>
            <div className="absolute left-3 bottom-24 right-20">
              <div className="flex items-center gap-2"><img src={av} onClick={() => openProfile(o)} className="h-9 w-9 rounded-full border-2 border-white object-cover" alt="" /><div className="flex-1"><p className="font-bold">{name}</p><p className="text-[12px] text-white/70">@{o.username || "sottok_user"} • SOT TOK ID: {o.sottok_id || o.username}</p></div>{user?.id !== v.user_id && <button onClick={() => follow(v.user_id)} className={`px-3 py-1.5 rounded-full text-[12px] font-bold ${isF ? "bg-white text-black" : "bg-red-500"}`}>{isF ? "✓ Following" : "+ Follow"}</button>}</div>
              <p className="text-[14px] mt-2">{v.caption || "SOT TOK - নিজের পরিচয় নিজেই তৈরি করো"}</p><p className="text-[13px] text-white/70">🎵 Original sound - SOT TOK</p>
            </div>
          </div>
        );
      })}
      {cmt && <div className="fixed inset-0 bg-black/70 z-50 flex items-end justify-center"><div className="bg-white text-black w-full max-w-[420px] rounded-t-2xl p-4 max-h-[60vh] overflow-y-auto"><div className="flex justify-between"><b>কমেন্ট</b><button onClick={() => setCmt(null)}>❌</button></div>{cmts.map((c: any) => <p key={c.id} className="mt-2 text-[14px]"><b>{prof[c.user_id]?.full_name || "User"}: </b>{c.content}</p>)}<div className="flex gap-2 mt-3"><input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="কমেন্ট লেখো..." className="flex-1 border rounded-full px-3 py-2" /><button onClick={sendC} className="bg-[#1877F2] text-white px-4 rounded-full font-bold">পাঠাও</button></div></div></div>}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-black flex justify-around py-2 border-t border-white/10 z-30">
        <button onClick={() => setPage("feed")} className="flex flex-col items-center"><span className="text-[22px]">🏠</span><span className="text-[11px]">হোম</span></button>
        <button onClick={() => setPage("search")} className="flex flex-col items-center"><span className="text-[22px]">🔍</span><span className="text-[11px]">এক্সপ্লোরার</span></button>
        <button onClick={() => toast.success("Create খুলছে...")} className="bg-[#1877F2] px-5 py-1 rounded-xl text-[22px] font-bold">+</button>
        <button onClick={() => setPage("search")} className="flex flex-col items-center"><span className="text-[22px]">🔔</span><span className="text-[11px]">ইনবক্স</span></button>
        <button onClick={() => { if (user) openProfile(prof[user.id] || { id: user.id }); }} className="flex flex-col items-center"><span className="text-[22px]">👤</span><span className="text-[11px]">প্রোফাইল</span></button>
      </div>
    </div>
  );
}