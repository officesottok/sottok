import { createFileRoute, Link } from "@tanstack/react-router";
import { downloadVideo, fetchFollowingSet, setFollow } from "@/lib/social";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, MessageCircle, Share2, Bookmark, Plus, Music2, Check, Download, X, Camera, Users, Gift } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/BottomNav";
import { CommentsSheet } from "@/components/CommentsSheet";
import { useAuth } from "@/lib/auth";
import { countView, fetchMyLikes, formatCompact, likeVideo, unlikeVideo } from "@/lib/engagement";

const DESC = "ভারতের শর্ট ভিডিও ফিড — ড্যান্স, কমেডি, রান্না আর ফ্যামিলি ভিডিও।";
export const Route = createFileRoute("/feed")({
  head: () => ({ meta: [{ title: "For You — SOT TOK" }, { name: "description", content: DESC }, { property: "og:title", content: "For You — SOT TOK" }, { property: "og:description", content: DESC }, { property: "og:type", content: "website" }] }),
  component: FeedPage,
});
type FeedItem = { id: string; userId?: string; sotId?: string; username: string; caption: string; url: string; sound: string; views: number; likes: number; comments: number };
const PAGE_SIZE = 6;
const ADMIN_USER = "somnath___701"; // শুধু তোমার ID তে Catch Card আসবে
const demoVideos: FeedItem[] = [
  { id: "demo-1", username: "@india_kitchen", caption: "আজকের রেসিপি: ঘরোয়া পনির বাটার মশলা 🔥", url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4", sound: "Original sound - SOT TOK Artist", views: 1000000, likes: 4000, comments: 0 },
  { id: "demo-2", username: "@rannaghor", caption: "৫ মিনিটে চিকেন কারি 🍛", url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4", sound: "Original sound - SOT TOK Artist", views: 820000, likes: 3200, comments: 0 },
  { id: "demo-3", username: "@sottok_food", caption: "গরম গরম পিঠা 😍", url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4", sound: "Original sound - SOT TOK Artist", views: 610000, likes: 2700, comments: 0 },
];
async function signBatch(paths: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const sp = paths.filter((p) => !p.startsWith("http"));
  paths.filter((p) => p.startsWith("http")).forEach((p) => map.set(p, p));
  if (sp.length) { const { data } = await supabase.storage.from("videos").createSignedUrls(sp, 60*60*8); (data ?? []).forEach((d) => { if (d.path && d.signedUrl) map.set(d.path, d.signedUrl); }); }
  return map;
}
function useFeed() {
  return useInfiniteQuery({
    queryKey: ["feed"], initialPageParam: 0, staleTime: 60000, gcTime: 5*60000, refetchOnWindowFocus: false,
    getNextPageParam: (last: FeedItem[], pages) => (last.length < PAGE_SIZE ? undefined : pages.length),
    queryFn: async ({ pageParam }): Promise<FeedItem[]> => {
      const from = (pageParam as number) * PAGE_SIZE;
      const { data } = await supabase.from("videos").select("id, caption, video_url, sound_name, views, likes, comments_count, user_id").eq("visibility", "public").eq("is_deleted", false).order("views", { ascending: false }).range(from, from + PAGE_SIZE - 1);
      const rows = data ?? []; if (!rows.length) return [];
      const ids = [...new Set(rows.map((v) => v.user_id))];
      const [{ data: profiles }, urls] = await Promise.all([supabase.from("profiles").select("id, username, sottok_id").in("id", ids), signBatch(rows.map((v) => v.video_url))]);
      const nameById = new Map((profiles ?? []).map((p) => [p.id, p.username]));
      const sotById = new Map((profiles ?? []).map((p) => [p.id, p.sottok_id]));
      return rows.map((v) => ({ id: v.id, userId: v.user_id, sotId: sotById.get(v.user_id), username: "@" + (nameById.get(v.user_id) || "sottok"), caption: v.caption, url: urls.get(v.video_url) ?? "", sound: v.sound_name, views: v.views ?? 0, likes: v.likes ?? 0, comments: v.comments_count ?? 0 })).filter((r) => r.url);
    },
  });
}
function VideoCard({ item, muted, onToggleMute, active, liked, onToggleLike, commentCount, onOpenComments, followed, onFollow, isMe, rank }: any) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; if (active) { void el.play().catch(() => {}); void countView(item.id); } else { el.pause(); el.currentTime = 0; } }, [active, item.id]);
  async function share() { const url = `${window.location.origin}/feed`; try { if (navigator.share) await navigator.share({ title: "SOT TOK", text: item.caption, url }); else { await navigator.clipboard.writeText(url); toast.success("লিঙ্ক কপি হয়েছে"); } } catch {} }
  return (
    <section className="snap-item relative h-screen w-full">
      <video ref={ref} src={active ? item.url : undefined} loop muted={muted} playsInline preload="metadata" onClick={onToggleMute} className="h-full w-full bg-black object-cover" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/40" />
      {rank && <div className="absolute left-4 top-16 z-10 rounded-full border border-amber-200/40 bg-black/55 px-3 py-1.5 text-[11px] font-extrabold text-amber-200 backdrop-blur-md">🏆 আজকের Top {rank}</div>}
      {muted && <span className="absolute right-3 top-14 rounded-full bg-black/50 px-3 py-1 text-[11px] text-white">Tap for sound</span>}
      <div className="absolute bottom-28 right-3 z-20 flex flex-col items-center gap-4">
        <div className="relative mb-1">
          {item.sotId ? <Link to="/id/$sotId" params={{ sotId: item.sotId }} className="block h-12 w-12 rounded-full border-2 border-white bg-flame" /> : <div className="h-12 w-12 rounded-full border-2 border-[#ff3084] bg-flame" />}
          {!isMe && <button onClick={onFollow} className={`absolute -bottom-2 left-1/2 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full ${followed ? "bg-white" : "bg-red-600"}`}>{followed ? <Check className="h-3.5 w-3.5 text-red-600" strokeWidth={3} /> : <Plus className="h-3.5 w-3.5 text-white" strokeWidth={3} />}</button>}
        </div>
        <button onClick={onToggleLike} className="flex flex-col items-center gap-1"><Heart className={`h-7 w-7 ${liked ? "fill-[#ff2e4d] text-[#ff2e4d]" : "text-white"}`} /><span className="text-[11px] text-white">{formatCompact(item.likes)}</span></button>
        <button onClick={onOpenComments} className="flex flex-col items-center gap-1"><MessageCircle className="h-7 w-7 text-white" /><span className="text-[11px] text-white">{formatCompact(commentCount)}</span></button>
        <button onClick={share} className="flex flex-col items-center gap-1"><Share2 className="h-7 w-7 text-white" /><span className="text-[11px] text-white">Share</span></button>
        <button onClick={() => { toast("SOT TOK ও SOT ID-সহ ভিডিও তৈরি হচ্ছে…"); void downloadVideo(item.url, `SOT-TOK-${item.sotId ?? item.id.slice(0, 8)}`, item.sotId).then((result) => { if (result === "watermarked") toast.success("SOT TOK ও SOT ID-সহ ভিডিও ডাউনলোড হয়েছে"); else if (result === "original") toast.warning("এই ব্রাউজারে watermark যোগ করা যায়নি; মূল ভিডিও ডাউনলোড হয়েছে"); else toast.error("ভিডিও ডাউনলোড হয়নি"); }); }} className="flex flex-col items-center gap-1"><Download className="h-7 w-7 text-white" /><span className="text-[11px] text-white">ডাউনলোড</span></button>
        <button className="flex flex-col items-center gap-1"><Bookmark className="h-7 w-7 text-white" /><span className="text-[11px] text-white">Save</span></button>
      </div>
      <div className="absolute bottom-24 left-4 right-20 z-10">
        {item.sotId ? <Link to="/id/$sotId" params={{ sotId: item.sotId }} className="text-[15px] font-semibold text-white">{item.username}</Link> : <p className="text-[15px] font-semibold text-white">{item.username}</p>}
        <p className="text-[12px] text-white/70">{formatCompact(item.views)} views</p>
        <p className="mt-1 text-[13px] text-white">{item.caption}</p>
        <p className="mt-1 text-[12px] text-white/80">{item.sound}</p>
        <button className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[12px] text-white backdrop-blur"><Music2 className="h-3.5 w-3.5" /> Use this sound</button>
      </div>
    </section>
  );
}
function FeedPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useFeed();
  const [muted, setMuted] = useState(true);
  const [tab, setTab] = useState<"following" | "foryou">("foryou");
  const [activeIndex, setActiveIndex] = useState(0);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [likeDelta, setLikeDelta] = useState<Record<string, number>>({});
  const [commentDelta, setCommentDelta] = useState<Record<string, number>>({});
  const [openComments, setOpenComments] = useState<string | null>(null);
  const [followSet, setFollowSet] = useState<Set<string>>(new Set());
  const scrollerRef = useRef<HTMLDivElement>(null);

  // --- NEW: SOT TOK Camera + SOT TOK Beauty + দাঁত ---
  const [showCam, setShowCam] = useState(false);
  const [showPost, setShowPost] = useState(false);
  const [camMode, setCamMode] = useState<"POST"|"REEL"|"STORY">("REEL");
  const [camFilter, setCamFilter] = useState("Original");
  const [beauty, setBeauty] = useState(70);
  const [teeth, setTeeth] = useState(80);
  const [rec, setRec] = useState(false);
  const [recTime, setRecTime] = useState(0);
  const [preview, setPreview] = useState("");
  const [cap, setCap] = useState("");
  const [postTo, setPostTo] = useState<"feed"|"group">("feed");
  const camRef = useRef<HTMLVideoElement>(null);
  const camStyle = `brightness(${1 + beauty/250}) saturate(${1 + beauty/300}) contrast(${1 + teeth/500}) ${camFilter==="B&W" ? "grayscale(1)" : ""} ${camFilter==="Pink" ? "sepia(0.2) hue-rotate(15deg)" : ""} ${camFilter==="Golden" ? "sepia(0.35)" : ""}`;
  const openCam = async () => { if (!user) { toast.error("ক্যামেরার জন্য লগইন করো"); return; } setShowCam(true); setTimeout(async () => { try { const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); if (camRef.current) { camRef.current.srcObject = s; await camRef.current.play(); } } catch { toast.error("ক্যামেরা Allow করো"); } }, 300); };
  useEffect(() => { if (!rec) return; const t = setInterval(() => setRecTime((s) => s + 1), 1000); return () => clearInterval(t); }, [rec]);

  // --- NEW: Group + Promo + 600 Coin ---
  const [showGroup, setShowGroup] = useState(false);
  const [groups, setGroups] = useState<any[]>([]);
  const [gMembers, setGMembers] = useState<any[]>([]);
  const [myGroups, setMyGroups] = useState<string[]>([]);
  const [gName, setGName] = useState("");
  const [gBio, setGBio] = useState("");
  const [promo, setPromo] = useState("");
  const [hasPromo, setHasPromo] = useState(false);
  const [coin, setCoin] = useState(100);
  const [showCatch, setShowCatch] = useState(false);
  const loadGroups = async () => {
    const g: any = await supabase.from("groups").select("*").order("created_at", { ascending: false }); if (g.data) setGroups(g.data);
    const m: any = await supabase.from("group_members").select("*"); if (m.data) { setGMembers(m.data); if (user) setMyGroups(m.data.filter((x: any) => x.user_id === user.id).map((x: any) => x.group_id)); }
    if (user) { const p: any = await supabase.from("profiles").select("coins").eq("id", user.id).maybeSingle(); if (p.data) setCoin(Number(p.data.coins || 100)); }
  };
  useEffect(() => { loadGroups(); }, [user]);
  // Catch Card - শুধু তোমার ভিডিওতে 5s পর
  useEffect(() => { const cur = baseItems[activeIndex]; if (cur && cur.username === "@" + ADMIN_USER) { const t = setTimeout(() => setShowCatch(true), 5000); return () => clearTimeout(t); } }, [activeIndex]);
  const redeemPromo = async () => {
    if (!promo.trim()) return toast.error("Promo Code বসাও");
    const r: any = await supabase.from("promo_codes").select("*").eq("code", promo.trim()).eq("is_used", false).maybeSingle();
    if (!r.data) return toast.error("Code ভুল / আগেই ব্যবহার হয়ে গেছে");
    await supabase.from("promo_codes").update({ is_used: true, used_by: user?.id }).eq("id", r.data.id);
    setHasPromo(true); toast.success("✅ Promo ঠিক আছে - এখন ফ্রি তে Group খুলবে!");
  };
  const createGroup = async () => {
    if (!user || !gName.trim()) return toast.error("Group নাম দাও");
    if (!hasPromo && coin < 600) return toast.error(`Group খুলতে 600 Coin লাগবে, তোমার আছে ${coin} Coin - Promo Code বসাও`);
    if (!hasPromo) await supabase.from("profiles").update({ coins: coin - 600 }).eq("id", user.id);
    const r: any = await supabase.from("groups").insert({ name: gName, bio: gBio, owner_id: user.id }).select("*").single();
    if (r.data) { await supabase.from("group_members").insert({ group_id: r.data.id, user_id: user.id }); toast.success("Group খুলে গেছে 🎉"); setShowGroup(false); loadGroups(); }
  };
  const joinGroup = async (gid: string) => {
    if (!user) return toast.error("লগইন করো");
    const has = myGroups.includes(gid);
    if (has) await supabase.from("group_members").delete().eq("group_id", gid).eq("user_id", user.id);
    else await supabase.from("group_members").insert({ group_id: gid, user_id: user.id });
    loadGroups(); toast.success(has ? "Group ছেড়ে দিয়েছো" : "Group এ Join হয়ে গেছো ❤️");
  };
  const uploadPost = async () => {
    if (!user) { toast.error("পোস্ট করতে লগইন করুন"); return; }
    if (!preview) { toast.error("আগে ভিডিও বাছুন"); return; }
    try {
      const response = await fetch(preview);
      if (!response.ok) throw new Error("ভিডিও পড়া যায়নি");
      const blob = await response.blob();
      if (!blob.type.startsWith("video/")) {
        toast.error("ভিডিও পোস্টের জন্য একটি ভিডিও বাছুন");
        return;
      }
      const ext = blob.type.includes("webm") ? "webm" : blob.type.includes("quicktime") ? "mov" : "mp4";
      const path = user.id + "/" + crypto.randomUUID() + "." + ext;
      const { error: uploadError } = await supabase.storage.from("videos").upload(path, blob, { contentType: blob.type });
      if (uploadError) throw uploadError;
      const { data: url } = supabase.storage.from("videos").getPublicUrl(path);
      const { error: postError } = await supabase.from("videos").insert({
        user_id: user.id, video_url: url.publicUrl, caption: cap || "SOT TOK", visibility: "public"
      });
      if (postError) throw postError;
      await queryClient.invalidateQueries({ queryKey: ["feed"] });
      toast.success("পোস্ট হয়ে গেছে");
      setShowPost(false); setShowCam(false); setPreview(""); setCap("");
    } catch {
      toast.error("পোস্ট করা যায়নি। আবার চেষ্টা করুন।");
    }
  };

  const baseItems = useMemo(() => { const rows = (data?.pages ?? []).flat(); return rows; }, [data]);
  const items = useMemo(() => baseItems.filter((i) => tab === "foryou" || (!!i.userId && followSet.has(i.userId))).map((i) => ({ ...i, likes: Math.max(0, i.likes + (likeDelta[i.id] ?? 0)) })), [baseItems, likeDelta, tab, followSet]);
  useEffect(() => { const ids = baseItems.map((i) => i.id).filter((id) => !id.startsWith("demo-")); if (!user || !ids.length) return; let alive = true; void fetchMyLikes(ids, user.id).then((s) => alive && setLikedIds(s)); return () => { alive = false; }; }, [baseItems, user]);
  useEffect(() => { const ids = [...new Set(baseItems.map((i) => i.userId).filter((x): x is string => !!x))]; if (!user || !ids.length) return; void fetchFollowingSet(user.id, ids).then(setFollowSet); }, [baseItems, user]);
  async function toggleFollow(other?: string) {
    if (!other) { toast.error("ডেমো ভিডিও"); return; } if (!user) { toast.error("ফলো করতে লগইন করুন"); return; }
    const was = followSet.has(other); setFollowSet((s) => { const n = new Set(s); if (was) n.delete(other); else n.add(other); return n; });
    try { await setFollow(user.id, other, !was); toast.success(was ? "আনফলো করা হয়েছে" : "ফলো করা হয়েছে"); } catch { setFollowSet((s) => { const n = new Set(s); if (was) n.add(other); else n.delete(other); return n; }); toast.error("আবার চেষ্টা করুন"); }
  }
  async function toggleLike(id: string) {
    if (!user) { toast.error("লাইক করতে লগইন করুন"); return; } if (id.startsWith("demo-")) { toast.error("ডেমো ভিডিওতে লাইক করা যাবে না"); return; }
    const wasLiked = likedIds.has(id);
    setLikedIds((prev) => { const next = new Set(prev); if (wasLiked) next.delete(id); else next.add(id); return next; });
    setLikeDelta((d) => ({ ...d, [id]: (d[id] ?? 0) + (wasLiked ? -1 : 1) }));
    try { if (wasLiked) await unlikeVideo(id, user.id); else await likeVideo(id, user.id); } catch { setLikedIds((prev) => { const next = new Set(prev); if (wasLiked) next.add(id); else next.delete(id); return next; }); setLikeDelta((d) => ({ ...d, [id]: (d[id] ?? 0) + (wasLiked ? 1 : -1) })); toast.error("আবার চেষ্টা করুন"); }
  }
  const onScroll = useCallback(() => { const el = scrollerRef.current; if (!el) return; const index = Math.round(el.scrollTop / el.clientHeight); setActiveIndex((prev) => (prev === index ? prev : index)); if (hasNextPage && !isFetchingNextPage && index >= items.length - 2) void fetchNextPage(); }, [fetchNextPage, hasNextPage, isFetchingNextPage, items.length]);

  return (
    <div className="mx-auto w-full max-w-[420px] bg-[#070710] relative">
      <div className="fixed left-1/2 top-0 z-40 flex w-full max-w-[420px] -translate-x-1/2 items-center justify-center gap-5 bg-gradient-to-b from-black/55 to-transparent px-3 pb-3 pt-4">
        <button onClick={() => { setTab("following"); setActiveIndex(0); scrollerRef.current?.scrollTo(0, 0); }} className={tab === "following" ? "border-b-2 border-[#ff3084] pb-1 text-[18px] font-extrabold text-white" : "pb-1 text-[18px] font-bold text-white/60"}>Following</button>
        <button onClick={() => { setTab("foryou"); setActiveIndex(0); scrollerRef.current?.scrollTo(0, 0); }} className={tab === "foryou" ? "text-[15px] font-bold text-white" : "text-[15px] text-white/60"}>For You</button>
        <button onClick={() => setShowGroup(true)} className="text-[15px] text-white/80 flex items-center gap-1"><Users className="h-4 w-4" /> Groups</button>
        <button onClick={openCam} className="text-[15px] font-bold text-white flex items-center gap-1"><Camera className="h-4 w-4" /> Camera</button>
      </div>
      <div ref={scrollerRef} onScroll={onScroll} className="snap-feed no-scrollbar h-screen overflow-y-scroll">
        {isLoading ? <div className="flex h-screen items-center justify-center text-white/50">লোড হচ্ছে…</div> : tab === "following" && items.length === 0 ? <div className="flex h-screen items-center justify-center px-8 text-center text-white/70">এখনও কোনো ফলো করা অ্যাকাউন্টের ভিডিও নেই। For You থেকে কাউকে ফলো করুন।</div> : items.map((item, i) => <VideoCard key={item.id} item={item} active={i === activeIndex} muted={muted} onToggleMute={() => setMuted((m) => !m)} liked={likedIds.has(item.id)} onToggleLike={() => void toggleLike(item.id)} commentCount={Math.max(0, item.comments + (commentDelta[item.id] ?? 0))} onOpenComments={() => setOpenComments(item.id)} followed={!!item.userId && followSet.has(item.userId)} onFollow={() => void toggleFollow(item.userId)} isMe={!!user && item.userId === user.id} rank={i < 3 ? i + 1 : undefined} />)}
      </div>
      {openComments && <CommentsSheet videoId={openComments} open onClose={() => setOpenComments(null)} onCountChange={(delta) => setCommentDelta((d) => ({ ...d, [openComments]: (d[openComments] ?? 0) + delta }))} />}

      {/* 🎁 CATCH CARD - শুধু তোমার ভিডিওতে */}
      {showCatch && <div onClick={async () => { const code = "SOT-" + Math.floor(10 + Math.random() * 90); await supabase.from("promo_codes").insert({ code, created_by: user?.id }); toast.success(`🎁 তুমি Code পেয়েছো: ${code} - Group এ বসাও`); setShowCatch(false); }} className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-yellow-400 text-black px-5 py-3 rounded-2xl font-black shadow-xl border-2 border-[#FF2E4D] text-center animate-bounce cursor-pointer">🎁 Catch করো! Promo Code জেতো!<br /><span className="text-[12px]">টাচ করলেই Code পাবে</span><button onClick={(e) => { e.stopPropagation(); setShowCatch(false); }} className="absolute -top-2 -right-2 bg-black text-white rounded-full h-6 w-6 text-[12px]">✕</button></div>}

      {/* 📸 SOT TOK CAMERA */}
      {showCam && <div className="fixed inset-0 z-50 bg-black text-white flex flex-col">
        <div className="flex justify-between p-3"><button onClick={() => setShowCam(false)}><X /></button><div className="flex gap-3 font-bold">{(["POST","REEL","STORY"] as any).map((m:any) => <button key={m} onClick={() => setCamMode(m)} className={camMode===m ? "border-b-2 border-white" : "text-white/50"}>{m}</button>)}</div><button onClick={() => setShowPost(true)}>Next ›</button></div>
        <div className="mx-auto w-full max-w-[340px] aspect-[9/16] bg-gray-900 rounded-2xl overflow-hidden relative"><video ref={camRef} className="w-full h-full object-cover" style={{ filter: camStyle }} playsInline muted autoPlay />{preview && <video src={preview} className="absolute inset-0 w-full h-full object-cover" controls />}{rec && <p className="absolute top-2 left-1/2 -translate-x-1/2 bg-red-600 px-3 py-1 rounded-full text-[12px]">🔴 REC {recTime}s</p>}<p className="absolute bottom-2 left-2 bg-white/90 text-[#FF2E4D] px-2 rounded-full font-black text-[13px]">SOT TOK 👑</p></div>
        <div className="flex gap-2 px-3 mt-2 overflow-x-auto">{["Original","Beauty","B&W","Pink","Golden","SOT TOK"].map((f) => <button key={f} onClick={() => setCamFilter(f)} className={`px-3 py-1 rounded-full text-[12px] whitespace-nowrap ${camFilter===f ? "bg-[#FF2E4D]" : "bg-white/20"}`}>{f}</button>)}</div>
        <div className="mx-3 mt-2 bg-white text-black rounded-2xl p-3 space-y-1"><p className="text-[12px] font-bold">✨ Beauty: {beauty}</p><input type="range" min="0" max="100" value={beauty} onChange={(e)=>setBeauty(Number(e.target.value))} className="w-full accent-[#FF2E4D]" /><p className="text-[12px] font-bold">😁 দাঁত সাদা: {teeth}</p><input type="range" min="0" max="100" value={teeth} onChange={(e)=>setTeeth(Number(e.target.value))} className="w-full accent-[#FF2E4D]" /></div>
        <div className="flex justify-around items-center mt-3"><label className="h-10 w-10 rounded-lg bg-white/20 flex items-center justify-center cursor-pointer">🖼️<input type="file" accept="video/*,image/*" className="hidden" onChange={(e:any)=>{ const f=e.target.files?.[0]; if(f) setPreview(URL.createObjectURL(f)); }} /></label><button onMouseDown={()=>{ setRec(true); setRecTime(0); }} onMouseUp={()=>{ setRec(false); setShowPost(true); }} onClick={()=>{ if(camMode==="POST") setShowPost(true); }} className="h-[68px] w-[68px] rounded-full border-4 border-white bg-[#FF2E4D]">{rec ? "⏹️" : ""}</button><button onClick={()=>toast("ক্যামেরা উল্টানো হয়েছে")} className="h-10 w-10 rounded-full bg-white/20 text-[20px]">🔄</button></div>
        <p className="text-center text-[11px] text-white/60 mt-1">টাচ = ছবি • চেপে ধরো = ভিডিও • SOT TOK</p>
      </div>}

      {/* ✨ POST */}
      {showPost && <div className="fixed inset-0 z-[60] bg-white text-black p-4 overflow-y-auto"><div className="flex justify-between"><button onClick={()=>setShowPost(false)}>‹</button><b>New Post ✨</b><button onClick={()=>{ setShowPost(false); setShowCam(false); }}>✕</button></div>{preview && <video src={preview} className="w-full max-w-[280px] aspect-[9/16] object-cover rounded-2xl mx-auto mt-2" style={{ filter: camStyle }} controls />}<textarea value={cap} onChange={(e)=>setCap(e.target.value)} placeholder="Caption লেখো... #SotTok #Love" className="w-full p-3 border-b mt-2" /><div className="flex gap-2 mt-2"><button onClick={()=>setPostTo("feed")} className={`flex-1 py-2 rounded-full font-bold border ${postTo==="feed" ? "bg-black text-white" : "bg-gray-100"}`}>🏠 Feed</button><button onClick={()=>setPostTo("group")} className={`flex-1 py-2 rounded-full font-bold border ${postTo==="group" ? "bg-[#FF2E4D] text-white" : "bg-gray-100"}`}>👥 Group</button></div><button onClick={uploadPost} className="w-full bg-[#FF2E4D] text-white py-3 rounded-full font-bold mt-3">✨ Share - পোস্ট করো</button></div>}

      {/* 👥 GROUP - SOT TOK + Promo + 600 Coin */}
      {showGroup && <div className="fixed inset-0 z-50 bg-white text-black overflow-y-auto pb-20">
        <div className="flex justify-between p-3"><b>👥 SOT TOK Groups</b><button onClick={()=>setShowGroup(false)}><X /></button></div>
        <div className="mx-3 bg-gray-50 rounded-2xl p-3 border space-y-2"><p className="font-bold text-[14px]">+ Create Group</p><p className="text-[12px] text-gray-500">🪙 তোমার Coin: {coin} • Group খুলতে 600 Coin / Promo Code লাগবে</p><input value={gName} onChange={(e)=>setGName(e.target.value)} placeholder="Group নাম" className="w-full bg-white border rounded-full px-4 py-2" /><input value={gBio} onChange={(e)=>setGBio(e.target.value)} placeholder="Group Bio / নিয়ম" className="w-full bg-white border rounded-full px-4 py-2" /><div className="flex gap-2"><input value={promo} onChange={(e)=>setPromo(e.target.value)} placeholder="Promo Code - যেমন SOT-10" className="flex-1 bg-white border rounded-full px-4 py-2" /><button onClick={redeemPromo} className="bg-black text-white px-4 rounded-full text-[12px] font-bold flex items-center gap-1"><Gift className="h-4 w-4" /> Redeem</button></div>{hasPromo && <p className="text-green-600 text-[12px] font-bold">✅ Promo ঠিক আছে - এখন ফ্রি তে খুলবে!</p>}<button onClick={createGroup} className="w-full bg-[#FF2E4D] text-white py-2 rounded-full font-bold">{hasPromo ? "🎉 ফ্রি তে Group খোলো" : "600 Coin দিয়ে Group খোলো"}</button></div>
        <p className="px-3 mt-3 font-bold text-[14px]">সব Group - {groups.length}টা</p>
        {groups.map((g:any) => <div key={g.id} className="flex gap-3 p-3 border-b"><img src={g.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(g.name)}&background=FF2E4D&color=fff`} className="h-14 w-14 rounded-full object-cover border-2 border-[#FF2E4D]" alt="" /><div className="flex-1"><p className="font-bold">{g.name} {g.owner_id===user?.id ? "👑" : ""}</p><p className="text-[12px] text-gray-500">{g.bio || "SOT TOK Group"}</p><p className="text-[12px] text-gray-500">👥 {gMembers.filter((x:any)=>x.group_id===g.id).length} Member</p></div><button onClick={()=>joinGroup(g.id)} className="bg-[#FF2E4D] text-white px-4 h-[30px] mt-3 rounded-full text-[12px] font-bold">{myGroups.includes(g.id) ? "✓ Joined" : "+ Join"}</button></div>)}
        {groups.length===0 && <p className="p-3 text-center text-gray-500 text-[13px]">এখনো Group নাই - তুমি প্রথম Group খোলো ❤️</p>}
      </div>}

      <BottomNav onCamera={openCam} />
    </div>
  );
}