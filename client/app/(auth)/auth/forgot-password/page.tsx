"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { RiMailLine, RiArrowLeftLine, RiCheckLine, RiGraduationCapLine } from "react-icons/ri";
import { authService } from "@/services/auth.service";
import { useTranslation } from "@/hooks/useTranslation";

const schema = z.object({
  email: z.string().email("Invalid email address"),
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const { language } = useTranslation();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: (data: FormData) => authService.forgotPassword(data.email),
    onSuccess: (res, variables) => {
      setSubmittedEmail(variables.email);
      toast.success(
        res.message ||
          (language === "en"
            ? "Password reset instructions sent!"
            : "পাসওয়ার্ড রিসেট করার নির্দেশনা পাঠানো হয়েছে!")
      );
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          (language === "en"
            ? "Failed to send reset link."
            : "রিসেট লিংক পাঠাতে ব্যর্থ হয়েছে।")
      );
    },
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
            {language === "en" ? "Reset Password" : "পাসওয়ার্ড রিসেট"}
          </h1>
          <p className="text-muted-foreground mt-1 text-xs font-sans">
            {language === "en"
              ? "Enter your email address and we'll send you a password reset link."
              : "আপনার ইমেইল ঠিকানা দিন, আমরা পাসওয়ার্ড রিসেট করার লিংক পাঠিয়ে দিব।"}
          </p>
        </div>

        {submittedEmail ? (
          <div className="space-y-4 text-center py-4">
            <div className="w-12 h-12 rounded-full bg-green-500/10 text-green-600 flex items-center justify-center mx-auto border border-green-500/20">
              <RiCheckLine className="text-2xl" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold text-heading">
                {language === "en" ? "Check your inbox" : "আপনার ইনবক্স চেক করুন"}
              </p>
              <p className="text-[11px] text-muted-foreground font-mono">
                {submittedEmail}
              </p>
              <p className="text-[11px] text-muted-foreground pt-2">
                {language === "en"
                  ? "If an account exists with this email, you will receive password reset instructions shortly."
                  : "যদি এই ইমেইলে অ্যাকাউন্ট থেকে থাকে, তবে কিছুক্ষণের মধ্যে রিসেট নির্দেশনা পাবেন।"}
              </p>
            </div>

            <Link
              href="/auth/login"
              className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-primary hover:underline pt-2 uppercase tracking-wider"
            >
              <RiArrowLeftLine />
              {language === "en" ? "Back to Sign In" : "লগইন পেজে ফিরুন"}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
            {/* Email */}
            <div className="space-y-1">
              <label
                className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground"
                htmlFor="email"
              >
                {language === "en" ? "Registered Email Address" : "নিবন্ধিত ইমেইল ঠিকানা"}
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
              {errors.email && (
                <p className="text-[10px] text-destructive font-mono">{errors.email.message}</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={mutation.isPending}
              className="w-full py-2.5 rounded bg-primary text-primary-foreground font-heading font-bold text-xs uppercase tracking-wider hover:opacity-90 disabled:opacity-60 transition-opacity shadow-sm cursor-pointer"
            >
              {mutation.isPending
                ? language === "en"
                  ? "Sending link..."
                  : "লিংক পাঠানো হচ্ছে..."
                : language === "en"
                ? "Send Reset Link"
                : "রিসেট লিংক পাঠান"}
            </button>

            <div className="pt-2 text-center">
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
              >
                <RiArrowLeftLine /> {language === "en" ? "Back to Login" : "লগইন পেজে ফিরুন"}
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
