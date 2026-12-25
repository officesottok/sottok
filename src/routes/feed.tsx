import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/feed")({ component: FeedPage });

function FeedPage() {
  const { user } = useAuth();
  const [videos, setVideos] = useState<any[]>([]);
  const [profilesMap, setProfilesMap] = useState<any>({});
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [liked, setLiked] = useState<Set<string>>(new Set());

  useEffect(() => {
    (async () => {
      const { data: v } = await supabase.from("videos").select("*").order("created_at", { ascending: false }).limit(30);
      if (v) setVideos(v);
      const { data: p } = await supabase.from("profiles").select("*");
      if (p) {
        const m: any = {};
        p.forEach((x: any) => m[x.id] = x);
        setProfilesMap(m);
      }
    })();
  }, []);

  const toggleFollow = (id: string, name: string) => {
    setFollowed(prev => {
      const n = new Set(prev);
      if (n.has(id)) { n.delete(id); toast.success(`${name} কে Unfollow করলে`); }
      else { n.add(id); toast.success(`${name} কে Follow করলে ❤️`); }
      return n;
    });
  };

  const toggleLike = (id: string) => {
    setLiked(prev => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  return (
    <div className="mx-auto max-w-[420px] bg-[#F0F2F5] min-h-screen pb-20">
      {/* উপরে SOT TOK - Facebook এর মতো */}
      <div className="bg-white sticky top-0 z-10 flex justify-between items-center px-4 py-3 shadow-sm">
        <b className="text-[24px] font-black text-[#1877F2]">SOT TOK</b>
        <div className="flex gap-2">
          <span className="bg-zinc-100 h-9 w-9 rounded-full flex items-center justify-center">🔍</span>
          <span className="bg-zinc-100 h-9 w-9 rounded-full flex items-center justify-center">💬</span>
        </div>
      </div>

      {/* Stories - Facebook এর মতো */}
      <div className="flex gap-2 px-3 mt-3 overflow-x-auto">
        <div className="min-w-[110px] h-[170px] bg-white rounded-xl overflow-hidden relative">
          <img src={profilesMap[user?.id || ""]?.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200"} className="w-full h-[120px] object-cover" alt="" />
          <span className="absolute bottom-9 left-1/2 -translate-x-1/2 bg-[#1877F2] text-white h-7 w-7 rounded-full flex items-center justify-center border-2 border-white">+</span>
          <p className="text-center text-[12px] font-bold mt-4">Create story</p>
        </div>
        {Object.values(profilesMap).slice(0, 5).map((p: any) => (
          <div key={p.id} className="min-w-[110px] h-[170px] rounded-xl overflow-hidden relative">
            <img src={p.avatar_url || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200"} className="w-full h-full object-cover" alt="" />
            <img src={p.avatar_url} className="absolute top-2 left-2 h-9 w-9 rounded-full object-cover border-2 border-[#1877F2]" alt="" />
            <p className="absolute bottom-2 left-2 text-white text-[12px] font-bold">{p.full_name || p.username}</p>
          </div>
        ))}
      </div>

      {/* পোস্ট - Facebook এর মতো */}
      {videos.length === 0 && <p className="text-center text-zinc-500 mt-10">এখনো কোনো ভিডিও নেই, তুমিই প্রথম বানাও ❤️</p>}
      {videos.map((v: any) => {
        const owner = profilesMap[v.user_id] || {};
        const name = owner.full_name || owner.username || "SOT TOK User";
        const avatar = owner.avatar_url || v.user_avatar || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200";
        const isMe = v.user_id === user?.id;
        return (
          <div key={v.id} className="bg-white rounded-xl mx-3 mt-3 p-3 shadow-sm">
            <div className="flex items-center gap-2">
              <img src={avatar} className="h-10 w-10 rounded-full object-cover" alt="" />
              <div className="flex-1">
                <p className="font-bold text-[15px]">{name} ✓</p>
                <p className="text-[11px] text-zinc-500">@{owner.username || "sottok"} • {v.created_at ? new Date(v.created_at).toLocaleDateString("bn-IN") : ""} • 🌍</p>
              </div>
              {!isMe && (
                <button onClick={() => toggleFollow(v.user_id, name)} className={`px-3 py-1.5 rounded-full text-[12px] font-bold ${followed.has(v.user_id) ? "bg-zinc-200" : "bg-[#1877F2] text-white"}`}>
                  {followed.has(v.user_id) ? "✓ Following" : "+ Follow"}
                </button>
              )}
              <span>•••</span>
            </div>
            <p className="text-[14px] mt-2">{v.caption || v.title || "SOT TOK - নিজের পরিচয় নিজেই তৈরি করো ❤️"}</p>
            <div className="bg-black rounded-xl mt-2 aspect-[9/12] flex items-center justify-center text-white text-[40px]">🎬</div>
            <div className="flex justify-between text-[12px] text-zinc-500 mt-2 px-1">
              <span>❤️ {v.likes || 0 + (liked.has(v.id) ? 1 : 0)} Likes</span>
              <span>👁 {v.views || 0} Views • 💬 {v.comments_count || 0} Comments</span>
            </div>
            <div className="flex border-t mt-2 pt-2">
              <button onClick={() => toggleLike(v.id)} className={`flex-1 py-1.5 rounded-lg font-bold text-[13px] ${liked.has(v.id) ? "text-[#1877F2]" : ""}`}>👍 Like</button>
              <button onClick={() => toast.success("কমেন্ট লিখো 💬")} className="flex-1 py-1.5 rounded-lg font-bold text-[13px]">💬 Comment</button>
              <button onClick={() => toast.success("শেয়ার হয়ে গেছে 🔗")} className="flex-1 py-1.5 rounded-lg font-bold text-[13px]">↗️ Share</button>
            </div>
          </div>
        );
      })}
      <p className="text-center text-[11px] text-zinc-400 mt-6">SOT TOK • নিজের পরিচয় নিজেই তৈরি করো</p>
    </div>
  );
}