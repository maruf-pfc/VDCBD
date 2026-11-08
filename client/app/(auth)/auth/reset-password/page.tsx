"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useState, Suspense } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { RiLockLine, RiEyeLine, RiEyeOffLine, RiGraduationCapLine, RiCheckDoubleLine } from "react-icons/ri";
import { authService } from "@/services/auth.service";
import { useTranslation } from "@/hooks/useTranslation";

const schema = z
  .object({
    email: z.string().email("Invalid email address"),
    token: z.string().min(1, "Reset token is required"),
    newPassword: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(6, "Please confirm your password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FormData = z.infer<typeof schema>;

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { language } = useTranslation();
  const [showPass, setShowPass] = useState(false);

  const initialEmail = searchParams.get("email") || "";
  const rawToken = searchParams.get("token") || "";
  const initialToken = rawToken.includes(" ") ? rawToken.replace(/ /g, "+") : rawToken;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: initialEmail,
      token: initialToken,
      newPassword: "",
      confirmPassword: "",
    },
  });

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      authService.resetPassword({
        email: data.email,
        token: data.token,
        newPassword: data.newPassword,
      }),
    onSuccess: (res) => {
      toast.success(
        res.message ||
          (language === "en"
            ? "Password reset successfully! Please log in."
            : "পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে! লগইন করুন।")
      );
      router.push("/auth/login");
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          (language === "en"
            ? "Password reset failed. Invalid or expired token."
            : "পাসওয়ার্ড রিসেট ব্যর্থ হয়েছে। টোকেন মেয়াদোত্তীর্ণ বা ভুল।")
      );
    },
  });

  return (
    <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
      {/* Hidden Token if present, or input */}
      <input type="hidden" {...register("token")} />

      {/* Email */}
      <div className="space-y-1">
        <label
          className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground"
          htmlFor="email"
        >
          {language === "en" ? "Email Address" : "ইমেইল ঠিকানা"}
        </label>
        <input
          id="email"
          type="email"
          {...register("email")}
          className="w-full px-3 py-2 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
        />
        {errors.email && (
          <p className="text-[10px] text-destructive font-mono">{errors.email.message}</p>
        )}
      </div>

      {!initialToken && (
        <div className="space-y-1">
          <label
            className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground"
            htmlFor="token"
          >
            {language === "en" ? "Reset Token / Code" : "রিসেট কোড"}
          </label>
          <input
            id="token"
            type="text"
            placeholder="Paste code from email"
            {...register("token")}
            className="w-full px-3 py-2 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground font-mono"
          />
          {errors.token && (
            <p className="text-[10px] text-destructive font-mono">{errors.token.message}</p>
          )}
        </div>
      )}

      {/* New Password */}
      <div className="space-y-1">
        <label
          className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground"
          htmlFor="newPassword"
        >
          {language === "en" ? "New Password" : "নতুন পাসওয়ার্ড"}
        </label>
        <div className="relative">
          <RiLockLine className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
          <input
            id="newPassword"
            type={showPass ? "text" : "password"}
            placeholder="••••••••"
            autoComplete="new-password"
            {...register("newPassword")}
            className="w-full pl-9 pr-9 py-2 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
          />
          <button
            type="button"
            onClick={() => setShowPass(!showPass)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            {showPass ? <RiEyeOffLine className="text-sm" /> : <RiEyeLine className="text-sm" />}
          </button>
        </div>
        {errors.newPassword && (
          <p className="text-[10px] text-destructive font-mono">{errors.newPassword.message}</p>
        )}
      </div>

      {/* Confirm Password */}
      <div className="space-y-1">
        <label
          className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground"
          htmlFor="confirmPassword"
        >
          {language === "en" ? "Confirm New Password" : "নতুন পাসওয়ার্ড নিশ্চিত করুন"}
        </label>
        <div className="relative">
          <RiLockLine className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
          <input
            id="confirmPassword"
            type={showPass ? "text" : "password"}
            placeholder="••••••••"
            autoComplete="new-password"
            {...register("confirmPassword")}
            className="w-full pl-9 pr-4 py-2 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
          />
        </div>
        {errors.confirmPassword && (
          <p className="text-[10px] text-destructive font-mono">{errors.confirmPassword.message}</p>
        )}
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={mutation.isPending}
        className="w-full py-2.5 rounded bg-primary text-primary-foreground font-heading font-bold text-xs uppercase tracking-wider hover:opacity-90 disabled:opacity-60 transition-opacity shadow-sm cursor-pointer flex items-center justify-center gap-2"
      >
        <RiCheckDoubleLine className="text-sm" />
        {mutation.isPending
          ? language === "en"
            ? "Updating Password..."
            : "পাসওয়ার্ড পরিবর্তন হচ্ছে..."
          : language === "en"
          ? "Update Password"
          : "পাসওয়ার্ড পরিবর্তন করুন"}
      </button>

      <div className="pt-2 text-center">
        <Link
          href="/auth/login"
          className="text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
        >
          {language === "en" ? "Back to Login" : "লগইন পেজে ফিরুন"}
        </Link>
      </div>
    </form>
  );
}

export default function ResetPasswordPage() {
  const { language } = useTranslation();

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
            {language === "en" ? "Set New Password" : "নতুন পাসওয়ার্ড দিন"}
          </h1>
          <p className="text-muted-foreground mt-1 text-xs font-sans">
            {language === "en"
              ? "Enter your email, reset code, and choose a secure new password."
              : "আপনার ইমেইল, রিসেট কোড এবং নতুন পাসওয়ার্ড দিন।"}
          </p>
        </div>

        <Suspense fallback={<div className="text-center py-6 text-xs text-muted-foreground font-mono">Loading...</div>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
