import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ShieldCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SotTokLogo } from "@/components/SotTokLogo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "সাইন ইন — SOT TOK" },
      { name: "description", content: "Gmail দিয়ে সাইন ইন করুন অথবা নতুন SOT TOK আইডি তৈরি করুন।" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState<"login" | "signup" | "forgot">("login");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  useEffect(() => {
    if (user) navigate({ to: "/feed" });
  }, [user, navigate]);

  // GOOGLE - সবাই Google দিয়ে Sign Up করতে পারবে
  const signInGoogle = async () => {
    setGoogleLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/feed`,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) {
      setGoogleLoading(false);
      toast.error("Gmail দিয়ে সাইন ইন করা যায়নি। আবার চেষ্টা করুন।");
    }
  };

  // নতুন SIGN UP - নাম + Gmail + Password + Confirm -> Gmail এ OTP
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return toast.error("পুরো নাম লিখুন।");
    if (!email.includes("@")) return toast.error("সঠিক Gmail লিখুন।");
    if (password.length < 6) return toast.error("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
    if (password !== confirmPassword) return toast.error("দুটো পাসওয়ার্ড মিলছে না।");
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/feed`,
        data: { full_name: fullName.trim(), username: email.split("@")[0] },
      },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message.includes("already") ? "এই Gmail দিয়ে অ্যাকাউন্ট আগেই আছে। Login করুন।" : error.message);
      return;
    }
    await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase() });
    setOtpSent(true);
    toast.success("Gmail এ OTP পাঠিয়ে দিয়েছি, চেক করো");
  };

  // OTP দিলেই অ্যাকাউন্ট খুলবে
  const verifyOtp = async () => {
    if (otp.length < 6) return toast.error("৬ সংখ্যার OTP লিখুন।");
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: otp,
      type: "email",
    });
    setLoading(false);
    if (error) return toast.error("OTP ভুল হয়েছে।");
    toast.success("অ্যাকাউন্ট খুলে গেছে!");
    navigate({ to: "/feed" });
  };

  // পুরোনো LOGIN - Gmail + Password দিলে পুরোনো ID খুলবে
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setLoading(false);
    if (error) return toast.error("Gmail বা Password ভুল হয়েছে।");
    toast.success("লগইন হয়ে গেছে!");
    navigate({ to: "/feed" });
  };

  // FORGOT - Gmail দিলে OTP / Link আসবে -> নতুন Password
  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/login`,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Gmail এ নতুন Password এর লিংক পাঠিয়ে দিয়েছি।");
  };

  const inputCls = "w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-brand";

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-black px-6 pb-10 pt-5 text-white">
      <button onClick={() => navigate({ to: "/" })} className="mb-2 flex h-9 w-9 items-center justify-center rounded-full">
        <ArrowLeft className="h-6 w-6 text-white" />
      </button>
      <div className="flex flex-col items-center">
        <SotTokLogo size={92} />
        <h1 className="mt-4 font-display text-[30px] font-bold text-brand" style={{ letterSpacing: "2px" }}>SOT TOK</h1>
        <p className="mt-1 text-sm text-gold">নিজের পরিচয় নিজেই তৈরি করো</p>
      </div>
      <div className="mt-4 flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-green-500/60 px-3 py-1 text-[11px] text-green-400">
          <ShieldCheck className="h-3.5 w-3.5" /> 100% Safe & Private
        </span>
      </div>

      <Button type="button" onClick={signInGoogle} disabled={googleLoading} variant="outline" className="mt-6 h-12 w-full gap-2.5 rounded-xl px-3 text-sm font-medium disabled:opacity-70">
        {googleLoading ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : (
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" /><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" /><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" /><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" /></svg>
        )}
        Google দিয়ে চালিয়ে যান
      </Button>
      <p className="mt-2 text-center text-[11px] text-white/55">ফোনে থাকা Gmail অ্যাকাউন্ট বেছে নিন — প্রথমবারেই SOT TOK অ্যাকাউন্ট তৈরি হবে।</p>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/15" />
        <span className="text-[11px] text-white/40">অথবা</span>
        <div className="h-px flex-1 bg-white/15" />
      </div>

      <div className="mb-4 flex rounded-full bg-white/10 p-1">
        <button onClick={() => setTab("login")} className={`flex-1 rounded-full py-2 text-[13px] font-bold ${tab === "login" ? "bg-white text-black" : "text-white/70"}`}>Login</button>
        <button onClick={() => setTab("signup")} className={`flex-1 rounded-full py-2 text-[13px] font-bold ${tab === "signup" ? "bg-white text-black" : "text-white/70"}`}>নতুন অ্যাকাউন্ট</button>
        <button onClick={() => setTab("forgot")} className={`flex-1 rounded-full py-2 text-[13px] font-bold ${tab === "forgot" ? "bg-white text-black" : "text-white/70"}`}>ভুলে গেছি</button>
      </div>

      {tab === "signup" && (
        <form onSubmit={handleSignUp} className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
          {!otpSent ? (
            <>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="পুরো নাম" className={inputCls} />
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="তোমার আসল Gmail - example@gmail.com" type="email" className={inputCls} />
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)" className={inputCls} />
              <input value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} type="password" placeholder="Confirm Password" className={inputCls} />
              <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold py-3 text-[15px] font-bold text-black disabled:opacity-70">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />} OTP পাঠাও
              </button>
            </>
          ) : (
            <>
              <p className="text-center text-[13px] text-white/70">{email} এ OTP গেছে</p>
              <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="৬ সংখ্যার OTP লিখুন" inputMode="numeric" className={inputCls} />
              <button type="button" onClick={verifyOtp} disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold py-3 text-[15px] font-bold text-black disabled:opacity-70">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />} OTP দিয়ে অ্যাকাউন্ট খোলো
              </button>
            </>
          )}
        </form>
      )}

      {tab === "login" && (
        <form onSubmit={handleLogin} className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Gmail" type="email" className={inputCls} />
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="Password" className={inputCls} />
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold py-3 text-[15px] font-bold text-black disabled:opacity-70">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />} Login করো
          </button>
        </form>
      )}

      {tab === "forgot" && (
        <form onSubmit={handleForgot} className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
          <p className="text-[13px] text-white/70">তোমার Gmail লিখো, ওই Gmail এ নতুন Password এর লিংক / OTP যাবে।</p>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="তোমার Gmail" type="email" className={inputCls} />
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold py-3 text-[15px] font-bold text-black disabled:opacity-70">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />} OTP / Link পাঠাও
          </button>
        </form>
      )}

      <p className="mt-8 text-center text-[11px] text-white/40">
        <Link to="/login" className="underline-offset-2 hover:underline">Privacy Policy</Link> • <Link to="/login" className="underline-offset-2 hover:underline">Terms of Service</Link>
      </p>
    </div>
  );
}