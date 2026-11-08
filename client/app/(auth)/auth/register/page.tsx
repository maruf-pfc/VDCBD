"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";
import { RiMailLine, RiLockLine, RiUserLine, RiEyeLine, RiEyeOffLine, RiGraduationCapLine } from "react-icons/ri";
import { authService } from "@/services/auth.service";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "@/hooks/useTranslation";

const schema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Must contain at least one uppercase letter")
    .regex(/[0-9]/, "Must contain at least one number")
    .regex(/[^a-zA-Z0-9]/, "Must contain at least one special character"),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [showPass, setShowPass] = useState(false);
  const { language } = useTranslation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      authService.register({ fullName: data.fullName, email: data.email, password: data.password }),
    onSuccess: (res, variables) => {
      if (!res.data) { toast.error(res.message); return; }
      login(res.data);
      toast.success(
        language === "en"
          ? "Account created successfully! We sent a verification link to your email."
          : "অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে! আমরা আপনার ইমেইলে একটি ভেরিফিকেশন লিংক পাঠিয়েছি।"
      );
      router.push(`/auth/verify-email?email=${encodeURIComponent(variables.email)}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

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
            {language === "en" ? "Create Your Account" : "অ্যাকাউন্ট তৈরি করুন"}
          </h1>
          <p className="text-muted-foreground mt-1 text-xs font-sans">
            {language === "en" ? "Start your learning journey today — free to register" : "আজই আপনার লার্নিং যাত্রা শুরু করুন — রেজিস্ট্রেশন সম্পূর্ণ বিনামূল্যে"}
          </p>
        </div>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          {/* Full Name */}
          <div className="space-y-1">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground" htmlFor="fullName">
              {language === "en" ? "Full Name" : "পূর্ণ নাম"}
            </label>
            <div className="relative">
              <RiUserLine className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
              <input
                id="fullName"
                type="text"
                placeholder="John Doe"
                autoComplete="name"
                {...register("fullName")}
                className="w-full pl-9 pr-4 py-2 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
              />
            </div>
            {errors.fullName && <p className="text-[10px] text-destructive font-mono">{errors.fullName.message}</p>}
          </div>

          {/* Email */}
          <div className="space-y-1">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground" htmlFor="reg-email">
              {language === "en" ? "Email Address" : "ইমেইল ঠিকানা"}
            </label>
            <div className="relative">
              <RiMailLine className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
              <input
                id="reg-email"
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
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground" htmlFor="reg-password">
              {language === "en" ? "Password" : "পাসওয়ার্ড"}
            </label>
            <div className="relative">
              <RiLockLine className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
              <input
                id="reg-password"
                type={showPass ? "text" : "password"}
                placeholder="Min 8 chars, A-Z, 0-9, symbol"
                autoComplete="new-password"
                {...register("password")}
                className="w-full pl-9 pr-9 py-2 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
              />
              <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer">
                {showPass ? <RiEyeOffLine className="text-sm" /> : <RiEyeLine className="text-sm" />}
              </button>
            </div>
            {errors.password && <p className="text-[10px] text-destructive font-mono">{errors.password.message}</p>}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground" htmlFor="confirmPassword">
              {language === "en" ? "Confirm Password" : "পাসওয়ার্ড নিশ্চিত করুন"}
            </label>
            <div className="relative">
              <RiLockLine className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
              <input
                id="confirmPassword"
                type={showPass ? "text" : "password"}
                placeholder={language === "en" ? "Repeat password" : "পাসওয়ার্ড পুনরায় লিখুন"}
                autoComplete="new-password"
                {...register("confirmPassword")}
                className="w-full pl-9 pr-4 py-2 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
              />
            </div>
            {errors.confirmPassword && <p className="text-[10px] text-destructive font-mono">{errors.confirmPassword.message}</p>}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full py-2.5 rounded bg-primary text-primary-foreground font-heading font-bold text-xs uppercase tracking-wider hover:opacity-90 disabled:opacity-60 transition-opacity shadow-sm cursor-pointer"
          >
            {mutation.isPending 
              ? (language === "en" ? "Creating account..." : "তৈরি হচ্ছে...") 
              : (language === "en" ? "Create Account" : "অ্যাকাউন্ট তৈরি করুন")}
          </button>
        </form>

        <p className="text-xs text-center text-muted-foreground border-t border-border/60 pt-4 font-sans">
          {language === "en" ? "Already have an account?" : "ইতিমধ্যে অ্যাকাউন্ট আছে?"}{" "}
          <Link href="/auth/login" className="text-primary font-bold hover:underline">
            {language === "en" ? "Sign in instead" : "লগইন করুন"}
          </Link>
        </p>
      </div>
    </div>
  );
}
