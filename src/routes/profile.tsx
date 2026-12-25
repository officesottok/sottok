import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useAuth();
  const [showDashboard, setShowDashboard] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [myViews, setMyViews] = useState(0);
  const [myLikes, setMyLikes] = useState(0);
  const [myCoins, setMyCoins] = useState(0);
  const [myDollars, setMyDollars] = useState(0);
  const [myVideos, setMyVideos] = useState<any[]>([]);
  const [streak, setStreak] = useState(0);
  const [tasks, setTasks] = useState({ posts: 0, stories: 0, comments: 0 });
  const [daysLeft, setDaysLeft] = useState(7);

  // ===== যার ID, তার সব ডাটা আনবে =====
  useEffect(() => {
    if (!user) return;
    (async () => {
      // 1. তার প্রোফাইল
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (data) setProfile(data);

      // 2. তার ভিডিও, ভিউ, লাইক
      const { data: videos } = await supabase.from("videos").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
      if (videos) {
        setMyVideos(videos);
        const v = videos.reduce((s: number, x: any) => s + (x.views || 0), 0);
        const l = videos.reduce((s: number, x: any) => s + (x.likes || 0), 0);
        setMyViews(v);
        setMyLikes(l);
        setTasks(prev => ({ ...prev, posts: Math.min(videos.length, 10) }));
        const coins = Math.floor(v / 10) + Math.floor(l / 2);
        setMyCoins(coins);
        setMyDollars(coins / 10000);
      }

      // 3. তার টাস্ক - ৭ দিন পর জিরো
      const saved = localStorage.getItem(`sot_task_start_${user.id}`);
      const now = Date.now();
      if (!saved) { localStorage.setItem(`sot_task_start_${user.id}`, String(now)); return; }
      const diffDays = Math.floor((now - Number(saved)) / (1000 * 60 * 60 * 24));
      setDaysLeft(7 - (diffDays % 7) || 7);
      if (diffDays >= 7 && diffDays % 7 === 0) {
        setTasks({ posts: 0, stories: 0, comments: 0 });
        localStorage.setItem(`sot_task_start_${user.id}`, String(now));
        toast.success("🎉 নতুন সপ্তাহের নতুন টাস্ক এসেছে!");
      }
    })();
  }, [user]);

  if (!user) {
    return <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex items-center justify-center p-6 text-center">আগে Login করো ভাই, তারপর তোমার প্রোফাইল দেখা যাবে</div>;
  }

  // ===== ডাইনামিক - সবার আলাদা আলাদা =====
  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split("@")[0] || "SOT TOK User";
  const displayId = profile?.username || profile?.sottok_id || user?.email?.split("@")[0] || "sottok_user";
  const displayAvatar = profile?.avatar_url || user?.user_metadata?.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200";
  const displayCover = profile?.cover_url || "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800";
  const displayBio = profile?.bio || "নিজের পরিচয় নিজেই তৈরি করো";
  const displayFollowers = profile?.followers_count || 0;
  const displayFollowing = profile?.following_count || 0;
  const isMonetized = myViews >= 1000 && myLikes >= 500;

  // ===== প্রোফাইল - Facebook স্টাইল, শুধু SOT TOK নামে =====
  if (!showDashboard) {
    return (
      <div className="mx-auto max-w-[420px] bg-white text-black min-h-screen pb-10">
        <div className="relative">
          <img src={displayCover} className="w-full h-[180px] object-cover" alt="cover" />
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-14">
            <img src={displayAvatar} className="h-[130px] w-[130px] rounded-full object-cover border-4 border-white" alt="profile" />
          </div>
        </div>
        <p className="text-center text-[13px] text-blue-500 mt-16">Drop a thought...</p>
        <h1 className="text-center text-[24px] font-bold mt-2">{displayName} ✓</h1>
        <p className="text-center text-zinc-500 text-[13px]">@{displayId}</p>
        <p className="text-center font-bold text-[14px] mt-1">{displayFollowers} followers · {displayFollowing} following</p>
        <p className="text-center text-[14px] px-6 mt-2">{displayBio}</p>

        <div className="flex gap-2 px-4 mt-4">
          <button onClick={() => setShowDashboard(true)} className="flex-1 bg-[#1877F2] text-white py-2.5 rounded-lg font-bold text-[15px]">📊 Dashboard</button>
          <button className="flex-1 bg-zinc-200 py-2.5 rounded-lg font-bold text-[15px]">+ Create</button>
          <button className="bg-zinc-200 px-3 rounded-lg">✏️</button>
        </div>

        {/* তার নিজের মনিটাইজেশন */}
        <div className="mx-4 mt-4 bg-black text-white rounded-2xl p-4">
          <div className="flex justify-between"><b>💰 আমার মনিটাইজেশন</b><span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${isMonetized ? "bg-green-400 text-black" : "bg-yellow-400 text-black"}`}>{isMonetized ? "✅ ON" : "⏳ OFF"}</span></div>
          <p className="text-[12px] text-white/60 mt-1">ভিউ: {myViews} / 1000 • লাইক: {myLikes} / 500</p>
          <div className="flex gap-2 mt-3">
            <div className="flex-1 bg-zinc-800 rounded-xl p-3 text-center"><p className="text-[11px] text-white/60">কয়েন</p><p className="font-bold text-yellow-400">🪙 {myCoins}</p></div>
            <div className="flex-1 bg-zinc-800 rounded-xl p-3 text-center"><p className="text-[11px] text-white/60">ডলার</p><p className="font-bold text-green-400">💵 ${myDollars.toFixed(4)}</p></div>
          </div>
          {!isMonetized && <p className="text-[11px] text-white/60 text-center mt-2">১০০০ ভিউ + ৫০০ লাইক হলেই মনিটাইজেশন ON হবে</p>}
        </div>

        <div className="px-4 mt-4">
          <div className="flex justify-between"><b>At a glance</b><span className="text-blue-500">See all</span></div>
          <p className="mt-2 text-[14px]">📍 Lives in <b>{profile?.city || "Asansol"}</b></p>
          <p className="mt-1 text-[14px]">🎬 SOT TOK Creator • {myVideos.length} টা ভিডিও</p>
          <p className="mt-1 text-[14px]">📅 {profile?.created_at ? new Date(profile.created_at).toLocaleDateString("bn-IN") : "2026"} থেকে আছি</p>
        </div>

        <div className="px-4 mt-4">
          <b>আমার ভিডিও ({myVideos.length})</b>
          <div className="grid grid-cols-3 gap-1 mt-2">
            {myVideos.length === 0 && <p className="text-[13px] text-zinc-500 col-span-3">এখনো কোনো ভিডিও নেই, Create চাপ দিয়ে বানাও</p>}
            {myVideos.map((v: any) => (
              <div key={v.id} className="aspect-square bg-zinc-200 rounded-lg flex flex-col items-center justify-center text-[12px]">🎬<span>👁 {v.views || 0}</span></div>
            ))}
          </div>
        </div>
        <p className="text-center text-[11px] text-zinc-400 mt-6">SOT TOK • নিজের পরিচয় নিজেই তৈরি করো</p>
      </div>
    );
  }

  // ===== ড্যাশবোর্ড - তার নিজের ডাটা =====
  return (
    <div className="mx-auto max-w-[420px] bg-white text-black min-h-screen p-4 pb-10">
      <div className="flex items-center gap-2">
        <button onClick={() => setShowDashboard(false)} className="text-[24px]">←</button>
        <b className="text-[18px] flex-1 text-center">Creator Dashboard</b><span>🔍</span>
      </div>
      <div className="flex items-center gap-2 mt-3">
        <img src={displayAvatar} className="h-10 w-10 rounded-full object-cover" alt="" />
        <div><b>{displayName} ›</b><p className="text-[12px] text-zinc-500">{displayFollowers} followers</p></div>
      </div>
      <div className="mt-4">
        <p className="text-[13px] text-zinc-500">Creator assistant</p>
        <b className="text-[16px]">Hi {displayName}, keep your streak going</b>
      </div>
      <div className="flex justify-between items-center mt-4">
        <div><b>Check your weekly task progress</b><p className="text-[12px] text-zinc-500">{daysLeft} দিন বাকি • ৭ দিন পর জিরো হবে</p></div><span>›</span>
      </div>
      <p className="font-bold mt-4">This week ›</p>
      <div className="flex justify-around mt-2 text-center">
        <div><div className="h-[70px] w-[70px] rounded-full border-4 border-blue-500 flex items-center justify-center font-bold">{tasks.posts}/10</div><p className="text-[12px] mt-1">Posts</p></div>
        <div><div className="h-[70px] w-[70px] rounded-full border-4 border-purple-500 flex items-center justify-center font-bold">{tasks.stories}/20</div><p className="text-[12px] mt-1">Stories</p></div>
        <div><div className="h-[70px] w-[70px] rounded-full border-4 border-pink-500 flex items-center justify-center font-bold">{tasks.comments}/50</div><p className="text-[12px] mt-1">Comments</p></div>
      </div>
      <b className="block mt-5">Analytics ›</b>
      <div className="grid grid-cols-2 gap-2 mt-3">
        <div className="border rounded-xl p-3"><p className="text-[12px] text-zinc-500">Views</p><p className="font-bold text-[18px]">{myViews}</p></div>
        <div className="border rounded-xl p-3"><p className="text-[12px] text-zinc-500">Approximate earnings</p><p className="font-bold text-[18px]">${myDollars.toFixed(4)}</p></div>
        <div className="border rounded-xl p-3"><p className="text-[12px] text-zinc-500">Engagement</p><p className="font-bold text-[18px]">{myLikes}</p></div>
        <div className="border rounded-xl p-3"><p className="text-[12px] text-zinc-500">Follows</p><p className="font-bold text-[18px]">{displayFollowers}</p></div>
      </div>
    </div>
  );
}