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
  const [nt, setNt] = useState<any[]>([]);

  const R = useRef<any>(null);
  const S = useRef<any>(null);
  const M = useRef<any>(null);
  const Aud = useRef<any>(null);
  const AudCtx = useRef<any>(null);
  const AudDest = useRef<any>(null);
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
    const t = setTimeout(() => setPg("feed"), 1500);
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
        const n: any = await supabase.from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50);
        if (f.data) setFol(f.data.map((x: any) => x.following_id));
        if (l.data) setLiked(l.data.map((x: any) => x.video_id));
        if (n.data) setNt(n.data);
      }
    })();
    return () => clearTimeout(t);
  }, [user]);

  const sid = (u: any) => "ST-" + String(u?.id || "0000").slice(-4).toUpperCase();
  const av = (u: any) => {
    if (u?.avatar_url && u.avatar_url.startsWith("http")) return u.avatar_url;
    return "https://ui-avatars.com/api/?name=" + encodeURIComponent(u?.full_name || "SOT TOK") + "&background=FF2E63&color=fff&size=200";
  };
  const fs = flt === "bw" ? "grayscale(1)" : flt === "warm" ? "sepia(0.6) brightness(1.1)" : flt === "beauty" ? "brightness(1.35) saturate(1.5)" : flt === "cute" ? "saturate(1.9) brightness(1.2)" : flt === "cool" ? "contrast(1.4)" : flt === "mask" ? "saturate(2) hue-rotate(15deg)" : flt === "vintage" ? "sepia(0.7)" : "none";

  const stop = () => { try { if (S.current) S.current.getTracks().forEach((t: any) => t.stop()); } catch (e) {} };
  const start = async (f: any = face) => {
    try {
      stop();
      const s: any = await navigator.mediaDevices.getUserMedia({ video: { facingMode: f }, audio: true });
      S.current = s;
      if (R.current) { R.current.srcObject = s; await R.current.play(); }
      if (!AudCtx.current) AudCtx.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      if (!AudDest.current) AudDest.current = AudCtx.current.createMediaStreamDestination();
      try { AudCtx.current.createMediaStreamSource(s).connect(AudDest.current); } catch (e) {}
    } catch (e) { alert("ক্যামেরা Allow চাপ দাও বস"); }
  };
  const open = () => { setPg("create"); setTimeout(() => start(), 400); };

  const realRec = () => {
    if (!S.current) { alert("ক্যামেরা চালু হয়নি"); return; }
    const ch: any[] = [];
    const videoTrack = S.current.getVideoTracks()[0];
    const audioTracks = AudDest.current ? AudDest.current.stream.getAudioTracks() : S.current.getAudioTracks();
    const mixed = new MediaStream([videoTrack, ...audioTracks]);
    const r: any = new MediaRecorder(mixed);
    M.current = r;
    r.ondataavailable = (e: any) => ch.push(e.data);
    r.onstop = () => { const url = URL.createObjectURL(new Blob(ch, { type: "video/webm" })); setClips((old: any) => [...old, url]); setProg(100); };
    r.start(); setRec(true); setProg(0);
    if (lip && Aud.current) {
      try { AudCtx.current.resume(); const src = AudCtx.current.createMediaElementSource(Aud.current); src.connect(AudDest.current); src.connect(AudCtx.current.destination); } catch (e) {}
      Aud.current.currentTime = 0; Aud.current.play();
    }
    const iv = setInterval(() => { setProg((p: any) => { if (p >= 100) { clearInterval(iv); return 100; } return p + 2; }); }, 300);
  };
  const doRec = () => {
    if (mode === "Photo") {
      const c: any = document.createElement("canvas"); c.width = 720; c.height = 1280;
      const x: any = c.getContext("2d"); if (R.current) x.drawImage(R.current, 0, 0, 720, 1280);
      setPhoto(c.toDataURL("image/jpeg")); alert("ছবি হয়ে গেছে"); return;
    }
    if (rec) { if (M.current) M.current.stop(); if (Aud.current) Aud.current.pause(); setRec(false); return; }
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

  // ২য় ছবির মতো সুন্দর নিচের বার
  const nav = (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-black text-white flex justify-around items-center py-2 border-t border-white/10 z-30">
      <button onClick={() => { stop(); setPg("feed"); }} className="flex flex-col items-center"><span className="text-[22px]">🏠</span><span className="text-[11px]">Home</span></button>
      <button onClick={() => { stop(); setPg("search"); }} className="flex flex-col items-center"><span className="text-[22px]">🔍</span><span className="text-[11px]">Discover</span></button>
      <button onClick={open} className="bg-[#FF2E63] w-[56px] h-[48px] rounded-2xl text-[28px] font-black shadow-lg shadow-pink-500/50 -mt-4">+</button>
      <button onClick={() => { stop(); setPg("notif"); }} className="flex flex-col items-center relative"><span className="text-[22px]">🔔</span><span className="text-[11px]">Inbox</span>{nt.length > 0 && <span className="absolute -top-1 right-0 bg-red-500 text-[10px] px-1 rounded-full">{nt.length}</span>}</button>
      <button onClick={() => { if (user) { setSel(pr[user.id]); setPg("profile"); } }} className="flex flex-col items-center"><span className="text-[22px]">👤</span><span className="text-[11px]">Me</span></button>
    </div>
  );

  // ২য় ছবির মতো Splash - গোলাপি + কালো + সুন্দর লোগো
  if (pg === "splash") return (
    <div className="mx-auto max-w-[420px] min-h-screen flex flex-col items-center justify-center text-white relative overflow-hidden" style={{ background: "linear-gradient(180deg,#1a001a 0%,#000000 60%,#FF2E63 130%)" }}>
      <div className="absolute top-10 left-5 text-yellow-300 text-[20px]">✨</div><div className="absolute top-20 right-8 text-pink-400 text-[22px]">⭐</div>
      <div className="h-[130px] w-[130px] rounded-[32px] bg-black flex items-center justify-center border-4 border-pink-500 shadow-2xl shadow-pink-500/50 relative">
        <span className="text-[70px]">▶️</span><span className="absolute -top-4 -right-2 text-[28px]">👑</span>
        <span className="absolute -bottom-2 -left-2 text-[22px]">💙</span><span className="absolute -top-2 -left-2 text-[20px]">💗</span>
      </div>
      <p className="text-[48px] font-black mt-4 leading-none">SOT <span className="text-[#FF2E63]">TOK</span></p>
      <p className="font-bold mt-1">Short Video Apps</p>
      <p className="text-yellow-400 font-bold italic mt-3 text-[18px]">Watch • Create • Share</p>
      <div className="w-10 h-10 rounded-full border-4 border-pink-500 border-t-transparent animate-spin mt-8"></div>
      <p className="text-[13px] text-white/60 mt-2">Loading...</p>
      <button onClick={async () => { const r: any = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin + "/feed" } }); if (r.error) alert(r.error.message); }} className="mt-6 bg-white text-black px-6 py-2 rounded-full font-bold">G Login with Google</button>
    </div>
  );

  // ক্যামেরা - ২য় ছবির মতো
  if (pg === "create") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 z-30 px-3 pt-2">
        <div className="w-full h-[4px] bg-white/30 rounded-full"><div className="h-full bg-[#FF2E63]" style={{ width: prog + "%" }}></div></div>
        <div className="flex justify-between mt-2 text-[12px]">
          <button onClick={() => { stop(); setPg("feed"); }} className="bg-black/50 px-2 py-1 rounded-full">✕</button>
          <button onClick={() => setFlash(!flash)} className="bg-black/50 px-2 py-1 rounded-full">⚡ Flash</button>
          <button onClick={() => { stop(); setPg("music"); }} className="bg-black/50 px-2 py-1 rounded-full">🎵 Music</button>
          <button onClick={() => { const n = face === "user" ? "environment" : "user"; setFace(n); start(n); }} className="bg-black/50 px-2 py-1 rounded-full">🔄 Rotate</button>
        </div>
      </div>
      <video ref={R} className="w-full h-[100vh] object-cover" style={{ filter: fs }} playsInline muted autoPlay />
      {photo && <img src={photo} className="absolute inset-0 w-full h-[100vh] object-cover" alt="" />}
      {rec && <p className="absolute top-16 left-1/2 -translate-x-1/2 bg-red-600 px-3 py-1 rounded-full text-[13px] z-30 animate-pulse">🔴 REC • {song}</p>}
      <audio ref={Aud} src={song.startsWith("blob:") ? song : undefined} controls className="absolute top-[70px] left-3 z-30 w-[180px] h-[28px]" />
      <div className="absolute right-3 top-32 flex flex-col gap-2 z-30 text-[11px] text-center">
        <button onClick={() => setTm(tm === 0 ? 3 : tm === 3 ? 5 : tm === 5 ? 10 : 0)} className="bg-black/50 rounded-full py-1 px-1">⏱️<br />Timer {tm ? tm + "s" : ""}</button>
        <button onClick={() => setLip(!lip)} className="bg-black/50 rounded-full py-1 px-1">👄<br />Lip {lip ? "ON" : "OFF"}</button>
        <button onClick={() => { stop(); setPg("upload"); }} className="bg-black/50 rounded-full py-1 px-1">🖼️<br />Gallery</button>
      </div>
      <div className="absolute left-3 bottom-36 flex flex-col gap-1 z-30 text-[12px]">
        <button onClick={() => setEf(!ef)} className="bg-black/70 px-3 py-1 rounded-full font-bold">😊 Effects</button>
        {ef && ["Beauty", "Filters", "Masks", "B&W", "Warm", "Cool", "Cute", "Vintage"].map((f: any) => (
          <button key={f} onClick={() => setFlt(f === "Beauty" ? "beauty" : f === "B&W" ? "bw" : f === "Masks" ? "mask" : f.toLowerCase())} className={flt === (f === "Beauty" ? "beauty" : f === "B&W" ? "bw" : f === "Masks" ? "mask" : f.toLowerCase()) ? "px-3 py-1 rounded-full bg-[#FF2E63] font-bold" : "px-3 py-1 rounded-full bg-black/60"}>{f}</button>
        ))}
      </div>
      <div className="flex justify-center gap-2 absolute bottom-[152px] left-0 right-0 z-30">
        {["0.3x", "0.5x", "1x", "2x", "3x"].map((s: any) => (
          <button key={s} onClick={() => { setSp(s); if (R.current) R.current.playbackRate = parseFloat(s); }} className={sp === s ? "px-3 py-1 rounded-full text-[13px] bg-white text-black font-bold" : "px-3 py-1 rounded-full text-[13px] bg-black/60"}>{s}</button>
        ))}
      </div>
      <div className="absolute bottom-24 left-0 right-0 flex items-center justify-around z-30">
        <button onClick={() => setEf(!ef)}>😊<br /><span className="text-[11px]">Effects</span></button>
        <button onClick={doRec} className="h-[72px] w-[72px] rounded-full border-4 border-white bg-[#FF2E63] shadow-lg">{rec ? "⏹️" : ""}</button>
        <label className="text-center cursor-pointer">🖼️<br /><span className="text-[11px]">Upload</span><input type="file" accept="video/*,image/*" className="hidden" onChange={(e: any) => { const f = e.target.files?.[0]; if (!f) return; if (f.type.startsWith("video")) setClips((o: any) => [...o, URL.createObjectURL(f)]); else setPhoto(URL.createObjectURL(f)); setPg("upload"); }} /></label>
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
      <div className="flex justify-between items-center p-3"><button onClick={() => { setPg("create"); setTimeout(() => start(), 300); }}>‹</button><b>Upload Video</b><button onClick={() => setPg("feed")} className="bg-[#FF2E63] px-4 py-1 rounded-full font-bold">Next</button></div>
      {clips.length > 0 ? <video src={clips[0]} className="w-full h-[30vh] object-cover" controls /> : photo ? <img src={photo} className="w-full h-[30vh] object-cover" alt="" /> : <div className="h-[30vh] bg-zinc-900 flex items-center justify-center">▶️ 00:15</div>}
      <input value={cap} onChange={(e) => setCap(e.target.value)} placeholder="Add a caption..." className="w-full bg-transparent p-3" />
      <div className="flex gap-2 px-3"><span className="bg-white/10 px-2 py-1 rounded-full text-[12px]">#SotTok</span><span className="bg-white/10 px-2 py-1 rounded-full text-[12px]">#ShortVideo</span><span className="bg-white/10 px-2 py-1 rounded-full text-[12px]">#Love</span><span className="bg-white/10 px-2 py-1 rounded-full text-[12px]">+</span></div>
      <div className="px-3 mt-3 space-y-3 text-[14px]">
        <p className="flex justify-between">🖼️ Select Cover <span>›</span></p>
        <p className="flex justify-between">🌍 Who can watch? <span>Public ›</span></p>
        <p className="flex justify-between">💬 Allow Comments <span className="text-green-400">● ON</span></p>
        <p className="flex justify-between">👥 Allow Duet <span className="text-green-400">● ON</span></p>
        <p className="flex justify-between">✂️ Allow Stitch <span className="text-green-400">● ON</span></p>
        <p className="text-white/70">🎵 {song} • 🎨 {flt} • {sp} • Lip {lip ? "ON" : "OFF"}</p>
      </div>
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
      }} className="mx-3 mt-3 w-full" />
      <button disabled={busy} className="mx-3 w-[calc(100%-24px)] bg-[#FF2E63] py-3 rounded-full font-bold mt-3">✈️ {busy ? "আপলোড হচ্ছে…" : "Post"}</button>
      {nav}
    </div>
  );

  if (pg === "profile" && sel) return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen pb-20">
      <div className="flex justify-between p-3"><b>My Profile</b><button onClick={() => setPg("menu")}>⚙️</button></div>
      <div className="flex flex-col items-center px-4">
        <img src={av(sel)} className="h-24 w-24 rounded-full border-4 border-[#FF2E63] object-cover" alt="" />
        <p className="font-bold text-[20px]">{sel.full_name || sel.username} ✓</p>
        <p className="text-[13px] text-gray-400">@{sel.username}</p>
        <div className="flex gap-8 mt-2 text-center"><div><b>{fol.length || 128}</b><p className="text-[12px] text-gray-400">Following</p></div><div><b>568.7K</b><p className="text-[12px] text-gray-400">Followers</p></div><div><b>2.5M</b><p className="text-[12px] text-gray-400">Likes</p></div></div>
        <button onClick={async () => { const n = prompt("নতুন নাম", sel.full_name || ""); const b = prompt("নতুন Bio", sel.bio || ""); if (n !== null) { await supabase.from("profiles").update({ full_name: n, bio: b }).eq("id", user.id); location.reload(); } }} className="bg-zinc-800 px-6 py-2 rounded-full font-bold mt-3 w-full">Edit Profile</button>
        <p className="text-[14px] mt-2">{sel.bio || "Dream Big... Be Happy... ❤️"}</p>
        <p className="font-bold mt-3 w-full">ভিডিও • {v.filter((x: any) => x.user_id === sel.id).length}টা</p>
      </div>
      <div className="grid grid-cols-3 gap-[2px]">{v.filter((x: any) => x.user_id === sel.id).map((x: any) => <video key={x.id} src={x.video_url} className="aspect-[3/4] object-cover w-full bg-zinc-900" muted playsInline controls />)}</div>
      {nav}
    </div>
  );

  if (pg === "menu") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen pb-20">
      <div className="p-3 flex justify-between"><p className="font-bold text-[20px]">👑 SOT TOK</p><button onClick={() => setPg("profile")}>❌</button></div>
      <div className="mx-3 bg-gradient-to-r from-blue-500 to-[#FF2E63] rounded-2xl p-4 flex justify-between items-center"><div><p className="font-bold">Get Rewards</p><p className="text-[13px]">Watch Videos & Earn Coins</p></div><span className="text-[36px]">🎁</span></div>
      {["🪙 My Coins - " + coin, "🎁 My Gifts", "🕐 History", "⚙️ Settings", "❓ Help & Support", "ℹ️ About SOT TOK", "🚪 Logout"].map((m: any) => (
        <button key={m} onClick={async () => { if (m.includes("Coins") || m.includes("Gifts")) setPg("gifts"); else if (m.includes("Logout")) { await supabase.auth.signOut(); setPg("feed"); } else alert(m); }} className="w-full text-left px-4 py-3 border-b border-white/10">{m} ›</button>
      ))}
      <div className="mx-3 mt-3 bg-white text-black rounded-full p-2 flex items-center gap-2 justify-center font-bold"><span className="text-[22px]">G</span> Login with Google</div>
      <div className="mx-3 mt-3 bg-[#FF2E63] rounded-2xl p-3 text-center font-bold">SOT TOK - Short Video Apps<br /><span className="text-[13px]">Create, Share and Get Popular!</span></div>
      {nav}
    </div>
  );

  if (pg === "music") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen pb-20">
      <div className="flex justify-between p-3"><button onClick={() => { setPg("create"); setTimeout(() => start(), 300); }}>‹</button><b>Music Library</b><span>🔍</span></div>
      <div className="flex gap-4 px-3 font-bold"><span className="text-[#FF2E63]">Hot</span><span>New</span><span>Love</span><span>Dance</span></div>
      <label className="block mx-3 mt-2 bg-[#FF2E63] rounded-xl p-3 text-center font-bold cursor-pointer">📂 গ্যালারি থেকে গান - Lip-sync<input type="file" accept="audio/*" className="hidden" onChange={(e: any) => { const f = e.target.files?.[0]; if (!f) return; setSong(URL.createObjectURL(f)); setLip(true); setPg("create"); setTimeout(() => start(), 300); }} /></label>
      {[{ n: "Tumi Amar", t: "3:20" }, { n: "Dil Chahta Hai", t: "3:15" }, { n: "Despacito", t: "3:48" }, { n: "Rabba Janda", t: "3:21" }, { n: "Lovely", t: "3:12" }, { n: "Jhumur Song", t: "3:05" }].map((s: any) => (
        <div key={s.n} className="flex items-center gap-3 px-3 py-2"><div className="h-11 w-11 bg-pink-500 rounded-xl flex items-center justify-center">🎵</div><div className="flex-1"><p className="font-bold text-[14px]">{s.n}</p><p className="text-[12px] text-gray-400">{s.t}</p></div><button onClick={() => { setSong(s.n); setLip(true); setPg("create"); setTimeout(() => start(), 300); }} className="bg-[#FF2E63] px-3 py-1 rounded-full text-[12px] font-bold">Use</button></div>
      ))}
      {nav}
    </div>
  );

  if (pg === "gifts") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen pb-20">
      <div className="flex justify-between p-3"><button onClick={() => setPg("feed")}>‹</button><b>Gifts</b><span></span></div>
      <div className="flex gap-4 px-3 font-bold"><span className="text-[#FF2E63]">Popular</span><span>Love</span><span>Flower</span><span>Car</span></div>
      <div className="grid grid-cols-3 gap-2 p-3">{GIFTS.map((g: any) => (
        <button key={g.key} disabled={busy || !gid} onClick={async () => {
          if (!user) { alert("লগইন করো"); return; } setBusy(true);
          const r: any = await sendGift(gid, g.key);
          const p: any = await supabase.from("profiles").select("coins").eq("id", user.id).maybeSingle();
          setBusy(false); if (p.data) setCoin(Number(p.data.coins || 0));
          alert(r === "ok" ? g.emoji + " " + g.name + " পাঠানো হয়েছে" : r === "insufficient" ? "কয়েন নাই" : r === "self" ? "নিজের ভিডিওতে হবে না" : "হয়নি");
        }} className="bg-zinc-900 rounded-xl p-3 text-center disabled:opacity-50"><p className="text-[30px]">{g.emoji}</p><p className="text-[12px]">{g.name}</p><p className="text-yellow-400 text-[12px]">🪙 {g.price}</p></button>
      ))}</div>
      <div className="mx-3 bg-zinc-900 rounded-xl p-3 flex justify-between"><p>🪙 {coin.toLocaleString()}</p><button className="bg-[#FF2E63] px-3 py-1 rounded-full text-[12px] font-bold">Recharge</button></div>
      {nav}
    </div>
  );

  if (pg === "search") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen pb-20">
      <div className="p-3"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 সার্চ করো..." className="w-full bg-white/10 rounded-full px-4 py-2" /></div>
      <div className="mx-3 bg-gradient-to-r from-[#FF2E63] via-yellow-400 to-green-500 rounded-2xl p-4 text-center"><p className="text-[20px] font-bold">🎉 Happy New Year 2026 🎉</p><p className="text-[13px]">ভিডিও: {v.length}টা</p></div>
      <p className="font-bold p-3">👥 সব ইউজার</p>
      {Object.values(pr).filter((u: any) => (u.full_name || "").toLowerCase().includes(q.toLowerCase())).map((u: any) => (
        <div key={u.id} onClick={() => { setSel(u); setPg("profile"); }} className="flex items-center gap-3 px-3 py-2 border-b border-white/10"><img src={av(u)} className="h-11 w-11 rounded-full object-cover" alt="" /><div className="flex-1"><p className="font-bold text-[14px]">{u.full_name || u.username} ✓</p><p className="text-[12px] text-gray-400">@{u.username} • ID: {sid(u)} • {v.filter((x: any) => x.user_id === u.id).length}টা ভিডিও</p></div><span>›</span></div>
      ))}
      {nav}
    </div>
  );

  if (pg === "notif") return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen pb-20">
      <div className="p-3 flex justify-between"><b>Inbox</b><button onClick={() => setPg("feed")}>✕</button></div>
      <div className="flex gap-4 px-3 font-bold text-[14px]"><span className="text-[#FF2E63]">All</span><span>Likes</span><span>Comments</span><span>System</span></div>
      {!user ? <p className="px-3 py-8 text-center text-white/60">লগইন করো</p> : nt.length ? nt.map((n: any) => (
        <div key={n.id} className="flex items-center gap-3 px-3 py-3 border-b border-white/10"><div className="h-10 w-10 bg-pink-500 rounded-full flex items-center justify-center">❤️</div><div className="flex-1"><p className="text-[14px]">{n.body || n.type}</p><p className="text-[11px] text-white/40">{new Date(n.created_at).toLocaleString()}</p></div></div>
      )) : <p className="px-3 py-8 text-center text-white/60">কোনো নোটিফিকেশন নাই</p>}
      {nav}
    </div>
  );

  if (!v.length) return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex flex-col items-center justify-center">
      <p className="text-[42px] font-black">SOT <span className="text-[#FF2E63]">TOK</span></p><p>Watch • Create • Share</p><p className="mt-3">লোডিং... ⏳</p>
      <button onClick={open} className="mt-4 bg-[#FF2E63] px-6 py-2 rounded-full font-bold">📷 ক্যামেরা খোলো</button>
    </div>
  );

  return (
    <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen relative">
      <div className="absolute top-0 left-0 right-0 z-20 flex justify-between px-3 pt-3"><p className="font-bold text-[#FF2E63]">SOT TOK 👑</p><p className="font-bold text-[13px]">For You | Following | Nearby</p></div>
      {v.map((x: any) => {
        const o = pr[x.user_id] || {};
        return (
          <div key={x.id} className="h-[100vh] relative">
            <video src={x.video_url} className="w-full h-full object-cover bg-black" style={{ filter: fs }} autoPlay muted loop playsInline onClick={(e: any) => { e.target.muted = false; e.target.play(); }} />
            <div className="absolute right-3 bottom-32 flex flex-col items-center gap-2">
              <div className="relative"><img src={av(o)} onClick={() => { setSel(o); setPg("profile"); }} className="h-12 w-12 rounded-full border-2 border-[#FF2E63] object-cover" alt="" /><span className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-[#FF2E63] w-5 h-5 rounded-full flex items-center justify-center text-[12px]">+</span></div>
              <button onClick={() => like(x)} className="text-[28px]">{liked.includes(x.id) ? "❤️" : "🤍"}</button><span className="text-[11px] -mt-2">{Number(x.likes || 0).toLocaleString()}</span>
              <button onClick={async () => { setCv(x); setCt(""); const r: any = await supabase.from("comments").select("*").eq("video_id", x.id).order("created_at", { ascending: false }).limit(100); setCm(r.data || []); }} className="text-[28px]">💬</button><span className="text-[11px] -mt-2">{Number(x.comments_count || 0).toLocaleString()}</span>
              <button onClick={async () => { try { if (navigator.share) await navigator.share({ title: "SOTTOK", url: window.location.origin + "/feed" }); } catch (e) {} }} className="text-[28px]">↗️</button><span className="text-[11px] -mt-2">Share</span>
              <button onClick={() => { setGid(x.id); setPg("gifts"); }} className="text-[28px]">🎁</button><span className="text-[11px] -mt-2">Gift</span>
              <button onClick={async () => { const r = await fetch(x.video_url); const b = await r.blob(); const u = URL.createObjectURL(b); const a = document.createElement("a"); a.href = u; a.download = "SOTTOK-" + x.id + ".mp4"; a.click(); }} className="text-[28px]">⬇️</button>
            </div>
            <div className="absolute left-3 bottom-24 right-20">
              <p className="font-bold text-