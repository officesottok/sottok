import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const [showDashboard, setShowDashboard] = useState(false);
  const [streak, setStreak] = useState(34);
  const [tasks, setTasks] = useState({ posts: 10, stories: 15, comments: 48 });
  const [daysLeft, setDaysLeft] = useState(7);

  // ৭ দিন পর টাস্ক জিরো হয়ে যাবে
  useEffect(() => {
    const saved = localStorage.getItem("sot_task_start");
    const now = Date.now();
    if (!saved) { localStorage.setItem("sot_task_start", String(now)); return; }
    const diffDays = Math.floor((now - Number(saved)) / (1000 * 60 * 60 * 24));
    setDaysLeft(7 - (diffDays % 7) || 7);
    if (diffDays >= 7 && diffDays % 7 === 0) {
      setTasks({ posts: 0, stories: 0, comments: 0 });
      localStorage.setItem("sot_task_start", String(now));
      toast.success("🎉 নতুন সপ্তাহের নতুন টাস্ক এসেছে!");
    }
  }, []);

  const completeTask = (type: "posts" | "stories" | "comments") => {
    setTasks(prev => {
      const max = type === "posts" ? 10 : type === "stories" ? 20 : 50;
      if (prev[type] >= max) return prev;
      return { ...prev, [type]: prev[type] + 1 };
    });
  };

  // ===== ১ নম্বর ছবি - FACEBOOK স্টাইল প্রোফাইল - শুধু SOT TOK নামে =====
  if (!showDashboard) {
    return (
      <div className="mx-auto max-w-[420px] bg-white text-black min-h-screen pb-10">
        <div className="relative">
          <img src="https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800" className="w-full h-[180px] object-cover" alt="cover" />
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-14">
            <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200" className="h-[130px] w-[130px] rounded-full object-cover border-4 border-white" alt="profile" />
          </div>
        </div>
        <p className="text-center text-[13px] text-blue-500 mt-16">Drop a thought...</p>
        <h1 className="text-center text-[24px] font-bold mt-2">Somnath Roy ✓</h1>
        <p className="text-center text-zinc-500 text-[13px]">Digital creator</p>
        <p className="text-center font-bold text-[14px] mt-1">5K followers · 730 following</p>
        <p className="text-center text-[14px] px-6 mt-2">যেখানে মা হলেন হৃদয়ের স্পর্শ, সেখানে বাবা হলেন জীবনের ভিত্তি"... See more</p>
        <div className="flex gap-2 px-4 mt-4">
          <button onClick={() => setShowDashboard(true)} className="flex-1 bg-[#1877F2] text-white py-2.5 rounded-lg font-bold text-[15px]">📊 Dashboard</button>
          <button onClick={() => completeTask("posts")} className="flex-1 bg-zinc-200 py-2.5 rounded-lg font-bold text-[15px]">+ Create</button>
          <button className="bg-zinc-200 px-3 rounded-lg">✏️</button>
        </div>
        <div className="flex gap-2 px-4 mt-3">
          <span className="bg-blue-100 text-blue-600 px-3 py-1.5 rounded-full text-[13px] font-bold">All</span>
          <span className="px-3 py-1.5 text-[13px]">Reels</span>
          <span className="px-3 py-1.5 text-[13px]">Photos</span>
          <span className="px-3 py-1.5 text-[13px]">More ▼</span>
        </div>
        <div className="px-4 mt-4">
          <div className="flex justify-between"><b>At a glance</b><span className="text-blue-500">See all</span></div>
          <p className="mt-2 text-[14px]">📍 Lives in <b>Bankura</b></p>
          <p className="mt-1 text-[14px]">🏠 From <b>Bankura</b></p>
          <p className="mt-1 text-[14px]">💕 Single</p>
          <p className="mt-1 text-[14px]">❤️ Subscriber hub</p>
        </div>
        <p className="text-center text-[11px] text-zinc-400 mt-6">SOT TOK • নিজের পরিচয় নিজেই তৈরি করো</p>
      </div>
    );
  }

  // ===== ২ নম্বর ছবি - Creator Dashboard =====
  return (
    <div className="mx-auto max-w-[420px] bg-white text-black min-h-screen p-4 pb-10">
      <div className="flex items-center gap-2">
        <button onClick={() => setShowDashboard(false)} className="text-[24px]">←</button>
        <b className="text-[18px] flex-1 text-center">Creator Dashboard</b><span>🔍</span>
      </div>
      <div className="flex items-center gap-2 mt-3">
        <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100" className="h-10 w-10 rounded-full" alt="" />
        <div><b>Somnath Roy ›</b><p className="text-[12px] text-zinc-500">5K followers</p></div>
      </div>
      <div className="mt-4">
        <p className="text-[13px] text-zinc-500">Creator assistant</p>
        <b className="text-[16px]">Hi Somnath, keep your {streak}-day streak going</b>
        <p className="text-[13px] text-zinc-600 mt-1">You are maintaining a strong {streak}-day posting streak.</p>
      </div>
      <div className="flex justify-between items-center mt-4">
        <div><b>Check your weekly task progress</b><p className="text-[12px] text-zinc-500">See your remaining tasks • {daysLeft} দিন বাকি</p></div><span>›</span>
      </div>
      <p className="font-bold mt-4">This week ›</p>
      <div className="flex justify-around mt-2 text-center">
        <div onClick={() => completeTask("posts")}><div className="h-[70px] w-[70px] rounded-full border-4 border-blue-500 flex items-center justify-center font-bold">{tasks.posts}/10</div><p className="text-[12px] mt-1">Posts</p></div>
        <div onClick={() => completeTask("stories")}><div className="h-[70px] w-[70px] rounded-full border-4 border-purple-500 flex items-center justify-center font-bold">{tasks.stories}/20</div><p className="text-[12px] mt-1">Stories</p></div>
        <div onClick={() => completeTask("comments")}><div className="h-[70px] w-[70px] rounded-full border-4 border-pink-500 flex items-center justify-center font-bold">{tasks.comments}/50</div><p className="text-[12px] mt-1">Comments</p></div>
      </div>
      <p className="text-[11px] text-center text-zinc-500 mt-2">ভিডিও করলেই টাস্ক বাড়বে • ৭ দিন পর অটোমেটিক জিরো হয়ে নতুন টাস্ক আসবে</p>
      <b className="block mt-5">Analytics ›</b>
      <div className="grid grid-cols-2 gap-2 mt-3">
        <div className="border rounded-xl p-3"><p className="text-[12px] text-zinc-500">Views</p><p className="font-bold text-[18px]">39,328 <span className="text-green-500 text-[13px]">↑ 466%</span></p></div>
        <div className="border rounded-xl p-3"><p className="text-[12px] text-zinc-500">Approximate earnings</p><p className="font-bold text-[18px]">$0.10 <span className="text-green-500 text-[13px]">↑ 899%</span></p></div>
        <div className="border rounded-xl p-3"><p className="text-[12px] text-zinc-500">Engagement</p><p className="font-bold text-[18px]">4,323 <span className="text-green-500 text-[13px]">↑ 765%</span></p></div>
        <div className="border rounded-xl p-3"><p className="text-[12px] text-zinc-500">Follows</p><p className="font-bold text-[18px]">66 <span className="text-green-500 text-[13px]">↑ 560%</span></p></div>
      </div>
    </div>
  );
}