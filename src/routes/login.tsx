import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ShieldCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { SotTokLogo } from "@/components/SotTokLogo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "সাইন ইন — SOT TOK" },
      { name: "description", content: "Gmail দিয়ে সাইন ইন করুন অথবা নতুন SOT TOK আইডি তৈরি করুন।" },
      { property: "og:title", content: "সাইন ইন — SOT TOK" },
      { property: "og:description", content: "Gmail দিয়ে সাইন ইন করুন অথবা নতুন SOT TOK আইডি তৈরি করুন।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [fullName, setFullName] = useState("");
  const [gmailId, setGmailId] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (user) navigate({ to: "/feed" });
  }, [user, navigate]);

  const signInGoogle = async () => {
    setGoogleLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
        extraParams: { prompt: "select_account" },
      });
      if (result.error) {
        setGoogleLoading(false);
        toast.error("Gmail দিয়ে সাইন ইন করা যায়নি। আবার চেষ্টা করুন।");
        return;
      }
      if (result.redirected) return;
      setGoogleLoading(false);
      navigate({ to: "/feed" });
    } catch {
      setGoogleLoading(false);
      toast.error("Gmail দিয়ে সাইন ইন করা যায়নি। আবার চেষ্টা করুন।");
    }
  };

  const createId = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = gmailId.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
    if (!fullName.trim()) {
      toast.error("পুরো নাম লিখুন।");
      return;
    }
    if (id.length < 3) {
      toast.error("অন্তত ৩ অক্ষরের আইডি লিখুন।");
      return;
    }
    if (password.length < 6) {
      toast.error("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
      return;
    }


    setCreating(true);
    const email = `${id}@sottok.com`;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: fullName.trim(), username: id },
      },
    });
    setCreating(false);
    if (error) {
      toast.error(
        error.message.includes("already")
          ? "এই আইডি আগে থেকেই আছে। অন্য আইডি চেষ্টা করুন।"
          : error.message,
      );
      return;
    }
    toast.success(`আইডি তৈরি হয়েছে: ${email}`);
    navigate({ to: "/feed" });
  };

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-black px-6 pb-10 pt-5 text-white">
      <button
        onClick={() => navigate({ to: "/" })}
        aria-label="পিছনে"
        className="mb-2 flex h-9 w-9 items-center justify-center rounded-full"
      >
        <ArrowLeft className="h-6 w-6 text-white" />
      </button>

      <div className="flex flex-col items-center">
        <SotTokLogo size={92} />
        <h1 className="mt-4 font-display text-[30px] font-bold text-brand" style={{ letterSpacing: "2px" }}>
          SOT TOK
        </h1>
        <p className="mt-1 text-sm text-gold">নিজের পরিচয় নিজেই তৈরি করো</p>
      </div>

      <p className="mt-6 text-center text-[13px] leading-relaxed text-white/70">
        Gmail দিয়ে সাইন ইন করুন। নতুন অ্যাকাউন্টে একটি স্থায়ী SOT TOK আইডি তৈরি হবে এবং আপনার নাম
        সিস্টেমে সুরক্ষিত থাকবে।
      </p>

      <div className="mt-4 flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-green-500/60 px-3 py-1 text-[11px] text-green-400">
          <ShieldCheck className="h-3.5 w-3.5" /> 100% Safe &amp; Private
        </span>
      </div>

      <Button
        type="button"
        onClick={signInGoogle}
        disabled={googleLoading}
        variant="outline"
        className="google-signin-button mt-6 h-12 w-full gap-2.5 rounded-xl px-3 text-sm font-medium disabled:opacity-70"
      >
        {googleLoading ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : (
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
          </svg>
        )}
        Google দিয়ে চালিয়ে যান
      </Button>
      <p className="mt-2 text-center text-[11px] leading-relaxed text-white/55">
        ফোনে থাকা Gmail অ্যাকাউন্ট বেছে নিন—প্রথমবারেই SOT TOK অ্যাকাউন্ট তৈরি হবে।
      </p>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/15" />
        <span className="text-[11px] text-white/40">অথবা</span>
        <div className="h-px flex-1 bg-white/15" />
      </div>

      <form onSubmit={createId} className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <p className="mb-3 text-[14px] font-semibold text-white">নতুন Gmail খুলতে চাই</p>
        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="পুরো নাম"
          className="mb-3 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-brand"
        />
        <input
          value={gmailId}
          onChange={(e) => setGmailId(e.target.value)}
          placeholder="sottok123"
          autoCapitalize="none"
          className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-brand"
        />
        <p className="mb-3 mt-1.5 text-[11px] text-white/45">
          নতুন gmail আইডি লিখুন — আপনার ঠিকানা হবে{" "}
          <span className="text-gold">{(gmailId || "sottok123").toLowerCase()}@sottok.com</span>
        </p>
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          placeholder="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"
          className="mb-4 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-brand"
        />
        <button
          type="submit"
          disabled={creating}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold py-3 text-[15px] font-bold text-black disabled:opacity-70"
        >
          {creating && <Loader2 className="h-4 w-4 animate-spin" />}
          নতুন আইডি তৈরি করুন
        </button>
      </form>

      <p className="mt-8 text-center text-[11px] text-white/40">
        <Link to="/login" className="underline-offset-2 hover:underline">
          Privacy Policy
        </Link>{" "}
        •{" "}
        <Link to="/login" className="underline-offset-2 hover:underline">
          Terms of Service
        </Link>
      </p>
    </div>
  );
}
