import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { VideoModal, type ModalVideo } from "@/components/VideoModal";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  BadgeCheck,
  ChevronDown,
  Copy,
  Globe,
  Grid3X3,
  Heart,
  Lock,
  LogOut,
  MapPin,
  MessagesSquare,
  Play,
  Plus,
  Settings,
  Share2,
  Trash2,
  UserRound,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/BottomNav";
import { PhoneShell } from "@/components/PhoneShell";
import { EditProfileSheet } from "@/components/EditProfileSheet";
import { WalletCard } from "@/components/WalletCard";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import {
  avatarSrc,
  formatCount,
  isVerified,
  levelFromLikes,
  loadOwnProfile,
  shareProfile,
} from "@/lib/profile";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "প্রোফাইল — SOT TOK" },
      { name: "description", content: "আপনার স্থায়ী SOT ID, ভিডিও, ফলোয়ার আর প্রোফাইল সেটিংস।" },
      { property: "og:title", content: "প্রোফাইল — SOT TOK" },
      { property: "og:description", content: "আপনার স্থায়ী SOT ID, ভিডিও, ফলোয়ার আর প্রোফাইল সেটিংস।" },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

const tabs = ["Videos", "Liked", "Private"] as const;

function ProfilePage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Videos");
  const [editing, setEditing] = useState(false);
  const [openVideo, setOpenVideo] = useState<ModalVideo | null>(null);

  useEffect(() => {
    if (!user) return;
    if (sessionStorage.getItem("sottok-all-users-toast")) return;
    sessionStorage.setItem("sottok-all-users-toast", "1");
    toast.success("সকল ইউজারের জন্য চালু করা হয়েছে");
  }, [user]);



  const { data: profile, refetch } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: () => loadOwnProfile(user!.id, user!.user_metadata ?? {}),
  });

  const { data: avatar } = useQuery({
    queryKey: ["avatar", profile?.avatar_url],
    enabled: !!profile,
    queryFn: () => avatarSrc(profile?.avatar_url ?? null),
  });

  const { data: videos, refetch: refetchVideos } = useQuery({
    queryKey: ["my-videos", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("videos")
        .select("id, caption, views, likes, comments_count, video_url, thumbnail_url, created_at, visibility, is_deleted")
        .eq("user_id", user!.id)
        .eq("is_deleted", false)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const toggleVisibility = async (id: string, current: string) => {
    const next = current === "private" ? "public" : "private";
    const { error } = await supabase.from("videos").update({ visibility: next }).eq("id", id);
    if (error) {
      toast.error("বদলানো যায়নি, আবার চেষ্টা করুন");
      return;
    }
    toast.success(next === "private" ? "ভিডিও প্রাইভেট করা হয়েছে" : "ভিডিও পাবলিক করা হয়েছে");
    void refetchVideos();
  };

  const deleteVideo = async (id: string) => {
    const { error } = await supabase.from("videos").update({ is_deleted: true }).eq("id", id);
    if (error) {
      toast.error("ডিলিট করা যায়নি, আবার চেষ্টা করুন");
      return;
    }
    toast.success("ভিডিও ডিলিট হয়েছে");
    void refetchVideos();
  };

  const sotId = profile?.sottok_id ?? "--------";
  const followers = profile?.followers_count ?? 0;
  const following = profile?.following_count ?? 0;
  const likes = profile?.likes_count ?? 0;
  const verified = profile ? profile.verified || isVerified(followers) : false;
  const level = levelFromLikes(likes);

  const copyId = () => {
    void navigator.clipboard.writeText(sotId);
    toast.success("ID কপি হয়েছে");
  };

  const share = async () => {
    const result = await shareProfile(sotId);
    if (result === "copied") toast.success("প্রোফাইল লিঙ্ক কপি হয়েছে");
  };

  const myVideos = videos ?? [];
  const tabVideos =
    tab === "Videos"
      ? myVideos.filter((v) => v.visibility !== "private")
      : tab === "Private"
        ? myVideos.filter((v) => v.visibility === "private")
        : [];


  return (
    <PhoneShell className="dark bg-background text-foreground">
      <header className="flex h-14 items-center justify-between border-b border-border/70 px-3">
        <Button asChild variant="ghost" size="icon" aria-label="সেটিংস">
          <Link to="/settings"><Settings /></Link>
        </Button>
        <div className="flex min-w-0 items-center gap-1">
          <span className="max-w-[150px] truncate text-[16px] font-semibold">
            @{profile?.username || "sottok"}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </div>
        <div className="flex items-center">
          <Button asChild variant="ghost" size="icon" aria-label="নতুন ভিডিও">
            <Link to="/create"><Plus /></Link>
          </Button>
          <Button asChild variant="ghost" size="icon" aria-label="ইনবক্স">
            <Link to="/chat"><MessagesSquare /></Link>
          </Button>
        </div>
      </header>

      <main className="px-4 pt-4">
        <div className="grid grid-cols-[96px_1fr] items-center gap-4">
          <Avatar className="size-24 border-2 border-border">
            <AvatarImage src={avatar ?? undefined} alt="প্রোফাইল ছবি" />
            <AvatarFallback><UserRound className="size-9 text-muted-foreground" /></AvatarFallback>
          </Avatar>
          <div className="grid grid-cols-3 text-center">
            {[
              { label: "পোস্ট", value: formatCount(myVideos.length) },
              { label: "ফলোয়ার", value: formatCount(followers) },
              { label: "ফলোয়িং", value: formatCount(following) },
            ].map((item) => (
              <div key={item.label} className="flex flex-col items-center gap-1">
                <span className="text-[17px] font-semibold leading-none">{item.value}</span>
                <span className="text-[11px] text-muted-foreground">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 space-y-1">
          <div className="flex items-center gap-1.5">
            <p className="text-[13px] font-semibold">{profile?.full_name || profile?.username || "SOT TOK"}</p>
            {verified && <BadgeCheck className="size-4 fill-brand text-primary-foreground" />}
          </div>
          {profile?.bio && <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{profile.bio}</p>}
          <p className="flex flex-wrap items-center gap-x-1 text-[12px] text-muted-foreground">
            <span>SOT ID: {sotId}</span>
            <Button onClick={copyId} aria-label="SOT ID কপি করুন" variant="ghost" size="icon" className="h-6 w-6">
              <Copy className="size-3.5" />
            </Button>
          </p>
          <p className="flex items-center gap-1 text-[12px] text-muted-foreground">
            <MapPin className="size-3.5" /> {profile?.location || "ভারত"} থেকে 🇮🇳
          </p>
        </div>

        <div className="mt-3 flex gap-2">
          <Button
            onClick={() => (user ? setEditing(true) : navigate({ to: "/login" }))}
            className="h-9 flex-1 font-semibold"
          >
            {user ? "প্রোফাইল এডিট করুন" : "সাইন ইন করুন"}
          </Button>
          <Button onClick={share} variant="secondary" className="h-9 flex-1 font-semibold">
            প্রোফাইল শেয়ার
          </Button>
        </div>

        {user && profile && <WalletCard userId={user.id} coins={profile.coins ?? 0} />}

        {user && (
          <div className="mt-2 flex justify-end">
            <Button
              onClick={async () => {
                await signOut();
                navigate({ to: "/login" });
              }}
              variant="ghost"
              size="sm"
              className="h-8 text-muted-foreground"
            >
              <LogOut className="size-4" /> লগ আউট
            </Button>
          </div>
        )}

        <nav className="mt-4 flex border-t border-border/70" aria-label="প্রোফাইল ভিডিও">
          {tabs.map((item) => {
            const Icon = item === "Videos" ? Grid3X3 : item === "Liked" ? Heart : Lock;
            const label = item === "Videos" ? "পোস্ট" : item === "Liked" ? "পছন্দ" : "ব্যক্তিগত";
            return (
              <Button
                key={item}
                onClick={() => setTab(item)}
                variant="ghost"
                className={`h-12 flex-1 rounded-none border-b-2 ${
                  tab === item ? "border-foreground text-foreground" : "border-transparent text-muted-foreground"
                }`}
                aria-pressed={tab === item}
              >
                <Icon className="size-4" /> <span className="text-xs">{label}</span>
              </Button>
            );
          })}
        </nav>

        <div className="grid w-full grid-cols-3 gap-px pb-8">
          {tabVideos.length > 0 ? (
            tabVideos.map((video) => (
              <div key={video.id} className="relative aspect-square overflow-hidden bg-muted">
                {video.thumbnail_url ? (
                  <img src={video.thumbnail_url} alt="ভিডিও থাম্বনেইল" className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground"><Video className="size-8" /></div>
                )}
                <Button
                  onClick={() => setOpenVideo(video)}
                  aria-label="ভিডিও চালান"
                  variant="ghost"
                  className="absolute inset-0 h-full w-full rounded-none bg-transparent p-0 hover:bg-background/10"
                >
                  <Play className="size-7 fill-foreground/80 text-foreground/80" />
                </Button>
                <span className="pointer-events-none absolute bottom-1 left-1 flex items-center gap-1 rounded-sm bg-background/70 px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                  <Play className="size-3 fill-current" /> {formatCount(video.views ?? 0)}
                </span>
                <div className="absolute right-1 top-1 z-10 flex flex-col gap-1">
                  <Button
                    onClick={() => void toggleVisibility(video.id, video.visibility ?? "public")}
                    aria-label={video.visibility === "private" ? "পাবলিক করুন" : "প্রাইভেট করুন"}
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 bg-background/80 text-foreground"
                  >
                    {video.visibility === "private" ? <Lock /> : <Globe />}
                  </Button>
                  <Button
                    onClick={() => void deleteVideo(video.id)}
                    aria-label="ভিডিও ডিলিট করুন"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 bg-background/80 text-foreground"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <p className="col-span-3 py-12 text-center text-[13px] text-muted-foreground">এখানে এখনো কিছু নেই।</p>
          )}
        </div>
      </main>

      {profile && (
        <EditProfileSheet
          open={editing}
          onOpenChange={setEditing}
          profile={profile}
          avatarUrl={avatar ?? null}
          onSaved={() => void refetch()}
        />
      )}
      {openVideo && <VideoModal video={openVideo} onClose={() => setOpenVideo(null)} />}
      <BottomNav />
    </PhoneShell>
  );
}
