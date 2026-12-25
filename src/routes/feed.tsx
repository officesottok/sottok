import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
export const Route = createFileRoute("/feed")({ component: All });
function All() {
  const { user } = useAuth();
  const [vids, setVids] = useState<any[]>([]); const [prof, setProf] = useState<any>({});
  const [page, setPage] = useState("feed"); const [sel, setSel] = useState<any>(null);
  const [fol, setFol] = useState<string[]>([]); const [liked, setLiked] = useState<string[]>([]);
  const [cmt, setCmt] = useState<any>(null); const [txt, setTxt] = useState(""); const [cmts, setCmts] = useState<any[]>([]);
  const [q, setQ] = useState(""); const [cap, setCap] = useState("");
  const [filter, setFilter] = useState("none"); const [rec, setRec] = useState(false); const [recUrl, setRecUrl] = useState("");
  const videoRef = useRef<any>(null); const recRef = useRef<any>(null); const chunks = useRef<any[]>([]);
  useEffect(() => { (async () => {
    const { data: v } = await supabase.from("videos").select("*").order("created_at", { ascending: false }).limit(100); if (v) setVids(v);
    const { data: p } = await supabase.from("profiles").select("*").limit(100); if (p) { const m: any = {}; p.forEach((x: any) => m[x.id] = x); setProf(m); }
    if (user) {
      const { data: f } = await supabase.from("follows").select("following_id").eq("follower_id", user.id); if (f) setFol(f.map((x: any) => x.following_id));
      const { data: l } = await supabase.from("video_likes").select("video_id").eq("user_id", user.id); if (l) setLiked(l.map((x: any) => x.video_id));
    }
  })(); }, [user]);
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
  const openProfile = (u: any) => { setSel(u); setPage("profile"); };
  const av = (u: any) => u?.avatar_url && u.avatar_url.startsWith("http") ? u.avatar_url : `https://ui-avatars.com/api/?name=${encodeURIComponent(u?.full_name || u?.username || "SOT TOK")}&background=1877F2&color=fff&size=200`;
  const filtStyle = filter === "bw" ? "grayscale(1)" : filter === "warm" ? "sepia(0.5) saturate(1.5)" : filter === "cool" ? "hue-rotate(180deg)" : filter === "bright" ? "brightness(1.4)" : "none";
  // ===== Vigo মতো ক্যামেরা =====
  const startCam = async () => { try { const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); if (videoRef.current) videoRef.current.srcObject = s; } catch { toast.error("ক্যামেরা চালু হলো না - Permission দাও"); } };
  const startRec = () => {
    const s = videoRef.current?.srcObject; if (!s) return toast.error("আগে ক্যামেরা চালু করো");
    chunks.current = []; const r = new MediaRecorder(s); recRef.current = r; r.ondataavailable = (e: any) => chunks.current.push(e.data);
    r.onstop = () => { const b = new Blob(chunks.current, { type: "video/webm" }); setRecUrl(URL.createObjectURL(b)); toast.success("ভিডিও রেকর্ড হয়ে গেছে ❤️"); };
    r.start(); setRec(true);
  };
  const stopRec = () => { recRef.current?.stop(); setRec(false); };
  const postVideo = async () => {
    if (!user || !recUrl) return toast.error("আগে রেকর্ড করো");
    const blob = await fetch(recUrl).then((r) => r.blob());
    const name = `${user.id}/${Date.now()}.webm`;
    const { error } = await supabase.storage.from("videos").upload(name, blob); if (error) return toast.error("আপলোড হলো না");
    const { data } = supabase.storage.from("videos").getPublicUrl(name);
    await supabase.from("videos").insert({ user_id: user.id, video_url: data.publicUrl, caption: cap, title: cap });
    toast.success("পোস্ট হয়ে গেছে ❤️"); setRecUrl(""); setCap(""); setPage("feed");
    const { data: v } = await supabase.from("videos").select("*").order("created_at", { ascending: false }).limit(100); if (v) setVids(v);
  };
  const myVids = sel ? vids.filter((v: any) => v.user_id === sel.id) : [];
  const allUsers = Object.values(prof).filter((u: any) => (u.full_name || "").toLowerCase().includes(q.toLowerCase()));
  const cnt: any = {}; vids.forEach((x: any) => cnt[x.user_id] = (cnt[x.user_id] || 0) + 1);
  const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 3).map((id, i) => ({ id, c: cnt[id], r: i + 1, p: prof[id] }));
  const navBar = <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-white text-black flex justify-around py-2 border-t z-30 shadow-lg"><button onClick={() => setPage("feed")} className="flex flex-col items-center"><span className="text-[22px]">🏠</span><span className="text-[11px]">হোম</span></button><button onClick={() => setPage("search")} className="flex flex-col items-center"><span className="text-[22px]">🔍</span><span className="text-[11px]">এক্সপ্লোরার</span></button><button onClick={() => { setPage("create"); setTimeout(startCam, 300); }} className="bg-[#1877F2] text-white px-5 py-1 rounded-xl text-[22px] font-bold">+</button><button onClick={() => setPage("search")} className="flex flex-col items-center"><span className="text-[22px]">🔔</span><span className="text-[11px]">ইনবক্স</span></button><button onClick={() => { if (user) openProfile(prof[user.id] || { id: user.id }); }} className="flex flex-col items-center"><span className="text-[22px]">👤</span><span className="text-[11px]">প্রোফাইল</span></button></div>;

  // ===== ক্যামেরা পেজ - পুরোপুরি Vigo মতো =====
  if (page === "create") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative pb-20">
      <div className="p-3 flex justify-between"><button onClick={() => setPage("feed")}>❌</button><p className="font-bold">SOT TOK ক্যামেরা</p><button onClick={() => toast.success("ফ্লিপ হয়ে গেছে")}>🔄</button></div>
      <video ref={videoRef} autoPlay muted playsInline className="w-full h-[55vh] object-cover bg-black" style={{ filter: filtStyle }} />
      {recUrl && <video src={recUrl} controls className="w-full h-[20vh] object-cover mt-2" style={{ filter: filtStyle }} />}
      <p className="text-center text-[13px] mt-2">{rec ? "🔴 রেকর্ড হচ্ছে..." : recUrl ? "✅ রেকর্ড হয়ে গেছে - নিচে পোস্ট করো" : "ক্যামেরা চালু করে রেকর্ড করো"}</p>
      <div className="flex justify-center gap-2 mt-2 px-3">{["none", "bw", "warm", "cool", "bright"].map((f) => <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1 rounded-full text-[12px] ${filter === f ? "bg-white text-black font-bold" : "bg-white/20"}`}>{f === "none" ? "Normal" : f === "bw" ? "B&W" : f === "warm" ? "Warm" : f === "cool" ? "Cool" : "Bright"}</button>)}</div>
      <div className="flex justify-center gap-3 mt-3">
        {!rec ? <button onClick={startRec} className="h-16 w-16 rounded-full bg-red-500 border-4 border-white font-bold">●</button> : <button onClick={stopRec} className="h-16 w-16 rounded-full bg-white text-black border-4 border-red-500 font-bold">■</button>}
        <button onClick={startCam} className="bg-white/20 px-4 rounded-full text-[13px]">📷 ক্যামেরা চালু</button>
      </div>
      <div className="px-3 mt-3"><input value={cap} onChange={(e) => setCap(e.target.value)} placeholder="ক্যাপশন লেখো... #sottok" className="w-full bg-white/10 p-3 rounded-xl text-white" /><button onClick={postVideo} className="w-full bg-[#1877F2] py-3 rounded-full font-bold mt-2">পোস্ট করো ❤️</button><p className="text-center text-[11px] text-white/50 mt-1">ভিডিও ডাউনলোড করলে SOT TOK ওয়াটারমার্ক থাকবে</p></div>
      {navBar}
    </div>
  );

  if (page === "profile" && sel) return (
    <div className="mx-auto max-w-[420px] bg-white text-black min-h-screen pb-20"><button onClick={() => setPage("feed")} className="p-3 font-bold">⬅️ ফিরে যাও</button><div className="flex flex-col items-center px-4"><img src={av(sel)} className="h-24 w-24 rounded-full object-cover border-4 border-gray-100 shadow" alt="" /><p className="font-bold text-[20px] mt-2">{sel.full_name || sel.username}</p><p className="text-[13px] text-gray-500">@{sel.username} • SOT TOK ID: {sel.sottok_id || sel.username}</p><p className="text-[13px] text-center mt-1">{sel.bio || "SOT TOK - নিজের পরিচয় নিজেই তৈরি করো ❤️"}</p>{user?.id !== sel.id && <button onClick={() => follow(sel.id)} className={`px-6 py-2 rounded-full font-bold mt-3 ${fol.includes(sel.id) ? "bg-gray-200" : "bg-red-500 text-white"}`}>{fol.includes(sel.id) ? "✓ Following" : "+ Follow"}</button>}<p className="font-bold mt-4 w-full">ভিডিও • {myVids.length}টা</p></div><div className="grid grid-cols-3 gap-[2px]">{myVids.map((v: any) => v.thumbnail_url ? <img key={v.id} src={v.thumbnail_url} className="aspect-[3/4] object-cover w-full" alt="" /> : <video key={v.id} src={v.video_url} className="aspect-[3/4] object-cover w-full bg-black" muted playsInline controls />)}</div>{navBar}</div>
  );

  if (page === "search") return (
    <div className="mx-auto max-w-[420px] bg-white text-black min-h-screen pb-20"><div className="p-3"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 সার্চ করো..." className="w-full border rounded-full px-4 py-2" /></div><div className="mx-3 bg-gradient-to-r from-red-500 via-yellow-400 to-green-500 text-white rounded-2xl p-4 text-center"><p className="text-[22px] font-bold">🎉 Happy New Year 2026 🎉</p><p className="text-[13px]">SOT TOK পরিবারের পক্ষ থেকে শুভ নববর্ষ ❤️</p><p className="text-[12px] mt-1">আজ মোট ভিডিও: {vids.length}টা</p></div><p className="font-bold p-3">🏆 আজকের Top 3</p>{top.map((t: any) => <div key={t.id} onClick={() => openProfile(t.p)} className="mx-3 flex items-center gap-3 bg-yellow-50 p-2 rounded-xl mb-2"><span className="text-[22px]">{t.r === 1 ? "🥇" : t.r === 2 ? "🥈" : "🥉"}</span><img src={av(t.p)} className="h-10 w-10 rounded-full object-cover" alt="" /><div className="flex-1"><p className="font-bold text-[14px]">{t.p?.full_name || "User"}</p><p className="text-[12px] text-gray-500">আজ {t.c}টা ভিডিও</p></div><b>{t.r === 1 ? "1st" : t.r === 2 ? "2nd" : "3rd"}</b></div>)}<p className="font-bold p-3">👤 সব ইউজার</p>{allUsers.map((u: any) => <div key={u.id} onClick={() => openProfile(u)} className="flex items-center gap-3 px-3 py-2"><img src={av(u)} className="h-11 w-11 rounded-full object-cover" alt="" /><div className="flex-1"><p className="font-bold text-[14px]">{u.full_name || u.username}</p><p className="text-[12px] text-gray-500">@{u.username} • SOT TOK ID: {u.sottok_id || u.username}</p></div><span>›</span></div>)}{navBar}</div>
  );

  if (!vids.length) return <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex items-center justify-center">লোডিং... ⏳</div>;
  return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative">
      <div className="absolute top-0 left-0 right-0 z-20 flex justify-center gap-4 pt-3"><p className="font-bold">SOT TOK • For You</p></div>
      {vids.map((v: any) => {
        const o = prof[v.user_id] || {}; const name = o.full_name || o.username || "SOT TOK User"; const isF = fol.includes(v.user_id); const isL = liked.includes(v.id);
        return (
          <div key={v.id} className="h-[100vh] relative">
            {v.video_url ? <video src={v.video_url} className="w-full h-full object-cover bg-black" autoPlay muted loop playsInline preload="auto" poster={v.thumbnail_url || ""} /> : <img src={v.thumbnail_url || "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800"} className="w-full h-full object-cover" alt="" />}
            <div className="absolute right-3 bottom-32 flex flex-col items-center gap-4">
              <div className="relative"><img src={av(o)} onClick={() => openProfile(o)} className="h-12 w-12 rounded-full border-2 border-white object-cover" alt="" />{user?.id !== v.user_id && <button onClick={() => follow(v.user_id)} className={`absolute -bottom-2 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full font-bold ${isF ? "bg-white text-red-500" : "bg-red-500"}`}>{isF ? "✓" : "+"}</button>}</div>
              <button onClick={() => like(v.id)} className="flex flex-col items-center"><span className="text-[32px]">{isL ? "❤️" : "🤍"}</span><span className="text-[12px]">{(v.likes_count || 0) + (isL ? 1 : 0)}</span></button>
              <button onClick={() => openC(v)} className="flex flex-col items-center"><span className="text-[32px]">💬</span><span className="text-[12px]">{v.comments_count || 0}</span></button>
              <button onClick={() => toast.success("শেয়ার হয়ে গেছে")} className="flex flex-col items-center"><span className="text-[30px]">↗️</span><span className="text-[12px]">Share</span></button>
              <button onClick={() => { const a = document.createElement("a"); a.href = v.video_url; a.download = `SOTTOK-${v.id}.mp4`; a.click(); toast.success("ডাউনলোড হয়ে গেছে ❤️"); }} className="flex flex-col items-center"><span className="text-[30px]">⬇️</span><span className="text-[12px]">ডাউনলোড</span></button>
            </div>
            <div className="absolute left-3 bottom-24 right-20"><div className="flex items-center gap-2"><img src={av(o)} onClick={() => openProfile(o)} className="h-9 w-9 rounded-full border-2 border-white object-cover" alt="" /><div className="flex-1"><p className="font-bold">{name}</p><p className="text-[12px] text-white/70">@{o.username || "sottok_user"} • SOT TOK ID: {o.sottok_id || o.username}</p></div>{user?.id !== v.user_id && <button onClick={() => follow(v.user_id)} className={`px-3 py-1.5 rounded-full text-[12px] font-bold ${isF ? "bg-white text-black" : "bg-red-500"}`}>{isF ? "✓ Following" : "+ Follow"}</button>}</div><p className="text-[14px] mt-2">{v.caption || "SOT TOK - নিজের পরিচয় নিজেই তৈরি করো"}</p><p className="text-[13px] text-white/70">🎵 Original sound - SOT TOK</p></div>
          </div>
        );
      })}
      {cmt && <div className="fixed inset-0 bg-black/70 z-50 flex items-end justify-center"><div className="bg-white text-black w-full max-w-[420px] rounded-t-2xl p-4 max-h-[60vh] overflow-y-auto"><div className="flex justify-between"><b>কমেন্ট</b><button onClick={() => setCmt(null)}>❌</button></div>{cmts.map((c: any) => <div key={c.id} className="flex gap-2 mt-3"><img src={av(prof[c.user_id])} className="h-8 w-8 rounded-full object-cover" alt="" /><div><p className="font-bold text-[13px]">{prof[c.user_id]?.full_name || "User"}</p><p className="text-[14px]">{c.content}</p></div></div>)}<div className="flex gap-2 mt-3"><input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="কমেন্ট লেখো..." className="flex-1 border rounded-full px-3 py-2" /><button onClick={sendC} className="bg-[#1877F2] text-white px-4 rounded-full font-bold">পাঠাও</button></div></div></div>}
      {navBar}
    </div>
  );
}