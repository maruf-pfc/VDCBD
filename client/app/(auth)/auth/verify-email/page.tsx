"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect, Suspense } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  RiMailCheckLine,
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiArrowRightLine,
  RiGraduationCapLine,
  RiLoader4Line,
  RiRefreshLine
} from "react-icons/ri";
import { authService } from "@/services/auth.service";
import { useTranslation } from "@/hooks/useTranslation";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { language } = useTranslation();

  const emailParam = searchParams.get("email") || "";
  const rawToken = searchParams.get("token") || "";
  // Next.js URLSearchParams unescapes '+' as ' '; restore '+' for Base64 token payload
  const tokenParam = rawToken.includes(" ") ? rawToken.replace(/ /g, "+") : rawToken;

  const [resendEmail, setResendEmail] = useState(emailParam);
  const [resendSent, setResendSent] = useState(false);

  const verifyMutation = useMutation({
    mutationFn: (data: { email: string; token: string }) =>
      authService.verifyEmail(data),
    onSuccess: () => {
      toast.success(
        language === "en"
          ? "Email verified successfully!"
          : "ইমেইল সফলভাবে ভেরিফাই করা হয়েছে!"
      );
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          (language === "en"
            ? "Verification failed or token expired."
            : "ভেরিফিকেশন ব্যর্থ হয়েছে বা টোকেনের মেয়াদ শেষ।")
      );
    },
  });

  const resendMutation = useMutation({
    mutationFn: (email: string) => authService.resendVerification(email),
    onSuccess: (res) => {
      setResendSent(true);
      toast.success(
        res.message ||
          (language === "en"
            ? "A fresh verification link has been sent to your email."
            : "নতুন ভেরিফিকেশন লিংক আপনার ইমেইলে পাঠানো হয়েছে।")
      );
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          (language === "en"
            ? "Failed to resend verification link."
            : "ভেরিফিকেশন লিংক পুনরায় পাঠাতে ব্যর্থ হয়েছে।")
      );
    },
  });

  // Automatically trigger verification if both email and token are provided in the URL
  useEffect(() => {
    if (emailParam && tokenParam && !verifyMutation.isSuccess && !verifyMutation.isError && !verifyMutation.isPending) {
      verifyMutation.mutate({ email: emailParam, token: tokenParam });
    }
  }, [emailParam, tokenParam]);

  const hasToken = Boolean(tokenParam);

  return (
    <div className="w-full max-w-md bg-card border border-border p-8 rounded shadow-sm relative blueprint-corners">
      <div className="blueprint-corners-inner" />

      <div className="space-y-6 relative z-10">
        {/* Mobile Header Logo */}
        <div className="flex items-center gap-2 lg:hidden border-b border-border/60 pb-4">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center">
            <RiGraduationCapLine className="text-primary-foreground text-lg" />
          </div>
          <span className="font-heading font-bold text-sm text-heading">
            {language === "en"
              ? "Victory Design & Construction"
              : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}
          </span>
        </div>

        {/* 1. Pending Verification Automatic Check */}
        {hasToken && verifyMutation.isPending && (
          <div className="text-center py-8 space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-primary/10 flex items-center justify-center animate-spin text-primary text-2xl">
              <RiLoader4Line />
            </div>
            <h1 className="text-xl font-bold font-heading text-heading">
              {language === "en" ? "Verifying Email Address..." : "ইমেইল ভেরিফাই করা হচ্ছে..."}
            </h1>
            <p className="text-xs text-muted-foreground">
              {language === "en"
                ? "Please wait while we confirm your single-use verification token."
                : "অনুগ্রহ করে অপেক্ষা করুন, আপনার টোকেন যাচাই করা হচ্ছে।"}
            </p>
          </div>
        )}

        {/* 2. Success State */}
        {hasToken && verifyMutation.isSuccess && (
          <div className="text-center py-4 space-y-5">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center text-3xl">
              <RiCheckboxCircleLine />
            </div>
            <div>
              <h1 className="text-xl font-bold font-heading text-heading">
                {language === "en" ? "Email Verified Successfully!" : "ইমেইল সফলভাবে ভেরিফাই সম্পন্ন!"}
              </h1>
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                {language === "en"
                  ? "Your VDCBD account is now fully verified. You can explore training courses, submit architectural projects, and claim completion certificates."
                  : "আপনার VDCBD অ্যাকাউন্ট সফলভাবে ভেরিফাই হয়েছে। এখন আপনি কোর্স অ্যাক্সেস এবং সার্টিফিকেট সুবিধা উপভোগ করতে পারবেন।"}
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="w-full inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground py-2.5 px-4 rounded text-xs font-semibold hover:bg-primary/90 transition-colors shadow-sm"
              >
                <span>{language === "en" ? "Go to Dashboard" : "ড্যাশবোর্ডে প্রবেশ করুন"}</span>
                <RiArrowRightLine className="text-sm" />
              </button>
            </div>
          </div>
        )}

        {/* 3. Error State */}
        {hasToken && verifyMutation.isError && (
          <div className="space-y-4">
            <div className="text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-red-500/10 text-red-600 flex items-center justify-center text-3xl mb-3">
                <RiErrorWarningLine />
              </div>
              <h1 className="text-xl font-bold font-heading text-heading">
                {language === "en" ? "Verification Link Invalid or Expired" : "ভেরিফিকেশন লিংক অবৈধ বা মেয়াদোত্তীর্ণ"}
              </h1>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                {language === "en"
                  ? "This verification link is invalid, has already been used, or expired (links are valid for 24 hours). Enter your email below to request a new link."
                  : "এই লিংকটি অবৈধ অথবা ইতিমধ্যে ব্যবহৃত হয়েছে। নতুন লিংক পেতে নিচে আপনার ইমেইল প্রদান করুন।"}
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (resendEmail) resendMutation.mutate(resendEmail);
              }}
              className="space-y-3 pt-2"
            >
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  {language === "en" ? "Email Address" : "ইমেইল ঠিকানা"}
                </label>
                <input
                  type="email"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="student@example.com"
                  required
                  className="w-full bg-background border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <button
                type="submit"
                disabled={resendMutation.isPending}
                className="w-full inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground py-2.5 px-4 rounded text-xs font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {resendMutation.isPending ? (
                  <RiLoader4Line className="animate-spin text-sm" />
                ) : (
                  <RiRefreshLine className="text-sm" />
                )}
                <span>{language === "en" ? "Resend Verification Email" : "পুনরায় ভেরিফিকেশন ইমেইল পাঠান"}</span>
              </button>
            </form>
          </div>
        )}

        {/* 4. Verification Pending View (No token in URL, landed after signup) */}
        {!hasToken && (
          <div className="space-y-5">
            <div className="text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-primary/10 text-primary flex items-center justify-center text-3xl mb-3">
                <RiMailCheckLine />
              </div>
              <h1 className="text-xl font-bold font-heading text-heading">
                {language === "en" ? "Verify Your Email Address" : "আপনার ইমেইল ভেরিফাই করুন"}
              </h1>
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                {language === "en"
                  ? "We have dispatched a verification email to your registered inbox. Please click the link inside the email to complete your registration."
                  : "আমরা আপনার দেওয়া ইমেইলে একটি ভেরিফিকেশন লিংক পাঠিয়েছি। রেজিস্ট্রেশন সম্পন্ন করতে লিংকে ক্লিক করুন।"}
              </p>
            </div>

            {resendSent ? (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 p-3.5 rounded text-xs leading-relaxed text-center">
                {language === "en"
                  ? "A new verification email has been sent. Please check your inbox and spam folder."
                  : "নতুন ভেরিফিকেশন লিংক পাঠানো হয়েছে। দয়া করে আপনার ইনবক্স অথবা স্প্যাম ফোল্ডার চেক করুন।"}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (resendEmail) resendMutation.mutate(resendEmail);
                }}
                className="space-y-3 pt-2"
              >
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    {language === "en" ? "Didn't receive the email? Enter your address:" : "ইমেইল পাননি? পুনরায় পাঠানোর জন্য ইমেইল দিন:"}
                  </label>
                  <input
                    type="email"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    placeholder="student@example.com"
                    required
                    className="w-full bg-background border border-border rounded px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <button
                  type="submit"
                  disabled={resendMutation.isPending}
                  className="w-full inline-flex items-center justify-center gap-2 bg-secondary/80 text-foreground py-2 px-4 rounded text-xs font-medium hover:bg-secondary transition-colors disabled:opacity-50"
                >
                  {resendMutation.isPending ? (
                    <RiLoader4Line className="animate-spin text-sm" />
                  ) : (
                    <RiRefreshLine className="text-sm" />
                  )}
                  <span>{language === "en" ? "Resend Verification Email" : "ভেরিফিকেশন লিংক পুনরায় পাঠান"}</span>
                </button>
              </form>
            )}

            <div className="pt-2 text-center">
              <Link
                href="/auth/login"
                className="text-xs text-primary hover:underline font-medium"
              >
                {language === "en" ? "Back to Login" : "লগইন পেজে ফিরে যান"}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-md bg-card border border-border p-8 rounded text-center text-xs text-muted-foreground">
          Loading verification...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}

