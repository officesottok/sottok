import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
export function UpdateNoticeComposer() {
 const { user } = useAuth();
 const { data: allowed } = useQuery({ queryKey: ["can-broadcast-update", user?.id], enabled: !!user, queryFn: async () => {
  const { data, error } = await supabase.rpc("can_broadcast_app_update");
  return !error && data === true;
 }});
 const [title, setTitle] = useState("SOT TOK অ্যাপ আপডেট হয়েছে");
 const [body, setBody] = useState("SOT TOK অ্যাপে নতুন আপডেট এসেছে। অ্যাপটি খুলে দেখুন।");
 const [busy, setBusy] = useState(false);
 if (!user || !allowed) return null;
 const send = async () => {
  if (busy || !title.trim() || !body.trim() || !window.confirm("সব বর্তমান ইউজারকে নোটিফিকেশন পাঠাবেন?")) return;
  setBusy(true);
  try {
   const { data, error } = await supabase.rpc("broadcast_app_update", { announcement_title: title.trim(), announcement_body: body.trim() });
   if (error) throw error;
   toast.success(String(data) + " জনের ইন-অ্যাপ নোটিফিকেশনে পাঠানো হয়েছে।");
  } catch { toast.error("নোটিফিকেশন পাঠানো যায়নি।"); }
  finally { setBusy(false); }
 };
 return <section className="mx-4 mt-4 space-y-2 rounded-xl border border-white/15 p-3">
 <h2 className="font-semibold">অ্যাপ আপডেট ঘোষণা</h2>
 <input className="w-full rounded bg-white/10 p-2" value={title} maxLength={100} onChange={e => setTitle(e.target.value)} aria-label="ঘোষণার শিরোনাম" />
 <textarea className="w-full rounded bg-white/10 p-2" value={body} maxLength={1000} onChange={e => setBody(e.target.value)} aria-label="ঘোষণার বার্তা" />
 <button className="rounded-lg bg-brand px-4 py-2" disabled={busy || !title.trim() || !body.trim()} onClick={() => void send()}>{busy ? "পাঠানো হচ্ছে…" : "সবাইকে নোটিফিকেশন পাঠান"}</button>
 </section>;
}