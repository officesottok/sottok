import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { GIFTS, sendGift } from "@/lib/gifts";

export const Route = createFileRoute("/feed")({ component: A });

function A() {
  const { user } = useAuth();
  const [v, setV] = useState<any[]>([]);
  const [pr, setPr] = useState<any>({});
  const [pg, setPg] = useState("splash");
  const [sel, setSel] = useState<any>(null);
  const [q, setQ] = useState("");
  const [fol, setFol] = useState<string[]>([]);
  const [cap, setCap] = useState("");
  const [coin, setCoin] = useState(0);
  const [liked, setLiked] = useState<string[]>([]);
  const [cv, setCv] = useState<any>(null);
  const [cm, setCm] = useState<any[]>([]);
  const [ct, setCt] = useState("");
  const [busy, setBusy] = useState(false);
  const [gid, setGid] = useState<any>(null);

  const R = useRef<any>(null);
  const S = useRef<any>(null);
  const M = useRef<any>(null);
  const Aud = useRef<any>(null);
  const [rec, setRec] = useState(false);
  const [mode, setMode] = useState("Video");
  const [sp, setSp] = useState("1x");
  const [flt, setFlt] = useState("none");
  const [flash, setFlash] = useState(false);
  const [tm, setTm] = useState(0);
  const [prog, setProg] = useState(0);
  const [song, setSong] = useState("Original Sound");
  const [clips, setClips] = useState<string[]>([]);
  const [photo, setPhoto] = useState("");
  const [face, setFace] = useState("user");
  const [lip, setLip] = useState(false);
  const [ef, setEf] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setPg("feed"), 1000);
    (async () => {
      const a: any = await supabase.from("videos").select("*").order("created_at", { ascending: false }).limit(100);
      if (a.data) setV(a.data);
      const b: any = await supabase.from("profiles").select("*").limit(100);
      if (b.data) {
        const m: any = {};
        b.data.forEach((x: any) => { m[x.id] = x; });
        setPr(m);
        if (user) setCoin(Number(m[user.id]?.coins || 0));
      }
      if (user) {
        const f: any = await supabase.from("follows").select("following_id").eq("follower_id", user.id);
        const l: any = await supabase.from("video_likes").select("video_id").eq("user_id", user.id);
        if (f.data) setFol(f.data.map((x: any) => x.following_id));
        if (l.data) setLiked(l.data.map((x: any) => x.video_id));
      }
    })();
    return () => clearTimeout(t);
  }, [user]);

  const sid = (u: any) => "ST-" + String(u?.id || "0000").slice(-4).toUpperCase();
  const av = (u: any) => {
    if (u?.avatar_url && u.avatar_url.startsWith("http")) return u.avatar_url;
    return "https://ui-avatars.com/api/?name=" + encodeURIComponent(u?.full_name || "SOT TOK") + "&background=FF2E63&color=fff&size=200";
  };
  const fs = flt === "bw" ? "grayscale(1)" : flt === "warm" ? "sepia(0.6) brightness(1.1)" : flt === "beauty" ? "brightness(1.35) saturate(1.5)" : flt === "cute" ? "saturate(1.9) brightness(1.2)" : flt === "cool" ? "contrast(1.4)" : flt === "mask" ? "saturate(2) hue-rotate(15deg)" : "none";

  const stop = () => {
    try { if (S.current) S.current.getTracks().forEach((t: any) => t.stop()); } catch (e) {}
  };
  const start = async (f: any = face) => {
    try {
      stop();
      const s: any = await navigator.mediaDevices.getUserMedia({ video: { facingMode: f }, audio: true });
      S.current = s;
      if (R.current) { R.current.srcObject = s; await R.current.play(); }
    } catch (e) { alert("ক্যামেরা Allow চাপ দাও বস"); }
  };
  const open = () => { setPg("create"); setTimeout(() => start(), 400); };

  const realRec = () => {
    if (!S.current) { alert("ক্যামেরা চালু হয়নি"); return; }
    const ch: any[] = [];
    const r: any = new MediaRecorder(S.current);
    M.current = r;
    r.ondataavailable = (e: any) => ch.push(e.data);
    r.onstop = () => {
      const url = URL.createObjectURL(new Blob(ch, { type: "video/webm" }));
      setClips((old: any) => [...old, url]);
      setProg(100);
    };
    r.start();
    setRec(true);
    setProg(0);
    if (lip && Aud.current) Aud.current.play();
    const iv = setInterval(() => {
      setProg((p: any) => {
        if (p >= 100) { clearInterval(iv); return 100; }
        return p + 2;
      });
    }, 300);
  };

  const doRec = () => {
    if (mode === "Photo") {
      const c: any = document.createElement("canvas");
      c.width = 720; c.height = 1280;
      const x: any = c.getContext("2d");
      if (R.current) x.drawImage(R.current, 0, 0, 720, 1280);
      setPhoto(c.toDataURL("image/jpeg"));
      alert("ছবি হয়ে গেছে");
      return;
    }
    if (rec) {
      if (M.current) M.current.stop();
      if (Aud.current) Aud.current.pause();
      setRec(false);
      return;
    }
    if (tm > 0) { alert(tm + "s পর শুরু হবে"); setTimeout(realRec, tm * 1000); return; }
    realRec();
  };

  const like = async (x: any) => {
    if (!user) { alert("লগইন করো"); return; }
    const h = liked.includes(x.id);
    setLiked((o: any) => h ? o.filter((i: any) => i !== x.id) : [...o, x.id]);
    let err: any = null;
    if (h) { const r: any = await supabase.from("video_likes").delete().eq("video_id", x.id).eq("user_id", user.id); err = r.error; }
    else { const r: any = await supabase.from("video_likes").insert({ video_id: x.id, user_id: user.id }); err = r.error; }
    if (!err) setV((o: any) => o.map((i: any) => i.id === x.id ? { ...i, likes: Math.max(0, Number(i.likes || 0) + (h ? -1 : 1)) } : i));
  };

  const nav = (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-black text-white flex justify-around py-2 border-t border-pink-500 z-30">
      <button onClick={() => { stop(); setPg("feed"); }}>🏠<br /><span className="text-[11px]">Home</span></button>
      <button onClick={() => { stop(); setPg("search"); }}>🔍<br /><span className="text-[11px]">Discover</span></button>
      <button onClick={open} className="bg-[#FF2E63] px-5 rounded-xl text-[22px] font-bold">+</button>
      <button onClick={() => { stop(); setPg("menu"); }}>🔔<br /><span className="text-[11px]">Inbox</span></button>
      <button onClick={() => { if (user) { setSel(pr[user.id]); setPg("profile"); } }}>👤<br /><span className="text-[11px]">Me</span></button>
    </div>
  );

  if (pg === "splash") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex flex-col items-center justify-center">
      <div className="h-28 w-28 rounded-[28px] bg-gradient-to-br from-pink-500 to-blue-500 flex items-center justify-center text-[64px] border-4 border-pink-500">▶️👑</div>
      <p className="text-[40px] font-black mt-2">SOT <span className="text-[#FF2E63]">TOK</span></p>
      <p className="text-yellow-400 font-bold italic">Watch • Create • Share</p>
      <button onClick={async () => {
        const r: any = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin + "/feed" } });
        if (r.error) alert(r.error.message);
      }} className="mt-4 bg-white text-black px-6 py-2 rounded-full font-bold">G Login with Google</button>
    </div>
  );

  if (pg === "create") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 z-30 px-3 pt-2">
        <div className="w-full h-[4px] bg-white/30 rounded-full"><div className="h-full bg-[#FF2E63]" style={{ width: prog + "%" }}></div></div>
        <div className="flex justify-between mt-2 text-[12px]">
          <button onClick={() => { stop(); setPg("feed"); }} className="bg-black/50 px-2 py-1 rounded-full">❌</button>
          <button onClick={() => setFlash(!flash)} className="bg-black/50 px-2 py-1 rounded-full">⚡ {flash ? "ON" : "Flash"}</button>
          <button onClick={() => { stop(); setPg("music"); }} className="bg-black/50 px-2 py-1 rounded-full">🎵 Music</button>
          <button onClick={() => { const n = face === "user" ? "environment" : "user"; setFace(n); start(n); }} className="bg-black/50 px-2 py-1 rounded-full">🔄 Rotate</button>
        </div>
      </div>
      <video ref={R} className="w-full h-[100vh] object-cover" style={{ filter: fs }} playsInline muted autoPlay />
      {photo && <img src={photo} className="absolute inset-0 w-full h-[100vh] object-cover" alt="" />}
      {rec && <p className="absolute top-16 left-1/2 -translate-x-1/2 bg-red-600 px-3 py-1 rounded-full text-[13px] z-30">🔴 REC</p>}
      <audio ref={Aud} src={song.startsWith("blob:") ? song : undefined} className="absolute top-[70px] left-3 z-30 w-[160px] h-[28px]" />
      <div className="absolute right-3 top-32 flex flex-col gap-2 z-30 text-[11px] text-center">
        <button onClick={() => setTm(tm === 0 ? 3 : tm === 3 ? 5 : tm === 5 ? 10 : 0)} className="bg-black/50 rounded-full py-1 px-1">⏱️<br />Timer {tm ? tm + "s" : ""}</button>
        <button onClick={() => setLip(!lip)} className="bg-black/50 rounded-full py-1 px-1">👄<br />Lip {lip ? "ON" : "OFF"}</button>
        <button onClick={() => { stop(); setPg("upload"); }} className="bg-black/50 rounded-full py-1 px-1">🖼️<br />Gallery</button>
      </div>
      <div className="absolute left-3 bottom-36 flex flex-col gap-1 z-30 text-[12px]">
        <button onClick={() => setEf(!ef)} className="bg-black/70 px-3 py-1 rounded-full font-bold">😊 Effects</button>
        {ef && ["Beauty", "Filters", "Masks", "B&W", "Warm", "Cool", "Cute"].map((f: any) => (
          <button key={f} onClick={() => setFlt(f === "Beauty" ? "beauty" : f === "B&W" ? "bw" : f === "Masks" ? "mask" : f.toLowerCase())} className="px-3 py-1 rounded-full bg-black/60">{f}</button>
        ))}
      </div>
      <div className="flex justify-center gap-2 absolute bottom-[152px] left-0 right-0 z-30">
        {["0.3x", "0.5x", "1x", "2x", "3x"].map((s: any) => (
          <button key={s} onClick={() => { setSp(s); if (R.current) R.current.playbackRate = parseFloat(s); }} className={sp === s ? "px-3 py-1 rounded-full text-[13px] bg-white text-black font-bold" : "px-3 py-1 rounded-full text-[13px] bg-black/60"}>{s}</button>
        ))}
      </div>
      <div className="absolute bottom-24 left-0 right-0 flex items-center justify-around z-30">
        <button onClick={() => setEf(!ef)}>😊<br /><span className="text-[11px]">Effects</span></button>
        <button onClick={doRec} className="h-[72px] w-[72px] rounded-full border-4 border-white bg-[#FF2E63]">{rec ? "⏹️" : "●"}</button>
        <label className="text-center cursor-pointer">🖼️<br /><span className="text-[11px]">Upload</span>
          <input type="file" accept="video/*,image/*" className="hidden" onChange={(e: any) => { const f = e.target.files?.[0]; if (!f) return; if (f.type.startsWith("video")) setClips((o: any) => [...o, URL.createObjectURL(f)]); else setPhoto(URL.createObjectURL(f)); setPg("upload"); }} />
        </label>
      </div>
      <div className="absolute bottom-5 left-0 right-0 flex justify-center gap-2 z-30 text-[13px]">
        <button onClick={() => setMode("Video")} className={mode === "Video" ? "px-4 py-1 rounded-full bg-white text-black font-bold" : "px-4 py-1 rounded-full bg-black/60"}>Video</button>
        <button onClick={() => setMode("Photo")} className={mode === "Photo" ? "px-4 py-1 rounded-full bg-white text-black font-bold" : "px-4 py-1 rounded-full bg-black/60"}>Photo</button>
        <button onClick={() => { setClips([]); setPhoto(""); setProg(0); }} className="px-3 py-1 rounded-full bg-black/60">🗑️ Delete</button>
        <button onClick={() => { stop(); setPg("upload"); }} className="bg-white text-black px-4 py-1 rounded-full font-bold">Next ›</button>
      </div>
      <input type="file" accept="audio/*" className="hidden" id="gs" onChange={(e: any) => { const f = e.target.files?.[0]; if (!f) return; setSong(URL.createObjectURL(f)); setLip(true); alert("গ্যালারি গান হয়ে গেছে"); }} />
      <button onClick={() => document.getElementById("gs")?.click()} className="absolute top-[105px] left-3 z-30 bg-[#FF2E63] px-3 py-1 rounded-full text-[12px] font-bold">📂 গ্যালারি থেকে গান</button>
    </div>
  );

  if (pg === "upload") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen pb-24">
      <div className="flex justify-between p-3"><button onClick={() => { setPg("create"); setTimeout(() => start(), 300); }}>‹</button><b>Upload</b><button onClick={() => setPg("feed")} className="bg-[#FF2E63] px-4 py-1 rounded-full font-bold">Post</button></div>
      {clips.length > 0 ? <video src={clips[0]} className="w-full h-[30vh] object-cover" controls /> : photo ? <img src={photo} className="w-full h-[30vh] object-cover" alt="" /> : <div className="h-[30vh] bg-zinc-900 flex items-center justify-center">▶️ ভিডিও / ছবি</div>}
      <input value={cap} onChange={(e) => setCap(e.target.value)} placeholder="Add caption..." className="w-full bg-transparent p-3" />
      <p className="px-3 text-[13px] text-white/70">🎵 {song} • 🎨 {flt} • {sp} • Lip {lip ? "ON" : "OFF"}</p>
      <input type="file" accept="video/*" onChange={async (e: any) => {
        const f = e.target.files?.[0]; if (!f || !user) return; setBusy(true);
        const nm = user.id + "/" + Date.now() + ".mp4";
        const u: any = await supabase.storage.from("videos").upload(nm, f);
        if (u.error) { setBusy(false); alert(u.error.message); return; }
        const d: any = supabase.storage.from("videos").getPublicUrl(nm);
        const ins: any = await supabase.from("videos").insert({ user_id: user.id, video_url: d.data.publicUrl, caption: cap.trim() || "SOT TOK" });
        setBusy(false); if (ins.error) { alert(ins.error.message); return; }
        const a: any = await supabase.from("videos").select("*").order("created_at", { ascending: false }).limit(100);
        if (a.data) setV(a.data); alert("পোস্ট হয়ে গেছে"); setPg("feed");
      }} className="mx-3 mt-2 w-full" />
      <button disabled={busy} className="mx-3 w-[calc(100%-24px)] bg-[#FF2E63] py-3 rounded-full font-bold mt-3">{busy ? "আপলোড হচ্ছে…" : "✈️ Post"}</button>
      {nav}
    </div>
  );

  if (pg === "profile" && sel) return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen pb-20">
      <div className="flex justify-between p-3"><b>My Profile</b><button onClick={() => setPg("menu")}>⚙️</button></div>
      <div className="flex flex-col items-center px-4">
        <img src={av(sel)} className="h-24 w-24 rounded-full border-4 border-[#FF2E63] object-cover" alt="" />
        <p className="font-bold text-[20px]">{sel.full_name || sel.username} ✓</p>
        <p className="text-[13px] text-pink-400 font-bold">@{sel.username} • ID: {sid(sel)}</p>
        <p className="text-[14px]">{sel.bio || "Dream Big"}</p>
        <p className="font-bold mt-3 w-full">ভিডিও • {v.filter((x: any) => x.user_id === sel.id).length}টা</p>
      </div>
      <div className="grid grid-cols-3 gap-[2px]">{v.filter((x: any) => x.user_id === sel.id).map((x: any) => <video key={x.id} src={x.video_url} className="aspect-[3/4] object-cover w-full bg-zinc-900" muted playsInline controls />)}</div>
      {nav}
    </div>
  );

  if (pg === "menu") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen pb-20">
      <div className="p-3 flex justify-between"><p className="font-bold text-[20px]">👑 SOT TOK</p><button onClick={() => setPg("profile")}>❌</button></div>
      <div className="mx-3 bg-gradient-to-r from-blue-500 to-[#FF2E63] rounded-2xl p-4"><p className="font-bold">Get Rewards 🎁 • 🪙 {coin}</p><p className="text-[13px]">Watch & Earn Coins</p></div>
      {["🎁 My Gifts", "🕐 History", "⚙️ Settings", "❓ Help", "🚪 Logout"].map((m: any) => (
        <button key={m} onClick={async () => { if (m.includes("Gifts")) setPg("gifts"); else if (m.includes("Logout")) { await supabase.auth.signOut(); setPg("feed"); } else alert(m); }} className="w-full text-left px-4 py-3 border-b border-white/10">{m} ›</button>
      ))}
      {nav}
    </div>
  );

  if (pg === "music") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen pb-20">
      <div className="flex justify-between p-3"><button onClick={() => { setPg("create"); setTimeout(() => start(), 300); }}>‹</button><b>Music</b><span>🔍</span></div>
      <label className="block mx-3 bg-[#FF2E63] rounded-xl p-3 text-center font-bold cursor-pointer">📂 গ্যালারি থেকে গান - Lip-sync
        <input type="file" accept="audio/*" className="hidden" onChange={(e: any) => { const f = e.target.files?.[0]; if (!f) return; setSong(URL.createObjectURL(f)); setLip(true); setPg("create"); setTimeout(() => start(), 300); }} />
      </label>
      {["Tumi Amar", "Dil Chahta Hai", "Despacito", "Rabba Janda", "Lovely", "Jhumur Song"].map((n: any) => (
        <div key={n} className="flex items-center gap-3 px-3 py-2">
          <div className="h-11 w-11 bg-pink-500 rounded-xl flex items-center justify-center">🎵</div>
          <p className="flex-1 font-bold text-[14px]">{n}</p>
          <button onClick={() => { setSong(n); setLip(true); setPg("create"); setTimeout(() => start(), 300); }} className="bg-[#FF2E63] px-3 py-1 rounded-full text-[12px] font-bold">Use • Lip</button>
        </div>
      ))}
      {nav}
    </div>
  );

  if (pg === "gifts") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen pb-20">
      <div className="flex justify-between p-3"><button onClick={() => setPg("feed")}>‹</button><b>Gifts • 🪙 {coin}</b><span></span></div>
      <div className="grid grid-cols-3 gap-2 p-3">{GIFTS.map((g: any) => (
        <button key={g.key} disabled={busy || !gid} onClick={async () => {
          if (!user) { alert("লগইন করো"); return; } setBusy(true);
          const r: any = await sendGift(gid, g.key);
          const p: any = await supabase.from("profiles").select("coins").eq("id", user.id).maybeSingle();
          setBusy(false); if (p.data) setCoin(Number(p.data.coins || 0));
          alert(r === "ok" ? g.emoji + " পাঠানো হয়েছে" : r === "insufficient" ? "কয়েন নাই" : "হয়নি");
        }} className="bg-zinc-900 rounded-xl p-3 text-center disabled:opacity-50"><p className="text-[30px]">{g.emoji}</p><p className="text-[12px]">{g.name}</p><p className="text-yellow-400 text-[12px]">🪙 {g.price}</p></button>
      ))}</div>
      {nav}
    </div>
  );

  if (pg === "search") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen pb-20">
      <div className="p-3"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 সার্চ করো..." className="w-full bg-white/10 rounded-full px-4 py-2" /></div>
      <div className="mx-3 bg-gradient-to-r from-[#FF2E63] via-yellow-400 to-green-500 rounded-2xl p-4 text-center"><p className="text-[20px] font-bold">🎉 Happy New Year 2026 🎉</p><p className="text-[13px]">ভিডিও: {v.length}টা</p></div>
      {Object.values(pr).filter((u: any) => (u.full_name || "").toLowerCase().includes(q.toLowerCase())).map((u: any) => (
        <div key={u.id} onClick={() => { setSel(u); setPg("profile"); }} className="flex items-center gap-3 px-3 py-2 border-b border-white/10">
          <img src={av(u)} className="h-11 w-11 rounded-full object-cover" alt="" />
          <div className="flex-1"><p className="font-bold text-[14px]">{u.full_name || u.username} ✓</p><p className="text-[12px] text-gray-400">@{u.username} • ID: {sid(u)}</p></div><span>›</span>
        </div>
      ))}
      {nav}
    </div>
  );

  if (!v.length) return <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex items-center justify-center">লোডিং... ⏳</div>;

  return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative">
      <div className="absolute top-0 left-0 right-0 z-20 flex justify-between px-3 pt-3"><p className="font-bold text-[#FF2E63]">SOT TOK 👑</p><p className="font-bold text-[13px]">For You | Following | Nearby</p></div>
      {v.map((x: any) => {
        const o = pr[x.user_id] || {};
        return (
          <div key={x.id} className="h-[100vh] relative">
            <video src={x.video_url} className="w-full h-full object-cover bg-black" style={{ filter: fs }} autoPlay muted loop playsInline onClick={(e: any) => { e.target.muted = false; e.target.play(); }} />
            <div className="absolute right-3 bottom-32 flex flex-col items-center gap-3">
              <img src={av(o)} onClick={() => { setSel(o); setPg("profile"); }} className="h-12 w-12 rounded-full border-2 border-[#FF2E63] object-cover" alt="" />
              <button onClick={() => like(x)} className="text-[28px]">{liked.includes(x.id) ? "❤️" : "🤍"}<br /><span className="text-[11px]">{Number(x.likes || 0).toLocaleString()}</span></button>
              <button onClick={async () => { setCv(x); setCt(""); const r: any = await supabase.from("comments").select("*").eq("video_id", x.id).order("created_at", { ascending: false }).limit(100); setCm(r.data || []); }} className="text-[28px]">💬<br /><span className="text-[11px]">{Number(x.comments_count || 0).toLocaleString()}</span></button>
              <button onClick={async () => { try { if (navigator.share) await navigator.share({ title: "SOTTOK", url: window.location.origin + "/feed" }); } catch (e) {} }} className="text-[28px]">↗️<br /><span className="text-[11px]">Share</span></button>
              <button onClick={() => { setGid(x.id); setPg("gifts"); }} className="text-[28px]">🎁<br /><span className="text-[11px]">Gift</span></button>
              <button onClick={async () => { const r = await fetch(x.video_url); const b = await r.blob(); const u = URL.createObjectURL(b); const a = document.createElement("a"); a.href = u; a.download = "SOTTOK-" + x.id + ".mp4"; a.click(); }} className="text-[28px]">⬇️</button>
            </div>
            <div className="absolute left-3 bottom-24 right-20">
              <p className="font-bold">{o.full_name || o.username} ✓</p>
              <p className="text-[12px] text-white/70">@{o.username} • ID: {sid(o)}</p>
              <p className="text-[14px] mt-1">{x.caption || "SOT TOK ❤️"}</p>
            </div>
          </div>
        );
      })}
      {cv && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end">
          <div className="mx-auto w-full max-w-[420px] max-h-[75vh] bg-zinc-950 rounded-t-2xl p-4 flex flex-col">
            <div className="flex justify-between"><b>কমেন্ট ({cm.length})</b><button onClick={() => setCv(null)}>✕</button></div>
            <div className="overflow-y-auto flex-1 py-3 space-y-3">{cm.map((i: any) => <div key={i.id} className="border-b border-white/10 pb-2"><p className="text-sm font-semibold">{pr[i.user_id]?.full_name || "User"}</p><p className="text-sm">{i.content}</p></div>)}</div>
            <div className="flex gap-2"><input value={ct} onChange={(e) => setCt(e.target.value)} placeholder="কমেন্ট লিখো..." className="flex-1 bg-white/10 rounded-full px-4 py-2" />
              <button disabled={busy || !ct.trim()} onClick={async () => {
                if (!user || !cv || !ct.trim() || busy) return; setBusy(true);
                const r: any = await supabase.from("comments").insert({ video_id: cv.id, user_id: user.id, content: ct.trim() }).select("*").single();
                setBusy(false); if (!r.error) { setCm((o: any) => [r.data, ...o]); setCt(""); }
              }} className="bg-[#FF2E63] rounded-full px-4">পাঠান</button></div>
          </div>
        </div>
      )}
      {nav}
    </div>
  );
}