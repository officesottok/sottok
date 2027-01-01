import { supabase } from "@/integrations/supabase/client";

export async function isFollowing(me: string, other: string) {
  const { data } = await supabase
    .from("follows")
    .select("id")
    .eq("follower_id", me)
    .eq("following_id", other)
    .maybeSingle();
  return !!data;
}

export async function setFollow(me: string, other: string, follow: boolean) {
  if (follow) {
    const { error } = await supabase.from("follows").insert({ follower_id: me, following_id: other });
    if (error && error.code !== "23505") throw error;
  } else {
    const { error } = await supabase.from("follows").delete().eq("follower_id", me).eq("following_id", other);
    if (error) throw error;
  }
}

export async function fetchFollowingSet(me: string, ids: string[]) {
  if (!ids.length) return new Set<string>();
  const { data } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", me)
    .in("following_id", ids);
  return new Set((data ?? []).map((r) => r.following_id));
}

export async function signVideo(path: string) {
  if (path.startsWith("http")) return path;
  const { data } = await supabase.storage.from("videos").createSignedUrl(path, 60 * 60 * 8);
  return data?.signedUrl ?? "";
}

export type VideoDownloadResult = "watermarked" | "original" | "failed";

function saveVideo(blob: Blob, name: string, extension: string) {
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = `${name}.${extension}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

function drawSottokWatermark(ctx: CanvasRenderingContext2D, width: number, height: number, sotId: string) {
  const scale = Math.max(1, width / 720);
  const pad = 12 * scale;
  const titleSize = 19 * scale;
  const idSize = 12 * scale;
  ctx.font = `800 ${titleSize}px system-ui, sans-serif`;
  const titleWidth = ctx.measureText("SOT TOK").width;
  ctx.font = `700 ${idSize}px system-ui, sans-serif`;
  const idText = sotId ? `SOT ID: ${sotId}` : "SOT TOK";
  const idWidth = ctx.measureText(idText).width;
  const boxWidth = Math.max(titleWidth, idWidth) + pad * 2;
  const boxHeight = titleSize + idSize + pad * 2.2;
  const x = width - boxWidth - 14 * scale;
  const y = height - boxHeight - 14 * scale;

  ctx.fillStyle = "rgba(0, 0, 0, 0.68)";
  ctx.fillRect(x, y, boxWidth, boxHeight);
  ctx.textBaseline = "top";
  ctx.font = `800 ${titleSize}px system-ui, sans-serif`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("SOT TOK", x + pad, y + pad * 0.8);
  ctx.font = `700 ${idSize}px system-ui, sans-serif`;
  ctx.fillStyle = "#facc15";
  ctx.fillText(idText, x + pad, y + pad * 0.8 + titleSize + 2 * scale);
}

async function addWatermark(blob: Blob, sotId: string): Promise<{ blob: Blob; extension: string } | null> {
  if (typeof MediaRecorder === "undefined") return null;

  const videoUrl = URL.createObjectURL(blob);
  const video = document.createElement("video");
  video.src = videoUrl;
  video.preload = "auto";
  video.playsInline = true;
  video.muted = false;
  video.style.cssText = "position:fixed;left:-10000px;top:0;width:1px;height:1px;opacity:0";
  document.body.appendChild(video);

  let canvasStream: MediaStream | null = null;
  let sourceStream: MediaStream | null = null;
  try {
    await new Promise<void>((resolve, reject) => {
      if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
        resolve();
        return;
      }
      video.addEventListener("loadedmetadata", () => resolve(), { once: true });
      video.addEventListener("error", () => reject(new Error("Video could not be decoded")), { once: true });
      video.load();
    });

    if (!video.videoWidth || !video.videoHeight || typeof HTMLCanvasElement.prototype.captureStream !== "function") return null;
    const mimeType = ["video/mp4", "video/webm;codecs=vp8,opus", "video/webm;codecs=vp9,opus", "video/webm"]
      .find((candidate) => MediaRecorder.isTypeSupported(candidate));
    if (!mimeType) return null;

    const canvas = document.createElement("canvas");
    const ratio = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.max(2, Math.round(video.videoWidth * ratio));
    canvas.height = Math.max(2, Math.round(video.videoHeight * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    canvasStream = canvas.captureStream(24);
    sourceStream = typeof video.captureStream === "function" ? video.captureStream() : null;
    const output = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...(sourceStream?.getAudioTracks() ?? []),
    ]);
    const recorder = new MediaRecorder(output, { mimeType, videoBitsPerSecond: 3_000_000 });
    const chunks: BlobPart[] = [];
    const recorded = new Promise<Blob>((resolve, reject) => {
      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size) chunks.push(event.data);
      });
      recorder.addEventListener("error", () => reject(new Error("Video recording failed")), { once: true });
      recorder.addEventListener("stop", () => resolve(new Blob(chunks, { type: mimeType })), { once: true });
    });

    const drawFrame = () => {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      drawSottokWatermark(ctx, canvas.width, canvas.height, sotId);
      if (!video.ended && recorder.state !== "inactive") window.requestAnimationFrame(drawFrame);
    };

    recorder.start(1000);
    drawFrame();
    await video.play();
    await new Promise<void>((resolve, reject) => {
      video.addEventListener("ended", () => resolve(), { once: true });
      video.addEventListener("error", () => reject(new Error("Video playback failed")), { once: true });
    });
    if (recorder.state !== "inactive") recorder.stop();
    const rendered = await recorded;
    if (!rendered.size) return null;
    return { blob: rendered, extension: mimeType.includes("mp4") ? "mp4" : "webm" };
  } finally {
    video.pause();
    video.remove();
    URL.revokeObjectURL(videoUrl);
    canvasStream?.getTracks().forEach((track) => track.stop());
    sourceStream?.getTracks().forEach((track) => track.stop());
  }
}

/** Downloads a video with a burned-in SOT TOK watermark and its creator's SOT ID when supported. */
export async function downloadVideo(url: string, name = "SOT-TOK-video", sotId = ""): Promise<VideoDownloadResult> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("fetch failed");
    const blob = await res.blob();
    try {
      const watermarked = await addWatermark(blob, sotId);
      if (watermarked) {
        saveVideo(watermarked.blob, name, watermarked.extension);
        return "watermarked";
      }
    } catch {
      // Keep downloads available on browsers that cannot render watermarked video.
    }
    saveVideo(blob, name, blob.type.includes("mp4") ? "mp4" : "webm");
    return "original";
  } catch {
    window.open(url, "_blank");
    return "failed";
  }
}

export const notifText: Record<string, string> = {
  like: "আপনার ভিডিওতে লাইক দিয়েছে",
  comment: "আপনার ভিডিওতে কমেন্ট করেছে",
  follow: "আপনাকে ফলো করেছে",
  message: "আপনাকে মেসেজ পাঠিয়েছে",
  gift: "আপনার ভিডিওতে গিফট পাঠিয়েছে",
};

export function notificationsEnabled() {
  return typeof window !== "undefined" && localStorage.getItem("sottok-notif") !== "off";
}
