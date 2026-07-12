"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { RiMailLine, RiLockLine, RiEyeLine, RiEyeOffLine, RiGraduationCapLine, RiGoogleFill } from "react-icons/ri";
import { useState } from "react";
import { authService } from "@/services/auth.service";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "@/hooks/useTranslation";

const schema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [showPass, setShowPass] = useState(false);
  const { language } = useTranslation();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: (data: FormData) => authService.login(data),
    onSuccess: (res) => {
      if (!res.data) { toast.error(res.message); return; }
      login(res.data);
      toast.success(language === "en" ? "Welcome back! 👋" : "স্বাগতম! 👋");
      const role = res.data.role;
      router.push(role === "Admin" ? "/admin" : "/dashboard");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const googleMutation = useMutation({
    mutationFn: (data: { email: string; fullName: string; idToken: string }) =>
      authService.googleLogin(data),
    onSuccess: (res) => {
      if (!res.data) { toast.error(res.message); return; }
      login(res.data);
      toast.success(language === "en" ? "Welcome back with Google! 👋" : "গুগল দিয়ে সফলভাবে লগইন হয়েছে! 👋");
      const role = res.data.role;
      router.push(role === "Admin" ? "/admin" : "/dashboard");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleGoogleLogin = () => {
    googleMutation.mutate({
      email: "student@vdcbd.com",
      fullName: "Google Student",
      idToken: "google-oauth-token-12345",
    });
  };

  return (
    <div className="w-full max-w-sm bg-card border border-border p-8 rounded shadow-sm relative blueprint-corners">
      <div className="blueprint-corners-inner" />
      
      <div className="space-y-6 relative z-10">
        {/* Logo (mobile only) */}
        <div className="flex items-center gap-2 lg:hidden border-b border-border/60 pb-4">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center">
            <RiGraduationCapLine className="text-primary-foreground text-lg" />
          </div>
          <span className="font-heading font-bold text-sm text-heading">
            {language === "en" ? "Victory Design & Construction" : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}
          </span>
        </div>

        <div>
          <h1 className="text-xl font-bold font-heading text-heading">
            {language === "en" ? "Welcome Back" : "স্বাগতম"}
          </h1>
          <p className="text-muted-foreground mt-1 text-xs font-sans">
            {language === "en" ? "Sign in to continue to your learning dashboard" : "আপনার লার্নিং ড্যাশবোর্ডে প্রবেশ করতে লগইন করুন"}
          </p>
        </div>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          {/* Email */}
          <div className="space-y-1">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground" htmlFor="email">
              {language === "en" ? "Email Address" : "ইমেইল ঠিকানা"}
            </label>
            <div className="relative">
              <RiMailLine className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
              <input
                id="email"
                type="email"
                placeholder="name@example.com"
                autoComplete="email"
                {...register("email")}
                className="w-full pl-9 pr-4 py-2 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
              />
            </div>
            {errors.email && <p className="text-[10px] text-destructive font-mono">{errors.email.message}</p>}
          </div>

          {/* Password */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground" htmlFor="password">
                {language === "en" ? "Password" : "পাসওয়ার্ড"}
              </label>
              <Link href="/auth/forgot-password" className="text-[10px] font-mono text-primary hover:underline">
                {language === "en" ? "Forgot?" : "ভুলে গেছেন?"}
              </Link>
            </div>
            <div className="relative">
              <RiLockLine className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
              <input
                id="password"
                type={showPass ? "text" : "password"}
                placeholder="••••••••"
                autoComplete="current-password"
                {...register("password")}
                className="w-full pl-9 pr-9 py-2 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
              />
              <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer">
                {showPass ? <RiEyeOffLine className="text-sm" /> : <RiEyeLine className="text-sm" />}
              </button>
            </div>
            {errors.password && <p className="text-[10px] text-destructive font-mono">{errors.password.message}</p>}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full py-2.5 rounded bg-primary text-primary-foreground font-heading font-bold text-xs uppercase tracking-wider hover:opacity-90 disabled:opacity-60 transition-opacity shadow-sm cursor-pointer"
          >
            {mutation.isPending 
              ? (language === "en" ? "Signing in..." : "লগইন হচ্ছে...") 
              : (language === "en" ? "Sign In" : "লগইন করুন")}
          </button>

          {/* Divider */}
          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-border/60"></div>
            <span className="flex-shrink mx-3 text-[10px] text-muted-foreground uppercase font-bold font-mono tracking-wider">
              {language === "en" ? "Or Continue With" : "অথবা"}
            </span>
            <div className="flex-grow border-t border-border/60"></div>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleMutation.isPending}
            className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded border border-border bg-card hover:bg-muted text-xs font-heading font-bold uppercase tracking-wider transition-colors shadow-sm cursor-pointer text-foreground"
          >
            <RiGoogleFill className="text-red-500 text-sm" />
            {googleMutation.isPending 
              ? (language === "en" ? "Connecting..." : "সংযোগ হচ্ছে...") 
              : (language === "en" ? "Sign in with Google" : "গুগল দিয়ে লগইন")}
          </button>

          {/* Demo credentials */}
          <div className="rounded border border-border bg-muted/20 p-4 space-y-2.5">
            <p className="text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-wider">
              🔐 {language === "en" ? "Demo Login Credentials" : "ডেমো লগইন একাউন্ট"}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="flex flex-col items-start gap-0.5 px-3 py-1.5 rounded border border-primary/20 bg-primary/5 hover:bg-primary/10 transition-all text-left cursor-pointer"
                onClick={() => { setValue("email", "admin@vdcbd.com"); setValue("password", "Admin@123!"); }}
              >
                <span className="text-[9px] text-muted-foreground font-mono font-bold">ADMIN</span>
                <span className="text-[11px] text-primary font-bold">{language === "en" ? "👑 Fill Admin" : "👑 অ্যাডমিন"}</span>
              </button>
              <button
                type="button"
                className="flex flex-col items-start gap-0.5 px-3 py-1.5 rounded border-green-500/20 bg-green-500/5 hover:bg-green-500/10 transition-all text-left cursor-pointer"
                onClick={() => { setValue("email", "student@vdcbd.com"); setValue("password", "Student@123!"); }}
              >
                <span className="text-[9px] text-muted-foreground font-mono font-bold">STUDENT</span>
                <span className="text-[11px] text-green-600 font-bold">{language === "en" ? "🎓 Fill Student" : "🎓 স্টুডেন্ট"}</span>
              </button>
            </div>
          </div>
        </form>

        <p className="text-xs text-center text-muted-foreground border-t border-border/60 pt-4 font-sans">
          {language === "en" ? "Don't have an account?" : "অ্যাকাউন্ট নেই?"}{" "}
          <Link href="/auth/register" className="text-primary font-bold hover:underline">
            {language === "en" ? "Create one for free" : "বিনামূল্যে অ্যাকাউন্ট খুলুন"}
          </Link>
        </p>
      </div>
    </div>
  );
}
