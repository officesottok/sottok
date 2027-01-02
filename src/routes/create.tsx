import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  MoreHorizontal,
  Video,
  Image as ImageIcon,
  Zap,
  ZapOff,
  SwitchCamera,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PhoneShell } from "@/components/PhoneShell";
import { BottomNav } from "@/components/BottomNav";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { awardVideoCoins } from "@/lib/coins";

export const Route = createFileRoute("/create")({
  head: () => ({
    meta: [
      { title: "নতুন ভিডিও — SOT TOK" },
      { name: "description", content: "ক্যামেরা দিয়ে ১৫ বা ৩০ সেকেন্ডের ভিডিও রেকর্ড করে SOT TOK-এ পোস্ট করুন।" },
      { property: "og:title", content: "নতুন ভিডিও — SOT TOK" },
      { property: "og:description", content: "ক্যামেরা দিয়ে ১৫ বা ৩০ সেকেন্ডের ভিডিও রেকর্ড করে পোস্ট করুন।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CreatePage,
});

function CreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const frameRef = useRef<number | null>(null);
  const processedRef = useRef<MediaStream | null>(null);

  const [mode, setMode] = useState<"record" | "gallery">("record");
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [permission, setPermission] = useState<"idle" | "granted" | "denied">("idle");
  const [torch, setTorch] = useState(false);
  const [limit, setLimit] = useState<15 | 30>(15);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [speed, setSpeed] = useState(1);
  const [filter, setFilter] = useState("none");
  const [showFilters, setShowFilters] = useState(false);
  const filters = [
    { name: "Normal", css: "none" },
    { name: "Bright", css: "brightness(1.15) saturate(1.1)" },
    { name: "Warm", css: "sepia(.25) saturate(1.2)" },
    { name: "Cool", css: "hue-rotate(18deg) saturate(.9)" },
    { name: "Vintage", css: "sepia(.55) contrast(.9)" },
    { name: "B&W", css: "grayscale(1)" },
    { name: "Cinema", css: "contrast(1.2) saturate(.85)" },
  ];
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    try {
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1080 }, height: { ideal: 1920 } },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setPermission("granted");
    } catch {
      setPermission("denied");
    }
  }, [facing, stopStream]);

  useEffect(() => {
    if (mode === "record" && !previewUrl) void startCamera();
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [mode, facing, previewUrl, startCamera]);

  useEffect(() => stopStream, [stopStream]);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const caps = track.getCapabilities?.() as MediaTrackCapabilities & { torch?: boolean };
    if (!caps?.torch) {
      toast.error("এই ক্যামেরায় ফ্ল্যাশ সাপোর্ট করে না।");
      return;
    }
    try {
      await track.applyConstraints({
        advanced: [{ torch: !torch }],
      } as unknown as MediaTrackConstraints);

      setTorch((t) => !t);
    } catch {
      toast.error("ফ্ল্যাশ চালু করা যায়নি।");
    }
  };

  const stopRecording = useCallback(() => {
    recorderRef.current?.state === "recording" && recorderRef.current.stop();
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    processedRef.current?.getVideoTracks().forEach(t => t.stop());
    processedRef.current = null;
    if (timerRef.current) window.clearInterval(timerRef.current);
    setRecording(false);
  }, []);

  const startRecording = async () => {
    if (!streamRef.current) {
      await startCamera();
      if (!streamRef.current) return;
    }
    chunksRef.current = [];
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
      ? "video/webm;codecs=vp9,opus"
      : MediaRecorder.isTypeSupported("video/webm")
        ? "video/webm"
        : "video/mp4";
    const source = streamRef.current;
    let recordingStream = source;
    if (filter !== "none" && videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 720;
      canvas.height = video.videoHeight || 1280;
      const ctx = canvas.getContext("2d");
      if (!ctx || !canvas.captureStream) {
        toast.error("এই ডিভাইসে ফিল্টারসহ রেকর্ডিং সমর্থিত নয়।");
        return;
      }
      const draw = () => {
        ctx.filter = filter;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        frameRef.current = requestAnimationFrame(draw);
      };
      draw();
      recordingStream = canvas.captureStream(30);
      source.getAudioTracks().forEach(t => recordingStream.addTrack(t));
      processedRef.current = recordingStream;
    }
    const rec = new MediaRecorder(recordingStream, { mimeType: mime });
    recorderRef.current = rec;
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      const out = new Blob(chunksRef.current, { type: mime });
      setBlob(out);
      setPreviewUrl(URL.createObjectURL(out));
      stopStream();
    };
    rec.start();
    setRecording(true);
    setElapsed(0);
    timerRef.current = window.setInterval(() => {
      setElapsed((e) => {
        const next = e + 1;
        if (next >= limit) stopRecording();
        return next;
      });
    }, 1000);
  };

  const pickFromGallery = (file: File) => {
    if (!file.type.startsWith("video/")) { toast.error("ভিডিও ফাইল বেছে নিন।"); return; }
    setBlob(file);
    setPreviewUrl(URL.createObjectURL(file));
    stopStream();
  };

  const post = async () => {
    if (!blob) return;
    if (!user) {
      toast.error("পোস্ট করতে সাইন ইন করুন।");
      navigate({ to: "/login" });
      return;
    }
    setUploading(true);
    const mime = (blob.type.split(";")[0] ?? "").toLowerCase();
    const ext = mime === "video/mp4" ? "mp4" : mime === "video/quicktime" ? "mov" : mime === "video/ogg" ? "ogv" : mime === "video/3gpp" ? "3gp" : "webm";
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("videos")
      .upload(path, blob, { contentType: blob.type || "video/webm" });
    if (upErr) {
      setUploading(false);
      toast.error("আপলোড ব্যর্থ হয়েছে: " + upErr.message);
      return;
    }
    const { data: publicVideo } = supabase.storage.from("videos").getPublicUrl(path);
    const { data: inserted, error } = await supabase
      .from("videos")
      .insert({
        user_id: user.id,
        caption,
        video_url: publicVideo.publicUrl,
      })
      .select("id")
      .single();
    setUploading(false);
    if (error) {
      toast.error("পোস্ট করা যায়নি: " + error.message);
      return;
    }
    // Refresh cached feed data after a confirmed post.
    await queryClient.invalidateQueries({ queryKey: ["feed"] });
    toast.success("ভিডিও পোস্ট হয়েছে!");
    // A reward failure must not prevent the already published video from appearing.
    navigate({ to: "/feed" });
    if (inserted?.id) {
      try {
        const coins = await awardVideoCoins(inserted.id);
        if (coins > 0) toast.success(`🪙 ${coins} কয়েন পেয়েছেন! ওয়ালেটে জমা হয়েছে।`);
      } catch {
        toast.error("ভিডিও পোস্ট হয়েছে, কিন্তু কয়েন আপডেট করা যায়নি।");
      }
    }
  };

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const reset = () => {
    setMode("record");
    setBlob(null);
    setPreviewUrl(null);
    setCaption("");
    setElapsed(0);
  };

  return (
    <PhoneShell className="bg-black text-white">
      <header className="flex items-center justify-between px-4 pt-5">
        <button onClick={() => navigate({ to: "/feed" })} aria-label="পিছনে">
          <ArrowLeft className="h-6 w-6 text-white" />
        </button>
        <h1 className="text-[17px] font-semibold">নতুন ভিডিও</h1>
        <MoreHorizontal className="h-6 w-6 text-white" />
      </header>

      {previewUrl ? (
        <div className="px-4 pt-5">
          <video src={previewUrl} controls playsInline onLoadedMetadata={(e) => { e.currentTarget.playbackRate = speed; }} className="aspect-[9/16] w-full rounded-[24px] bg-black object-cover" />
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="ক্যাপশন লিখুন…"
            rows={3}
            className="mt-4 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white outline-none placeholder:text-white/35"
          />
          <div className="mt-3 flex gap-3">
            <button onClick={reset} className="flex-1 rounded-xl border border-white/15 py-3 text-[14px]">
              আবার রেকর্ড
            </button>
            <button
              onClick={post}
              disabled={uploading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-3 text-[14px] font-semibold text-white disabled:opacity-70"
            >
              {uploading && <Loader2 className="h-4 w-4 animate-spin" />} Post
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-4 flex gap-3 px-4">
            <button
              onClick={() => setMode("record")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-[14px] ${
                mode === "record" ? "bg-brand font-semibold text-white" : "bg-white/10 text-white/70"
              }`}
            >
              <Video className="h-4 w-4" /> Record
            </button>
            <label
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-[14px] ${
                mode === "gallery" ? "bg-brand font-semibold text-white" : "bg-white/10 text-white/70"
              }`}
            >
              <ImageIcon className="h-4 w-4" /> Gallery
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  setMode("gallery");
                  const f = e.target.files?.[0];
                  if (f) pickFromGallery(f);
                }}
              />
            </label>
          </div>

          <div className="relative mx-4 mt-4 aspect-[9/16] overflow-hidden rounded-[24px] bg-black">
            {permission === "denied" ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 bg-black px-6 text-center">
                <p className="text-[14px] text-white/70">ক্যামেরা ব্যবহারের অনুমতি প্রয়োজন।</p>
                <button
                  onClick={() => void startCamera()}
                  className="rounded-xl bg-brand px-5 py-2.5 text-[14px] font-semibold text-white"
                >
                  Camera access needed
                </button>
              </div>
            ) : (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="h-full w-full object-cover"
                style={{ transform: facing === "user" ? "scaleX(-1)" : "none", filter }}
              />
            )}

            <div className="absolute right-3 top-3 flex flex-col gap-3">
              <button
                onClick={toggleTorch}
                aria-label="Flash"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45"
              >
                {torch ? <Zap className="h-5 w-5 text-gold" /> : <ZapOff className="h-5 w-5 text-white" />}
              </button>
              <button
                onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))}
                aria-label="Flip camera"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45"
              >
                <SwitchCamera className="h-5 w-5 text-white" />
              </button>
            </div>

            {recording && (
              <span className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-red-600 px-3 py-1 text-[12px] font-semibold text-white">
                {String(Math.floor(elapsed / 60)).padStart(2, "0")}:{String(elapsed % 60).padStart(2, "0")}
              </span>
            )}
          </div>

          <div className="mx-4 mt-3">
            <button disabled={recording} onClick={() => setShowFilters(v => !v)} className="rounded-full bg-white/10 px-4 py-2 text-sm">✨ ফিল্টার</button>
            {showFilters && <div className="mt-2 flex gap-2 overflow-x-auto pb-2">
              {filters.map(f => <button key={f.name} disabled={recording} onClick={() => setFilter(f.css)} className={`shrink-0 rounded-xl px-4 py-2 text-xs ${filter === f.css ? "bg-orange-500 text-white" : "bg-white/10"}`}>{f.name}</button>)}
            </div>}
          </div>
          <div className="mt-4 flex justify-center gap-2">
            {([15, 30] as const).map((s) => (
              <button
                key={s}
                onClick={() => setLimit(s)}
                className={`rounded-full px-4 py-1.5 text-[12px] ${
                  limit === s ? "bg-brand font-semibold text-white" : "bg-white/10 text-white/70"
                }`}
              >
                {s}s
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between px-10">
            <div className="h-11 w-11 overflow-hidden rounded-lg border border-white/20 bg-white/10">
              <img
                src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=100&q=50"
                alt="সর্বশেষ গ্যালারি ছবি"
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
            <button
              onClick={() => (recording ? stopRecording() : void startRecording())}
              aria-label={recording ? "রেকর্ড বন্ধ" : "রেকর্ড শুরু"}
              className="flex h-[76px] w-[76px] items-center justify-center rounded-full border-4 border-white"
            >
              <span
                className={`bg-brand transition-all ${
                  recording ? "h-7 w-7 rounded-md" : "h-[58px] w-[58px] rounded-full"
                }`}
              />
            </button>
            <button onClick={() => { const speeds = [1, 1.5, 2, 0.5]; const next = speeds[(speeds.indexOf(speed) + 1) % speeds.length] ?? speed; setSpeed(next); toast(`Preview speed: ${next}x`); }} aria-label="Preview speed" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10"><span className="text-xs">{speed}x</span></button>
          </div>
        </>
      )}

      <BottomNav />
    </PhoneShell>
  );
}
