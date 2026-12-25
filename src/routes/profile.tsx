import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/profile")({ component: ProfilePage });

function ProfilePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showDashboard, setShowDashboard] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [myViews, setMyViews] = useState(0);
  const [myLikes, setMyLikes] = useState(0);
  const [myCoins, setMyCoins] = useState(0);
  const [myDollars, setMyDollars] = useState(0);
  const [myVideos, setMyVideos] = useState<any[]>([]);
  const [tasks, setTasks] = useState({ posts: 0, stories: 0, comments: 0 });
  const [daysLeft, setDaysLeft] = useState(7);
  const avatarInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editCity, setEditCity] = useState("");

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (data) { setProfile(data); setEditName(data.full_name || ""); setEditBio(data.bio || ""); setEditCity(data.city || ""); }
      const { data: videos } = await supabase.from("videos").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
      if (videos) {
        setMyViews(videos.reduce((s: number, x: any) => s + (x.views || 0), 0));
        setMyLikes(videos.reduce((s: number, x: any) => s + (x.likes || 0), 0));
        setMyVideos(videos);
        setTasks(prev => ({ ...prev, posts: Math.min(videos.length, 10) }));
        const coins = Math.floor(videos.reduce((s: number, x: any) => s + (x.views || 0), 0) / 10) + Math.floor(videos.reduce((s: number, x: any) => s + (x.likes || 0), 0) / 2);
        setMyCoins(coins); setMyDollars(coins / 10000);
      }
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

  if (!user) return <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex items-center justify-center p-6 text-center">আগে Login করো ভাই, তারপর তোমার প্রোফাইল দেখা যাবে</div>;

  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split("@")[0] || "SOT TOK User";
  const displayId = profile?.username || profile?.sottok_id || user?.email?.split("@")[0] || "sottok_user";
  const displayAvatar = profile?.avatar_url || user?.user_metadata?.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200";
  const displayCover = profile?.cover_url || "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800";
  const displayBio = profile?.bio || "নিজের পরিচয় নিজেই তৈরি করো";
  const isMonetized = myViews >= 1000 && myLikes >= 500;

  const changeAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !user) return;
    const url = URL.createObjectURL(file);
    setProfile((p: any) => ({ ...p, avatar_url: url }));
    await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.id);
    toast.success("DP বদলে গেছে! ✅");
  };
  const changeCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !user) return;
    const url = URL.createObjectURL(file);
    setProfile((p: any) => ({ ...p, cover_url: url }));
    await supabase.from("profiles").update({ cover_url: url }).eq("id", user.id);
    toast.success("Cover / Logo বদলে গেছে! ✅");
  };
  const saveEdit = async () => {
    if (!user) return;
    await supabase.from("profiles").update({ full_name: editName, bio: editBio, city: editCity }).eq("id", user.id);
    setProfile((p: any) => ({ ...p, full_name: editName, bio: editBio, city: editCity }));
    setShowEdit(false); toast.success("প্রোফাইল আপডেট হয়ে গেছে! ✅");
  };

  if (!showDashboard) {
    return (
      <div className="mx-auto max-w-[420px] bg-white text-black min-h-screen pb-10">
        <input ref={avatarInput} type="file" accept="image/*" className="hidden" onChange={changeAvatar} />
        <input ref={coverInput} type="file" accept="image/*" className="hidden" onChange={changeCover} />

        <div className="relative">
          <img src={displayCover} onClick={() => coverInput.current?.click()} className="w-full h-[180px] object-cover cursor-pointer" alt="cover" />
          <span className="absolute bottom-2 right-2 bg-black/60 text-white px-2 py-1 rounded-full text-[11px]">📷 Cover বদলাতে চাপ দাও</span>
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-14">
            <img src={displayAvatar} onClick={() => avatarInput.current?.click()} className="h-[130px] w-[130px] rounded-full object-cover border-4 border-white cursor-pointer" alt="profile" />
            <span className="absolute bottom-1 right-1 bg-white h-7 w-7 rounded-full flex items-center justify-center text-[12px] shadow">📷</span>
          </div>
        </div>

        <p className="text-center text-[13px] text-blue-500 mt-16">Drop a thought...</p>
        <h1 className="text-center text-[24px] font-bold mt-2">{displayName} ✓</h1>
        <p className="text-center text-zinc-500 text-[13px]">@{displayId}</p>
        <p className="text-center font-bold text-[14px] mt-1">{profile?.followers_count || 0} followers · {profile?.following_count || 0} following</p>
        <p className="text-center text-[14px] px-6 mt-2">{displayBio}</p>

        <div className="flex gap-2 px-4 mt-4">
          <button onClick={() => setShowDashboard(true)} className="flex-1 bg-[#1877F2] text-white py-2.5 rounded-lg font-bold text-[15px]">📊 Dashboard</button>
          <button onClick={() => navigate({ to: "/create" })} className="flex-1 bg-zinc-200 py-2.5 rounded-lg font-bold text-[15px]">+ Create</button>
          <button onClick={() => setShowEdit(true)} className="bg-zinc-200 px-3 rounded-lg">✏️</button>
        </div>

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
            {myVideos.map((v: any) => <div key={v.id} class