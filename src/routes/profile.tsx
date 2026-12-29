import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { VideoModal } from "@/components/VideoModal";
import { WalletCard } from "@/components/WalletCard";

export const Route = createFileRoute("/profile")({ component: ProfilePage });

function ProfilePage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [showDashboard, setShowDashboard] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [myViews, setMyViews] = useState(0);
  const [myLikes, setMyLikes] = useState(0);
  const [myCoins, setMyCoins] = useState(0);
  const [myDollars, setMyDollars] = useState(0);
  const [myVideos, setMyVideos] = useState<any[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<any>(null);
  const [tasks, setTasks] = useState({ posts: 0, stories: 0, comments: 0 });
  const [daysLeft, setDaysLeft] = useState(7);
  const avatarInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  // Edit এর জন্য
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editCity, setEditCity] = useState("");

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (data) { setProfile(data); setEditName(data.full_name || ""); setEditBio(data.bio || ""); setEditCity(data.location || ""); }
      const { data: videos } = await supabase.from("videos").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
      if (videos) {
        setMyVideos(videos);
        const v = videos.reduce((s: number, x: any) => s + (x.views || 0), 0);
        const l = videos.reduce((s: number, x: any) => s + (x.likes || 0), 0);
        setMyViews(v); setMyLikes(l);
        const weekStart = new Date();
        weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
        weekStart.setHours(0, 0, 0, 0);
        const weeklyPosts = videos.filter((x: any) => new Date(x.created_at) >= weekStart).length;
        const { count: weeklyComments, error: commentError } = await supabase
          .from("comments").select("id", { count: "exact", head: true })
          .eq("user_id", user.id).gte("created_at", weekStart.toISOString());
        if (commentError) toast.error("কমেন্টের হিসাব লোড হয়নি");
        setTasks(prev => ({ ...prev, posts: Math.min(weeklyPosts, 10), comments: Math.min(weeklyComments ?? 0, 50) }));
        const coins = Number(data?.coins ?? 0);
        setMyCoins(coins); setMyDollars(coins / 10000);
      }
      const saved = localStorage.getItem(`sot_task_start_${user.id}`);
      const now = Date.now();
      if (!saved) { localStorage.setItem(`sot_task_start_${user.id}`, String(now)); return; }
      const diffDays = Math.floor((now - Number(saved)) / (1000 * 60 * 60 * 24));
      setDaysLeft(7 - (diffDays % 7) || 7);
    })();
  }, [user]);

  if (authLoading) return <div className="min-h-screen bg-black text-white flex items-center justify-center">লোড হচ্ছে…</div>;
  if (!user) return <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex items-center justify-center p-6 text-center">আগে Login করো ভাই</div>;

  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split("@")[0] || "SOT TOK User";
  const displayId = profile?.sottok_id || profile?.username || "sottok_user";
  const displayAvatar = profile?.avatar_url || user?.user_metadata?.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200";
  const displayCover = profile?.cover_url || "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800";
  const displayBio = profile?.bio || "নিজের পরিচয় নিজেই তৈরি করো";
  const isMonetized = myViews >= 1000 && myLikes >= 500;

  // ===== DP বদলানো - DP তে চাপ দিলেই গ্যালারি খুলবে =====
  const changeAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) {
      toast.error("শুধু ছবি আপলোড করুন।");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("ছবির সাইজ ৫ MB-এর মধ্যে রাখুন।");
      e.target.value = "";
      return;
    }
    const path = `${user.id}/avatar-${crypto.randomUUID()}`;
    const { error: uploadError } = await supabase.storage.from("profile-media").upload(path, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) {
      toast.error("DP আপলোড হয়নি: " + uploadError.message);
      return;
    }
    const { data } = supabase.storage.from("profile-media").getPublicUrl(path);
    const { error: updateError } = await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", user.id);
    if (updateError) {
      toast.error("DP সেভ হয়নি: " + updateError.message);
      return;
    }
    setProfile((p: any) => ({ ...p, avatar_url: data.publicUrl }));
    toast.success("DP বদলে গেছে! ✅");
    e.target.value = "";
  };

  // ===== Cover / Logo বদলানো - Cover এ চাপ দিলেই =====
  const changeCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) {
      toast.error("শুধু ছবি আপলোড করুন।");
      e.target.value = "";
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("কভার ছবির সাইজ ৮ MB-এর মধ্যে রাখুন।");
      e.target.value = "";
      return;
    }
    const path = `${user.id}/cover-${crypto.randomUUID()}`;
    const { error: uploadError } = await supabase.storage.from("profile-media").upload(path, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) {
      toast.error("কভার আপলোড হয়নি: " + uploadError.message);
      return;
    }
    const { data } = supabase.storage.from("profile-media").getPublicUrl(path);
    const { error: updateError } = await supabase.from("profiles").update({ cover_url: data.publicUrl }).eq("id", user.id);
    if (updateError) {
      toast.error("কভার সেভ হয়নি: " + updateError.message);
      return;
    }
    setProfile((p: any) => ({ ...p, cover_url: data.publicUrl }));
    toast.success("Cover / Logo বদলে গেছে! ✅");
    e.target.value = "";
  };

  // ===== পেন্সিল - নাম, Bio, শহর বদলানো =====
  const saveEdit = async () => {
    if (!user) return;
    const { error } = await supabase.from("profiles").update({ full_name: editName, bio: editBio, location: editCity }).eq("id", user.id);
    if (error) { toast.error("প্রোফাইল সেভ হয়নি: " + error.message); return; }
    setProfile((p: any) => ({ ...p, full_name: editName, bio: editBio, location: editCity }));
    setShowEdit(false);
    toast.success("প্রোফাইল আপডেট হয়ে গেছে! ✅");
  };

  if (!showDashboard) {
    return (
      <div className="mx-auto max-w-[420px] bg-[#13121c] text-white min-h-screen pb-10">
        {/* লুকানো ফাইল ইনপুট */}
        <input ref={avatarInput} type="file" accept="image/*" className="hidden" onChange={changeAvatar} />
        <input ref={coverInput} type="file" accept="image/*" className="hidden" onChange={changeCover} />

        <div className="relative">
          {/* COVER - চাপ দিলে বদলাবে */}
          <img src={displayCover} onClick={() => coverInput.current?.click()} className="w-full h-[180px] object-cover cursor-pointer" alt="cover" />
          <span className="absolute bottom-2 right-2 bg-black/60 text-white px-2 py-1 rounded-full text-[11px]">📷 Cover বদলাতে চাপ দাও</span>
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-14">
            {/* DP - চাপ দিলে বদলাবে */}
            <img src={displayAvatar} onClick={() => avatarInput.current?.click()} className="h-[130px] w-[130px] rounded-full object-cover border-4 border-[#ff3084] cursor-pointer" alt="profile" />
            <span className="absolute bottom-1 right-1 bg-white h-7 w-7 rounded-full flex items-center justify-center text-[12px] shadow">📷</span>
          </div>
        </div>

        <p className="text-center text-[13px] text-[#ff3084] mt-16">Drop a thought...</p>
        <h1 className="text-center text-[24px] font-bold mt-2">{displayName} ✓</h1>
        <p className="text-center text-[#c5c5d9] text-[13px]">@{displayId}</p>
        <p className="text-center font-bold text-[14px] mt-1">{profile?.followers_count || 0} followers · {profile?.following_count || 0} following</p>
        <p className="text-center text-[14px] px-6 mt-2">{displayBio}</p>

        <div className="flex gap-2 px-4 mt-4">
          <button onClick={() => setShowDashboard(true)} className="flex-1 bg-[#de056d] text-white py-2.5 rounded-lg font-bold text-[15px]">📊 Dashboard</button>
          <button onClick={() => navigate({ to: "/create" })} className="flex-1 bg-[#292933] text-white py-2.5 rounded-lg font-bold text-[15px]">+ Create</button>
          <button onClick={() => setShowEdit(true)} className="bg-[#292933] text-white px-3 rounded-lg">✏️</button>
        </div>

        <div className="mx-4 mt-4 bg-black text-white rounded-2xl p-4">
          <div className="flex justify-between"><b>💰 আমার মনিটাইজেশন</b><span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${isMonetized ? "bg-green-400 text-black" : "bg-yellow-400 text-black"}`}>{isMonetized ? "✅ ON" : "⏳ OFF"}</span></div>
          <p className="text-[12px] text-white/60 mt-1">ভিউ: {myViews} / 1000 • লাইক: {myLikes} / 500</p>
          <div className="flex gap-2 mt-3">
            <div className="flex-1 bg-zinc-800 rounded-xl p-3 text-center"><p className="text-[11px] text-white/60">কয়েন</p><p className="font-bold text-yellow-400">🪙 {myCoins}</p></div>
            <div className="flex-1 bg-zinc-800 rounded-xl p-3 text-center"><p className="text-[11px] text-white/60">ডলার</p><p className="font-bold text-green-400">💵 ${myDollars.toFixed(4)}</p></div>
          </div>
        </div>

        <div className="px-4"><WalletCard userId={user.id} coins={myCoins} /></div>

        <div className="px-4 mt-4">
          <b>আমার ভিডিও ({myVideos.length})</b>
          <div className="grid grid-cols-3 gap-1 mt-2">
            {myVideos.length === 0 && <p className="text-[13px] text-zinc-500 col-span-3">এখনো কোনো ভিডিও নেই</p>}
            {myVideos.map((v: any) => <button key={v.id} type="button" onClick={() => setSelectedVideo(v)} aria-label="ভিডিও দেখুন" className="relative aspect-square overflow-hidden bg-zinc-900 rounded-lg text-white text-[12px]"><video src={v.video_url} muted playsInline preload="metadata" className="h-full w-full object-cover" /><span className="absolute bottom-1 left-1 bg-black/60 rounded px-1">▶ 👁 {v.views || 0}</span></button>)}
          </div>
        </div>

        {selectedVideo && <VideoModal video={selectedVideo} onClose={() => setSelectedVideo(null)} />}
        {/* পেন্সিলের পপআপ - Edit Profile */}
        {showEdit && (
          <div className="fixed inset-0 bg-black/60 flex items-end justify-center z-50" onClick={() => setShowEdit(false)}>
            <div className="w-full max-w-[420px] bg-white rounded-t-3xl p-4" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between"><b>Edit Profile</b><button onClick={() => setShowEdit(false)}>✕</button></div>
              <p className="text-[12px] text-zinc-500 mt-1">নাম, Bio, শহর বদলাও</p>
              <input value={editName} onChange={e => setEditName(e.target.value)} placeholder="নাম" className="w-full border rounded-xl px-3 py-3 mt-3 outline-none" />
              <input value={editBio} onChange={e => setEditBio(e.target.value)} placeholder="Bio - যেমন: নিজের পরিচয় নিজেই তৈরি করো" className="w-full border rounded-xl px-3 py-3 mt-2 outline-none" />
              <input value={editCity} onChange={e => setEditCity(e.target.value)} placeholder="শহর - যেমন Asansol" className="w-full border rounded-xl px-3 py-3 mt-2 outline-none" />
              <button onClick={saveEdit} className="w-full bg-[#1877F2] text-white py-3 rounded-xl font-bold mt-3">Save করে দাও ✅</button>
              <button onClick={() => avatarInput.current?.click()} className="w-full bg-zinc-100 py-3 rounded-xl font-bold mt-2">📷 DP বদলাও</button>
              <button onClick={() => coverInput.current?.click()} className="w-full bg-zinc-100 py-3 rounded-xl font-bold mt-2">🖼️ Cover / Logo বদলাও</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ড্যাশবোর্ড
  return (
    <div className="mx-auto max-w-[420px] bg-white text-black min-h-screen p-4 pb-10">
      <div className="flex items-center gap-2"><button onClick={() => setShowDashboard(false)} className="text-[24px]">←</button><b className="text-[18px] flex-1 text-center">Creator Dashboard</b><span>🔍</span></div>
      <div className="flex items-center gap-2 mt-3"><img src={displayAvatar} className="h-10 w-10 rounded-full object-cover" alt="" /><div><b>{displayName} ›</b><p className="text-[12px] text-zinc-500">{profile?.followers_count || 0} followers</p></div></div>
      <div className="mt-4"><b>Check your weekly task progress</b><p className="text-[12px] text-zinc-500">{daysLeft} দিন বাকি • ৭ দিন পর জিরো হবে</p></div>
      <div className="flex justify-around mt-4 text-center">
        <div><div className="h-[70px] w-[70px] rounded-full border-4 border-blue-500 flex items-center justify-center font-bold">{tasks.posts}/10</div><p className="text-[12px]">Posts</p></div>
        <div><div className="h-[70px] w-[70px] rounded-full border-4 border-purple-500 flex items-center justify-center font-bold">{tasks.stories}/20</div><p className="text-[12px]">Stories</p></div>
        <div><div className="h-[70px] w-[70px] rounded-full border-4 border-pink-500 flex items-center justify-center font-bold">{tasks.comments}/50</div><p className="text-[12px]">Comments</p></div>
      </div>
      <b className="block mt-5">Analytics ›</b>
      <div className="grid grid-cols-2 gap-2 mt-3">
        <div className="border rounded-xl p-3"><p className="text-[12px] text-zinc-500">Views</p><p className="font-bold text-[18px]">{myViews}</p></div>
        <div className="border rounded-xl p-3"><p className="text-[12px] text-zinc-500">Earnings</p><p className="font-bold text-[18px]">${myDollars.toFixed(4)}</p></div>
      </div>
    </div>
  );
}