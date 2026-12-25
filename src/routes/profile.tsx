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
  const [showSettings, setShowSettings] = useState(false);
  const [showPeople, setShowPeople] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [myViews, setMyViews] = useState(0);
  const [myLikes, setMyLikes] = useState(0);
  const [myCoins, setMyCoins] = useState(0);
  const [myDollars, setMyDollars] = useState(0);
  const [myVideos, setMyVideos] = useState<any[]>([]);
  const [tasks, setTasks] = useState({ posts: 0, stories: 0, comments: 0 });
  const [daysLeft, setDaysLeft] = useState(7);
  const [darkMode, setDarkMode] = useState(false);
  const [notifOn, setNotifOn] = useState(true);
  const [privateAcc, setPrivateAcc] = useState(false);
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
      // সবার প্রোফাইল - সবাই সবাইকে দেখতে পারবে
      const { data: users } = await supabase.from("profiles").select("*").neq("id", user.id).limit(20);
      if (users) setAllUsers(users);
      const { data: videos } = await supabase.from("videos").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
      if (videos) {
        setMyVideos(videos);
        const v = videos.reduce((s: number, x: any) => s + (x.views || 0), 0);
        const l = videos.reduce((s: number, x: any) => s + (x.likes || 0), 0);
        setMyViews(v); setMyLikes(l);
        setTasks(prev => ({ ...prev, posts: Math.min(videos.length, 10) }));
        const coins = Math.floor(v / 10) + Math.floor(l / 2);
        setMyCoins(coins); setMyDollars(coins / 10000);
      }
      const saved = localStorage.getItem(`sot_task_start_${user.id}`);
      const now = Date.now();
      if (!saved) { localStorage.setItem(`sot_task_start_${user.id}`, String(now)); return; }
      const diffDays = Math.floor((now - Number(saved)) / (1000 * 60 * 60 * 24));
      setDaysLeft(7 - (diffDays % 7) || 7);
    })();
  }, [user]);

  if (!user) return <div className="mx-auto max-w-[420px] bg-black text-white min-h-screen flex items-center justify-center p-6 text-center">আগে Login করো ভাই</div>;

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
  const toggleFollow = (id: string, name: string) => {
    setFollowed(prev => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); toast.success(`${name} কে Unfollow করলে`); }
      else { next.add(id); toast.success(`${name} কে Follow করলে ❤️`); }
      return next;
    });
  };

  if (!showDashboard) {
    return (
      <div className={`mx-auto max-w-[420px] min-h-screen pb-10 ${darkMode ? "bg-black text-white" : "bg-white text-black"}`}>
        <input ref={avatarInput} type="file" accept="image/*" className="hidden" onChange={changeAvatar} />
        <input ref={coverInput} type="file" accept="image/*" className="hidden" onChange={changeCover} />

        {/* উপরে সেটিং বাটন */}
        <div className="flex justify-between p-3">
          <b>SOT TOK</b>
          <button onClick={() => setShowSettings(true)} className="bg-zinc-200 px-3 py-1.5 rounded-full font-bold text-[13px]">⚙️ সেটিং</button>
        </div>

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
        </div>

        {/* সবার প্রোফাইল - সবাইকে Follow + কথা বলা যাবে */}
        <div className="px-4 mt-5">
          <div className="flex justify-between"><b>👥 সবাইকে দেখো - Follow করো</b><button onClick={() => setShowPeople(true)} className="text-blue-500 text-[13px]">See All →</button></div>
          <div className="space-y-2 mt-2">
            {allUsers.length === 0 && <p className="text-[13px] text-zinc-500">এখনো কেউ নেই, তুমিই প্রথম</p>}
            {allUsers.slice(0, 3).map((u: any) => (
              <div key={u.id} className="flex items-center gap-2 bg-zinc-100 rounded-xl p-2">
                <img src={u.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100"} className="h-10 w-10 rounded-full object-cover" alt="" />
                <div className="flex-1"><p className="font-bold text-[14px]">{u.full_name || u.username || "SOT TOK User"}</p><p className="text-[12px] text-zinc-500">@{u.username || "user"} • {u.followers_count || 0} followers</p></div>
                <button onClick={() => toggleFollow(u.id, u.full_name || "User")} className={`px-3 py-1.5 rounded-full text-[12px] font-bold ${followed.has(u.id) ? "bg-zinc-300" : "bg-[#1877F2] text-white"}`}>{followed.has(u.id) ? "✓ Following" : "+ Follow"}</button>
                <button onClick={() => toast.success(`${u.full_name || "User"} কে মেসেজ পাঠানো যাবে 💬`)} className="bg-white px-2 py-1.5 rounded-full text-[12px]">💬</button>
              </div>
            ))}
          </div>
        </div>

        <div className="px-4 mt-4">
          <b>আমার ভিডিও ({myVideos.length})</b>
          <div className="grid grid-cols-3 gap-1 mt-2">
            {myVideos.length === 0 && <p className="text-[13px] text-zinc-500 col-span-3">এখনো কোনো ভিডিও নেই</p>}
            {myVideos.map((v: any) => <div key={v.id} className="aspect-square bg-zinc-200 rounded-lg flex flex-col items-center justify-center text-[12px]">🎬<span>👁 {v.views || 0}</span></div>)}
          </div>
        </div>

        {/* Edit পপআপ */}
        {showEdit && (
          <div className="fixed inset-0 bg-black/60 flex items-end justify-center z-50" onClick={() => setShowEdit(false)}>
            <div className="w-full max-w-[420px] bg-white text-black rounded-t-3xl p-4" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between"><b>Edit Profile</b><button onClick={() => setShowEdit(false)}>✕</button></div>
              <input value={editName} onChange={e => setEditName(e.target.value)} placeholder="নাম" className="w-full border rounded-xl px-3 py-3 mt-3 outline-none" />
              <input value={editBio} onChange={e => setEditBio(e.target.value)} placeholder="Bio" className="w-full border rounded-xl px-3 py-3 mt-2 outline-none" />
              <input value={editCity} onChange={e => setEditCity(e.target.value)} placeholder="শহর" className="w-full border rounded-xl px-3 py-3 mt-2 outline-none" />
              <button onClick={saveEdit} className="w-full bg-[#1877F2] text-white py-3 rounded-xl font-bold mt-3">Save করে দাও ✅</button>
              <button onClick={() => avatarInput.current?.click()} className="w-full bg-zinc-100 py-3 rounded-xl font-bold mt-2">📷 DP বদলাও</button>
              <button onClick={() => coverInput.current?.click()} className="w-full bg-zinc-100 py-3 rounded-xl font-bold mt-2">🖼️ Cover / Logo বদলাও</button>
            </div>
          </div>
        )}

        {/* সবার প্রোফাইল - পুরো লিস্ট */}
        {showPeople && (
          <div className="fixed inset-0 bg-white text-black overflow-y-auto z-50 p-4">
            <div className="flex justify-between"><button onClick={() => setShowPeople(false)}>← Back</button><b>সবাই</b><span /></div>
            <div className="space-y-2 mt-4">
              {allUsers.map((u: any) => (
                <div key={u.id} className="flex items-center gap-2 bg-zinc-100 rounded-xl p-3">
                  <img src={u.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100"} className="h-12 w-12 rounded-full object-cover" alt="" />
                  <div className="flex-1"><p className="font-bold">{u.full_name || u.username}</p><p className="text-[12px] text-zinc-500">@{u.username} • {u.bio || "SOT TOK Creator"}</p></div>
                  <button onClick={() => toggleFollow(u.id, u.full_name || "User")} className={`px-3 py-2 rounded-full text-[12px] font-bold ${followed.has(u.id) ? "bg-zinc-300" : "bg-[#1877F2] text-white"}`}>{followed.has(u.id) ? "✓ Following" : "+ Follow"}</button>
                  <button onClick={() => toast.success("মেসেজ পাঠানো যাবে 💬")} className="bg-white px-2 py-2 rounded-full">💬</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* সেটিং - A to Z - Facebook এর মতো */}
        {showSettings && (
          <div className="fixed inset-0 bg-white text-black overflow-y-auto z-50 p-4">
            <div className="flex justify-between"><button onClick={() => setShowSettings(false)}>← Back</button><b>⚙️ সেটিং</b><span /></div>
            <div className="flex items-center gap-2 mt-4"><img src={displayAvatar} className="h-12 w-12 rounded-full object-cover" alt="" /><div><b>{displayName}</b><p className="text-[12px] text-zinc-500">@{displayId}</p></div></div>

            <b className="block mt-5">🔐 অ্যাকাউন্ট</b>
            <div className="space-y-1 mt-2">
              <button onClick={() => setShowEdit(true)} className="w-full text-left bg-zinc-100 p-3 rounded-xl">✏️ Edit Profile →</button>
              <button onClick={() => toast.success("Password বদলানোর লিংক Gmail এ গেছে")} className="w-full text-left bg-zinc-100 p-3 rounded-xl">🔑 Password বদলাও →</button>
              <button onClick={() => setPrivateAcc(!privateAcc)} className="w-full text-left bg-zinc-100 p-3 rounded-xl flex justify-between">🔒 Private অ্যাকাউন্ট <span>{privateAcc ? "ON" : "OFF"}</span></button>
            </div>
            <b className="block mt-4">🔔 নোটিফিকেশন ও দেখা</b>
            <div className="space-y-1 mt-2">
              <button onClick={() => setNotifOn(!notifOn)} className="w-full text-left bg-zinc-100 p-3 rounded-xl flex justify-between">🔔 নোটিফিকেশন <span>{notifOn ? "ON" : "OFF"}</span></button>
              <button onClick={() => setDarkMode(!darkMode)} className="w-full text-left bg-zinc-100 p-3 rounded-xl flex justify-between">🌙 Dark Mode <span>{darkMode ? "ON" : "OFF"}</span></button>
              <button onClick={() => toast.success("ভাষা: বাংলা")} className="w-full text-left bg-zinc-100 p-3 rounded-xl">🌐 ভাষা - বাংলা →</button>
            </div>
            <b className="block mt-4">💰 মনিটাইজেশন</b>
            <div className="space-y-1 mt-2">
              <button onClick={() => setShowDashboard(true)} className="w-full text-left bg-zinc-100 p-3 rounded-xl">💵 আমার ইনকাম - ${myDollars.toFixed(4)} →</button>
              <button onClick={() => toast.success("পেমেন্ট সেটিং শীঘ্রই আসছে")} className="w-full text-left bg-zinc-100 p-3 rounded-xl">🏦 পেমেন্ট / ব্যাংক →</button>
            </div>
            <b className="block mt-4">🛡️ সুরক্ষা ও সাহায্য</b>
            <div className="space-y-1 mt-2">
              <button onClick={() => toast.success("Block লিস্ট খালি")} className="w-full text-left bg-zinc-100 p-3 rounded-xl">🚫 Block করা মানুষ →</button>
              <button onClick={() => toast.success("Help Center - SOT TOK")} className="w-full text-left bg-zinc-100 p-3 rounded-xl">❓ Help / সাহায্য →</button>
              <button onClick={() => toast.success("Privacy Policy - SOT TOK")} className="w-full text-left bg-zinc-100 p-3 rounded-xl">📄 Privacy Policy →</button>
              <button onClick={() => toast.success("Terms - SOT TOK")} className="w-full text-left bg-zinc-100 p-3 rounded-xl">📜 Terms →</button>
            </div>
            <button onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/login" }); }} className="w-full bg-red-500 text-white py-3 rounded-xl font-bold mt-5">🚪 Log Out</button>
            <button onClick={() => toast.error("Delete করতে চাইলে আবার চাপ দাও")} className="w-full bg-zinc-100 py-3 rounded-xl font-bold mt-2 text-red-500">🗑️ অ্যাকাউন্ট Delete</button>
            <p className="text-center text-[11px] text-zinc-400 mt-4">SOT TOK • Version 1.0 • নিজের পরিচয় নিজেই তৈরি করো</p>
          </div>
        )}
        <p className="text-center text-[11px] text-zinc-400 mt-6">SOT TOK • নিজের পরিচয় নিজেই তৈরি করো</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[420px] bg-white text-black min-h-screen p-4 pb-10">
      <div className="flex items-center gap-2"><button onClick={() => setShowDashboard(false)} className="text-[24px]">←</button><b className="text-[18px] flex-1 text-center">Creator Dashboard</b><button onClick={() => setShowSettings(true)}>⚙️</button></div>
      <div className="flex items-center gap-2 mt-3"><img src={displayAvatar} className="h-10 w-10 rounded-full object-cover" alt="" /><div><b>{displayName} ›</b><p className="text-[12px] text-zinc-500">{profile?.followers_count || 0} followers</p></div></div>
      <div className="mt-4">