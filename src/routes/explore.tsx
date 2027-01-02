import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/BottomNav";
import { PhoneShell } from "@/components/PhoneShell";

export const Route = createFileRoute("/explore")({
  head: () => ({
    meta: [
      { title: "Explore — SOT TOK" },
      { name: "description", content: "ট্রেন্ডিং চ্যালেঞ্জ, ফুড, কমেডি আর নতুন ক্রিয়েটর খুঁজে নিন।" },
      { property: "og:title", content: "Explore — SOT TOK" },
      { property: "og:description", content: "ট্রেন্ডিং চ্যালেঞ্জ, ফুড, কমেডি আর নতুন ক্রিয়েটর খুঁজে নিন।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExplorePage,
});

const tabs = ["Trending", "Comedy", "Food", "Dance|Sing", "Family", "Beauty"];

const fallbackUsers = [
  { name: "রান্নাঘর", handle: "@rannaghor", sot: "", img: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=60" },
  { name: "India Kitchen", handle: "@india_kitchen", sot: "", img: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=60" },
  { name: "Street Food India", handle: "@streetfoodindia", sot: "", img: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&q=60" },
  { name: "মায়ের হাতের", handle: "@mayer_hater", sot: "", img: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&q=60" },
];

function useTopCreators() {
  return useQuery({
    queryKey: ["top-creators"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("sottok_id, username, full_name, avatar_url, followers_count")
        .order("followers_count", { ascending: false })
        .limit(6);
      return data ?? [];
    },
  });
}

function ExplorePage() {
  const navigate = useNavigate();
  const [active, setActive] = useState("Trending");
  const [query, setQuery] = useState("");
  const { data: creators } = useTopCreators();
  const [contest, setContest] = useState<"christmas-2026" | "new-year-2027" | null>(null);

  const submitSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().replace(/^@/, "");
    if (!q) return;
    if (/^[0-9]{8}$/.test(q)) {
      navigate({ to: "/id/$sotId", params: { sotId: q } });
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("sottok_id")
      .ilike("username", `%${q}%`)
      .limit(1)
      .maybeSingle();
    if (data?.sottok_id) navigate({ to: "/id/$sotId", params: { sotId: data.sottok_id } });
    else toast.error("কোনো ইউজার পাওয়া যায়নি");
  };

  const cards =
    creators && creators.length
      ? creators.map((c) => ({
          name: c.full_name || c.username,
          handle: "@" + c.username,
          sot: c.sottok_id,
          img: c.avatar_url && c.avatar_url.startsWith("http") ? c.avatar_url : fallbackUsers[0]!.img,
        }))
      : fallbackUsers;


  return (
    <PhoneShell className="bg-[#13121c] text-[#e4e1ef]">
      <div className="px-4 pt-5">
        <form
          onSubmit={submitSearch}
          className="flex items-center gap-2 rounded-full bg-[#292933] px-4 py-2.5"
        >
          <Search className="h-4 w-4 text-[#c5c5d9]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="SOT ID বা নাম দিয়ে খুঁজুন"
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#c5c5d9]"
          />
        </form>


        <section className="mt-4 space-y-3" aria-label="উৎসবের বিশেষ ব্যানার">
          <article className="relative isolate min-h-[148px] overflow-hidden rounded-[24px] bg-gradient-to-r from-emerald-950 via-red-900 to-rose-700 p-5 text-white shadow-lg">
            <div aria-hidden="true" className="pointer-events-none absolute -right-2 -top-5 text-[88px] opacity-20">🎄</div>
            <div aria-hidden="true" className="pointer-events-none absolute bottom-1 right-20 text-4xl opacity-80">❄️</div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-amber-200">২৫ ডিসেম্বর • Christmas Special</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Merry Christmas!</h2>
            <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-white/85">আনন্দ, ভালোবাসা আর উৎসবের মুহূর্ত শেয়ার করো SOT TOK-এ।</p>
            <button type="button" onClick={() => setContest("christmas-2026")} className="mt-3 inline-flex rounded-full bg-white px-4 py-2 text-[11px] font-bold text-emerald-950">রেজিস্ট্রেশন করুন</button>
          </article>
          <article className="relative isolate min-h-[148px] overflow-hidden rounded-[24px] bg-gradient-to-r from-indigo-950 via-violet-900 to-fuchsia-700 p-5 text-white shadow-lg">
            <div aria-hidden="true" className="pointer-events-none absolute -right-1 -top-4 text-[88px] opacity-25">🎆</div>
            <div aria-hidden="true" className="pointer-events-none absolute bottom-1 right-20 text-4xl opacity-80">✨</div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-amber-200">১ জানুয়ারি • New Year 2027</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Happy New Year!</h2>
            <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-white/85">নতুন বছর, নতুন স্বপ্ন—তোমার সেরা ভিডিও দিয়ে শুরু হোক ২০২৭।</p>
            <button type="button" onClick={() => setContest("new-year-2027")} className="mt-3 inline-flex rounded-full bg-white px-4 py-2 text-[11px] font-bold text-indigo-950">রেজিস্ট্রেশন করুন</button>
          </article>
        </section>

        {contest && (
          <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-3 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="contest-title">
            <section className="w-full max-w-md space-y-4 rounded-t-3xl bg-white p-5 text-neutral-900 sm:rounded-3xl">
              <div className="flex items-center justify-between">
                <h2 id="contest-title" className="text-lg font-bold">{contest === "christmas-2026" ? "Christmas Video Contest" : "New Year 2027 Video Contest"}</h2>
                <button type="button" onClick={() => setContest(null)} aria-label="বন্ধ করুন" className="rounded-full bg-neutral-100 px-3 py-1">✕</button>
              </div>
              <p className="text-sm text-neutral-600">এই প্রতিযোগিতার নিবন্ধন এখন চালু নেই। ব্যক্তিগত তথ্য জমা নেওয়া হচ্ছে না।</p>
              <button type="button" onClick={() => setContest(null)} className="w-full rounded-xl bg-indigo-600 py-3 font-bold text-white">বন্ধ করুন</button>
            </section>
          </div>
        )}

        <div className="no-scrollbar mt-4 flex gap-5 overflow-x-auto border-b border-neutral-200">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setActive(t)}
              className={`whitespace-nowrap pb-2 text-[14px] ${
                active === t ? "border-b-2 border-pink font-bold text-neutral-900" : "text-neutral-500"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <p className="py-10 text-center text-[13px] text-neutral-400">
          এখনো কোনো ট্রেন্ডিং হ্যাশট্যাগ নেই।
        </p>

        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-neutral-900">Recommended Users</h3>
          <button className="text-[12px] font-medium text-pink">Show all</button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          {cards.map((u) => (
            <div key={u.handle} className="overflow-hidden rounded-2xl border border-neutral-200">
              <img src={u.img} alt={`${u.name} video cover`} className="h-28 w-full object-cover" loading="lazy" />
              <div className="p-3">
                <p className="text-[13px] font-semibold text-neutral-900">{u.name}</p>
                <p className="text-[11px] text-neutral-500">{u.handle}</p>
                <button
                  onClick={() => u.sot && navigate({ to: "/id/$sotId", params: { sotId: u.sot } })}
                  className="mt-2 w-full rounded-lg bg-pink py-1.5 text-[12px] font-semibold text-white"
                >
                  Follow
                </button>
              </div>
            </div>
          ))}

        </div>
      </div>
      <BottomNav />
    </PhoneShell>
  );
}
