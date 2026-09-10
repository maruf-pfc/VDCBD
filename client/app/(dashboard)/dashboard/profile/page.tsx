"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useAuthStore } from "@/stores/auth.store";
import { useTranslation } from "@/hooks/useTranslation";
import { userService } from "@/services/user.service";
import { authService } from "@/services/auth.service";
import { toast } from "sonner";
import {
  RiUser3Line,
  RiCameraSwitchLine,
  RiDeleteBinLine,
  RiMailLine,
  RiShieldUserLine,
  RiCalendarLine,
  RiBookOpenLine,
  RiCheckDoubleLine,
  RiUpload2Line,
  RiArrowRightLine,
  RiSparklingLine,
  RiLockPasswordLine,
  RiEyeLine,
  RiEyeOffLine,
  RiShieldKeyholeLine,
  RiUserSettingsLine,
  RiCompass3Line,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
} from "react-icons/ri";

type TabType = "overview" | "security" | "courses" | "avatar";

export default function ProfilePage() {
  const { user } = useAuth();
  const updateProfilePicture = useAuthStore((s) => s.updateProfilePicture);
  const { language } = useTranslation();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<TabType>("overview");

  // Avatar states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Fetch complete user profile data
  const { data: profileData, isLoading: isProfileLoading } = useQuery({
    queryKey: ["user-profile"],
    queryFn: () => userService.getProfile(),
  });

  const profile = profileData?.data;
  const currentAvatar = previewUrl || profile?.profilePictureUrl || user?.profilePictureUrl;

  // Cleanup object URL preview on unmount or file change
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Upload Mutation
  const uploadMutation = useMutation({
    mutationFn: (file: File) => userService.uploadProfilePicture(file),
    onSuccess: (res) => {
      if (res.data) {
        updateProfilePicture(res.data);
        queryClient.invalidateQueries({ queryKey: ["user-profile"] });
        setSelectedFile(null);
        setPreviewUrl(null);
        toast.success(
          language === "en"
            ? "Profile picture updated successfully!"
            : "প্রোফাইল ছবি সফলভাবে আপডেট করা হয়েছে!"
        );
      }
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message ||
          (language === "en"
            ? "Failed to upload profile picture. Please try again."
            : "প্রোফাইল ছবি আপলোড করতে ব্যর্থ হয়েছে। আবার চেষ্টা করুন।")
      );
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: () => userService.deleteProfilePicture(),
    onSuccess: () => {
      updateProfilePicture(null);
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
      setSelectedFile(null);
      setPreviewUrl(null);
      toast.success(
        language === "en"
          ? "Profile picture removed."
          : "প্রোফাইল ছবি সফলভাবে সরানো হয়েছে।"
      );
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message ||
          (language === "en"
            ? "Failed to remove profile picture."
            : "প্রোফাইল ছবি সরাতে সমস্যা হয়েছে।")
      );
    },
  });

  // Change Password Mutation
  const changePasswordMutation = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      authService.changePassword(data),
    onSuccess: (res) => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(
        res?.message ||
          (language === "en"
            ? "Password changed successfully!"
            : "পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!")
      );
    },
    onError: (err: any) => {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.[0] ||
        (language === "en"
          ? "Failed to change password. Please verify your current password."
          : "পাসওয়ার্ড পরিবর্তন করতে ব্যর্থ হয়েছে। আপনার বর্তমান পাসওয়ার্ড যাচাই করুন।");
      toast.error(message);
    },
  });

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error(
        language === "en"
          ? "Please enter your current password."
          : "অনুগ্রহ করে আপনার বর্তমান পাসওয়ার্ড দিন।"
      );
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      toast.error(
        language === "en"
          ? "New password must be at least 6 characters long."
          : "নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।"
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(
        language === "en"
          ? "New password and confirmation do not match."
          : "নতুন পাসওয়ার্ড দুটি মেলেনি।"
      );
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  const handleFileSelect = (file: File | null) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error(
        language === "en"
          ? "Please upload a valid image file (JPG, PNG, WEBP)."
          : "অনুগ্রহ করে একটি ছবি ফাইল আপলোড করুন (JPG, PNG, WEBP)।"
      );
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error(
        language === "en"
          ? "Image size should be less than 5MB."
          : "ছবির সাইজ ৫ মেগাবাইটের কম হতে হবে।"
      );
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleSaveUpload = () => {
    if (selectedFile) {
      uploadMutation.mutate(selectedFile);
    }
  };

  const handleCancelPreview = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const isWorking = uploadMutation.isPending || deleteMutation.isPending;
  const enrolledCount = profile?.enrolledCourses?.length ?? 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 bg-background min-h-screen">
      <title>
        {language === "en"
          ? "Account Settings & Profile | Student Dashboard"
          : "অ্যাকাউন্ট সেটিংস ও প্রোফাইল | স্টুডেন্ট ড্যাশবোর্ড"}
      </title>

      {/* Top Breadcrumb & Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/60 pb-4">
        <div>
          <div className="flex items-center gap-2 text-primary text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <RiShieldUserLine className="text-sm" />
            {language === "en" ? "Student Dashboard" : "স্টুডেন্ট ড্যাশবোর্ড"} / {language === "en" ? "Profile" : "প্রোফাইল"}
          </div>
          <h1 className="font-heading text-xl sm:text-2xl font-bold text-heading">
            {language === "en" ? "Profile & Account Settings" : "প্রোফাইল ও অ্যাকাউন্ট সেটিংস"}
          </h1>
          <p className="text-muted-foreground text-xs mt-0.5 font-sans">
            {language === "en"
              ? "Manage your credentials, personal info, security, and courses."
              : "আপনার অ্যাকাউন্ট তথ্য, নিরাপত্তা সেটিংস এবং কোর্সসমূহ পরিচালনা করুন।"}
          </p>
        </div>

        {/* Quick link to courses */}
        <Link
          href="/dashboard/courses"
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-heading font-bold text-foreground hover:border-primary/50 transition-all uppercase tracking-wider shadow-sm cursor-pointer"
        >
          <RiBookOpenLine className="text-primary text-sm" />
          <span>{language === "en" ? "My Courses" : "আমার কোর্স"}</span>
          <span className="px-1.5 py-0.2 rounded-full bg-primary/10 text-primary text-[10px] font-mono font-bold">
            {enrolledCount}
          </span>
        </Link>
      </div>

      {/* Hero Profile Banner Card */}
      <div className="technical-card p-5 sm:p-6 rounded-xl border border-border bg-card shadow-sm relative blueprint-corners overflow-hidden">
        <div className="blueprint-corners-inner" />

        <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-6 relative z-10">
          {/* Avatar & User Identifiers */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5 text-center sm:text-left">
            {/* Avatar with Quick Edit Overlay */}
            <div className="relative group shrink-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-muted/40 relative flex items-center justify-center border-2 border-primary/20 shadow-md">
                {currentAvatar ? (
                  <img
                    src={currentAvatar}
                    alt={user?.fullName || "User Avatar"}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-primary/10 text-primary">
                    <span className="text-3xl font-heading font-extrabold uppercase">
                      {user?.fullName?.charAt(0) || "U"}
                    </span>
                  </div>
                )}

                {/* Hover trigger for avatar tab */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("avatar");
                    fileInputRef.current?.click();
                  }}
                  className="absolute inset-0 bg-black/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer"
                  title={language === "en" ? "Change photo" : "ছবি পরিবর্তন"}
                >
                  <RiCameraSwitchLine className="text-xl mb-0.5 text-primary" />
                  <span className="text-[9px] font-bold font-heading uppercase tracking-wider">
                    {language === "en" ? "Edit" : "সম্পাদনা"}
                  </span>
                </button>
              </div>

              {/* Status pill on avatar */}
              <div className="absolute bottom-0 right-0 bg-card border-2 border-card rounded-full shadow">
                <span className="flex h-4 w-4 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-green-500 border-2 border-card" />
                </span>
              </div>
            </div>

            {/* Main Info */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h2 className="text-lg sm:text-xl font-heading font-bold text-heading">
                  {user?.fullName || "User Account"}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                  {user?.role || "Student"}
                </span>
              </div>

              <p className="text-xs font-mono text-muted-foreground flex items-center justify-center sm:justify-start gap-1.5">
                <RiMailLine className="text-primary text-sm shrink-0" />
                <span>{user?.email || "—"}</span>
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1 font-mono">
                  <RiCalendarLine className="text-primary" />
                  {language === "en" ? "Joined" : "যোগদান"}:{" "}
                  {profile?.createdAt
                    ? new Date(profile.createdAt).toLocaleDateString(
                        language === "en" ? "en-US" : "bn-BD",
                        { year: "numeric", month: "short", day: "numeric" }
                      )
                    : "—"}
                </span>
                <span className="flex items-center gap-1 text-green-600 font-medium">
                  <RiCheckDoubleLine />
                  {language === "en" ? "Active Account" : "সক্রিয় অ্যাকাউন্ট"}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 gap-3 w-full md:w-auto shrink-0 pt-2 md:pt-0">
            <div className="p-3 rounded-lg border border-border bg-muted/20 text-center space-y-0.5 min-w-[120px]">
              <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider flex items-center justify-center gap-1">
                <RiBookOpenLine className="text-primary" />
                {language === "en" ? "Courses" : "কোর্সসমূহ"}
              </span>
              <p className="text-base font-bold font-heading text-heading">
                {isProfileLoading ? "..." : enrolledCount}
              </p>
            </div>

            <div className="p-3 rounded-lg border border-border bg-muted/20 text-center space-y-0.5 min-w-[120px]">
              <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider flex items-center justify-center gap-1">
                <RiShieldKeyholeLine className="text-primary" />
                {language === "en" ? "Security" : "নিরাপত্তা"}
              </span>
              <p className="text-xs font-bold font-heading text-green-600 uppercase tracking-wider flex items-center justify-center gap-1 mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
                {language === "en" ? "Protected" : "সুরক্ষিত"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Tabs Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-border/80 scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`px-4 py-2.5 rounded-t-lg text-xs font-heading font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border-b-2 -mb-[1px] whitespace-nowrap ${
            activeTab === "overview"
              ? "border-primary text-primary bg-card border-t border-x border-border shadow-xs"
              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
          }`}
        >
          <RiUser3Line className="text-sm" />
          {language === "en" ? "Account Details" : "অ্যাকাউন্টের বিবরণ"}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("security")}
          className={`px-4 py-2.5 rounded-t-lg text-xs font-heading font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border-b-2 -mb-[1px] whitespace-nowrap ${
            activeTab === "security"
              ? "border-primary text-primary bg-card border-t border-x border-border shadow-xs"
              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
          }`}
        >
          <RiShieldKeyholeLine className="text-sm" />
          {language === "en" ? "Change Password" : "পাসওয়ার্ড পরিবর্তন"}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("courses")}
          className={`px-4 py-2.5 rounded-t-lg text-xs font-heading font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border-b-2 -mb-[1px] whitespace-nowrap ${
            activeTab === "courses"
              ? "border-primary text-primary bg-card border-t border-x border-border shadow-xs"
              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
          }`}
        >
          <RiBookOpenLine className="text-sm" />
          {language === "en" ? "Enrolled Courses" : "কোর্স তালিকা"}
          <span className="px-1.5 py-0.2 rounded-full bg-muted text-[10px] font-mono font-bold">
            {enrolledCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("avatar")}
          className={`px-4 py-2.5 rounded-t-lg text-xs font-heading font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border-b-2 -mb-[1px] whitespace-nowrap ${
            activeTab === "avatar"
              ? "border-primary text-primary bg-card border-t border-x border-border shadow-xs"
              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
          }`}
        >
          <RiCameraSwitchLine className="text-sm" />
          {language === "en" ? "Profile Photo" : "প্রোফাইল ছবি"}
        </button>
      </div>

      {/* Tab Contents */}
      <div className="space-y-6">
        {/* ─────────────────────────────────────────────────────────────
            TAB 1: ACCOUNT OVERVIEW & DETAILS
        ───────────────────────────────────────────────────────────── */}
        {activeTab === "overview" && (
          <div className="technical-card p-6 rounded-xl border border-border bg-card shadow-sm space-y-6 relative blueprint-corners">
            <div className="blueprint-corners-inner" />

            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <h2 className="font-heading text-xs font-bold text-heading uppercase tracking-wider flex items-center gap-2">
                <RiUserSettingsLine className="text-primary text-base" />
                {language === "en" ? "Personal Profile Details" : "ব্যক্তিগত প্রোফাইল বিবরণ"}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Full Name */}
              <div className="p-4 rounded-lg border border-border bg-muted/20 space-y-1.5">
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <RiUser3Line className="text-primary" />
                  {language === "en" ? "Full Name" : "পুরো নাম"}
                </span>
                <p className="font-bold text-heading text-sm">{user?.fullName || "—"}</p>
              </div>

              {/* Email Address */}
              <div className="p-4 rounded-lg border border-border bg-muted/20 space-y-1.5">
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <RiMailLine className="text-primary" />
                  {language === "en" ? "Email Address" : "ইমেইল ঠিকানা"}
                </span>
                <p className="font-bold text-heading text-sm font-mono truncate">{user?.email || "—"}</p>
              </div>

              {/* Account Status */}
              <div className="p-4 rounded-lg border border-border bg-muted/20 space-y-1.5">
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <RiCheckDoubleLine className="text-green-500" />
                  {language === "en" ? "Account Status" : "অ্যাকাউন্ট স্ট্যাটাস"}
                </span>
                <p className="font-bold text-green-600 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-green-500 inline-block animate-pulse" />
                  {language === "en" ? "Active" : "সক্রিয়"}
                </p>
              </div>

              {/* Access Role */}
              <div className="p-4 rounded-lg border border-border bg-muted/20 space-y-1.5">
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <RiShieldUserLine className="text-primary" />
                  {language === "en" ? "Account Role" : "অ্যাকাউন্ট রোল"}
                </span>
                <p className="font-bold text-heading font-mono uppercase tracking-wide">
                  {user?.role || "Student"}
                </p>
              </div>

              {/* Created At */}
              <div className="p-4 rounded-lg border border-border bg-muted/20 space-y-1.5 sm:col-span-2">
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <RiCalendarLine className="text-primary" />
                  {language === "en" ? "Member Since" : "যোগদানের তারিখ"}
                </span>
                <p className="font-bold text-heading font-mono">
                  {profile?.createdAt
                    ? new Date(profile.createdAt).toLocaleDateString(
                        language === "en" ? "en-US" : "bn-BD",
                        { year: "numeric", month: "long", day: "numeric" }
                      )
                    : "—"}
                </p>
              </div>
            </div>

            {/* Quick Actions Bar */}
            <div className="pt-2 border-t border-border/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("security")}
                  className="px-3 py-1.5 rounded-lg border border-border hover:border-primary/50 text-xs font-heading font-bold text-foreground hover:text-primary transition-all flex items-center gap-1.5 uppercase tracking-wider cursor-pointer"
                >
                  <RiLockPasswordLine className="text-primary" />
                  {language === "en" ? "Change Password" : "পাসওয়ার্ড পরিবর্তন"}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("avatar")}
                  className="px-3 py-1.5 rounded-lg border border-border hover:border-primary/50 text-xs font-heading font-bold text-foreground hover:text-primary transition-all flex items-center gap-1.5 uppercase tracking-wider cursor-pointer"
                >
                  <RiCameraSwitchLine className="text-primary" />
                  {language === "en" ? "Update Photo" : "ছবি আপডেট"}
                </button>
              </div>

              <Link
                href="/courses"
                className="inline-flex items-center gap-1 text-primary text-xs font-bold font-heading uppercase tracking-wider hover:underline"
              >
                {language === "en" ? "Explore Courses" : "কোর্সগুলো দেখুন"} <RiArrowRightLine />
              </Link>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 2: SECURITY & CHANGE PASSWORD
        ───────────────────────────────────────────────────────────── */}
        {activeTab === "security" && (
          <div className="technical-card p-6 rounded-xl border border-border bg-card shadow-sm space-y-6 relative blueprint-corners">
            <div className="blueprint-corners-inner" />

            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="space-y-0.5">
                <h2 className="font-heading text-xs font-bold text-heading uppercase tracking-wider flex items-center gap-2">
                  <RiShieldKeyholeLine className="text-primary text-base" />
                  {language === "en" ? "Change Password" : "পাসওয়ার্ড পরিবর্তন"}
                </h2>
                <p className="text-[10px] text-muted-foreground">
                  {language === "en"
                    ? "Enter your current password and choose a new one."
                    : "আপনার বর্তমান পাসওয়ার্ড দিন এবং নতুন পাসওয়ার্ড সেট করুন।"}
                </p>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4 max-w-2xl">
              {/* Current Password */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <RiLockPasswordLine className="text-primary" />
                  {language === "en" ? "Current Password" : "বর্তমান পাসওয়ার্ড"}
                  <span className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder={
                      language === "en"
                        ? "Enter your current password"
                        : "বর্তমান পাসওয়ার্ড লিখুন"
                    }
                    className="w-full text-xs font-mono px-3.5 py-2.5 pr-10 rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                  >
                    {showCurrentPassword ? (
                      <RiEyeOffLine className="text-sm" />
                    ) : (
                      <RiEyeLine className="text-sm" />
                    )}
                  </button>
                </div>
              </div>

              {/* Grid for New & Confirm Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* New Password */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <RiLockPasswordLine className="text-primary" />
                    {language === "en" ? "New Password" : "নতুন পাসওয়ার্ড"}
                    <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={
                        language === "en"
                          ? "Enter new password (min. 6 characters)"
                          : "নতুন পাসওয়ার্ড লিখুন (কমপক্ষে ৬ অক্ষর)"
                      }
                      className="w-full text-xs font-mono px-3.5 py-2.5 pr-10 rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                    >
                      {showNewPassword ? (
                        <RiEyeOffLine className="text-sm" />
                      ) : (
                        <RiEyeLine className="text-sm" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Confirm New Password */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <RiLockPasswordLine className="text-primary" />
                    {language === "en"
                      ? "Confirm New Password"
                      : "পাসওয়ার্ড নিশ্চিত করুন"}
                    <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={
                        language === "en"
                          ? "Re-enter new password"
                          : "নতুন পাসওয়ার্ড আবার দিন"
                      }
                      className="w-full text-xs font-mono px-3.5 py-2.5 pr-10 rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                    >
                      {showConfirmPassword ? (
                        <RiEyeOffLine className="text-sm" />
                      ) : (
                        <RiEyeLine className="text-sm" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Matching & Validation Indicators */}
              {(newPassword.length > 0 || confirmPassword.length > 0) && (
                <div className="flex flex-wrap items-center gap-4 text-[10px] font-mono pt-1">
                  {newPassword.length > 0 && (
                    <span
                      className={`flex items-center gap-1 ${
                        newPassword.length >= 6 ? "text-green-600" : "text-amber-500"
                      }`}
                    >
                      {newPassword.length >= 6 ? (
                        <RiCheckboxCircleLine />
                      ) : (
                        <RiCloseCircleLine />
                      )}
                      {newPassword.length >= 6
                        ? language === "en"
                          ? "Minimum 6 chars"
                          : "কমপক্ষে ৬ অক্ষর"
                        : language === "en"
                        ? `${6 - newPassword.length} more characters needed`
                        : `আরও ${6 - newPassword.length} অক্ষর দরকার`}
                    </span>
                  )}

                  {confirmPassword.length > 0 && (
                    <span
                      className={`flex items-center gap-1 ${
                        newPassword === confirmPassword ? "text-green-600" : "text-destructive"
                      }`}
                    >
                      {newPassword === confirmPassword ? (
                        <RiCheckboxCircleLine />
                      ) : (
                        <RiCloseCircleLine />
                      )}
                      {newPassword === confirmPassword
                        ? language === "en"
                          ? "Passwords match"
                          : "পাসওয়ার্ড মিলেছে"
                        : language === "en"
                        ? "Passwords do not match"
                        : "পাসওয়ার্ড মেলেনি"}
                    </span>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/80">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentPassword("");
                    setNewPassword("");
                    setConfirmPassword("");
                  }}
                  className="px-4 py-2 rounded-lg border border-border text-xs font-semibold hover:bg-muted transition-colors cursor-pointer"
                >
                  {language === "en" ? "Reset" : "ক্লিয়ার"}
                </button>

                <button
                  type="submit"
                  disabled={changePasswordMutation.isPending}
                  className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-all flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {changePasswordMutation.isPending ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                      {language === "en" ? "Updating..." : "আপডেট হচ্ছে..."}
                    </>
                  ) : (
                    <>
                      <RiShieldKeyholeLine className="text-sm" />
                      {language === "en" ? "Update Password" : "পাসওয়ার্ড আপডেট করুন"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 3: ENROLLED COURSES
        ───────────────────────────────────────────────────────────── */}
        {activeTab === "courses" && (
          <div className="technical-card p-6 rounded-xl border border-border bg-card shadow-sm space-y-6 relative blueprint-corners">
            <div className="blueprint-corners-inner" />

            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="space-y-0.5">
                <h2 className="font-heading text-xs font-bold text-heading uppercase tracking-wider flex items-center gap-2">
                  <RiBookOpenLine className="text-primary text-base" />
                  {language === "en" ? "Enrolled Training Programs" : "এনরোলকৃত কোর্স ও প্রশিক্ষণসমূহ"}
                </h2>
                <p className="text-[10px] text-muted-foreground">
                  {language === "en"
                    ? "Your active enrollments and access to video lessons."
                    : "আপনার সক্রিয় কোর্সসমূহ এবং লেসন অ্যাক্সেস।"}
                </p>
              </div>
              <Link
                href="/courses"
                className="text-[10px] font-heading font-bold text-primary hover:underline flex items-center gap-1 uppercase tracking-wider"
              >
                {language === "en" ? "Browse Catalog" : "নতুন কোর্স"} <RiArrowRightLine />
              </Link>
            </div>

            {isProfileLoading ? (
              <div className="py-12 text-center text-xs text-muted-foreground animate-pulse font-mono">
                {language === "en" ? "Loading your enrollments..." : "এনরোলমেন্ট লোড হচ্ছে..."}
              </div>
            ) : profile?.enrolledCourses && profile.enrolledCourses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {profile.enrolledCourses.map((c) => (
                  <div
                    key={c.courseId}
                    className="p-4 rounded-xl border border-border bg-muted/10 hover:border-primary/50 transition-all flex flex-col justify-between space-y-4 group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                          {language === "en" ? "Enrolled" : "এনরোলড"}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          {new Date(c.enrolledAt).toLocaleDateString(
                            language === "en" ? "en-US" : "bn-BD"
                          )}
                        </span>
                      </div>
                      <h3 className="font-heading font-bold text-xs text-heading uppercase tracking-wide group-hover:text-primary transition-colors line-clamp-2">
                        {c.courseTitle}
                      </h3>
                    </div>

                    <Link
                      href={`/learn/${c.courseId}`}
                      className="w-full py-2 px-3 rounded-lg bg-primary text-primary-foreground text-[10px] font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <span>{language === "en" ? "Start / Continue" : "ক্লাস শুরু করুন"}</span>
                      <RiArrowRightLine />
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-xs text-muted-foreground font-sans space-y-3">
                <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                  <RiBookOpenLine className="text-xl" />
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-heading">
                    {language === "en"
                      ? "No Active Course Enrollments"
                      : "কোনো কোর্স এনরোল করা নেই"}
                  </p>
                  <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                    {language === "en"
                      ? "Discover high-demand engineering, architecture, and BIM design courses at VDCBD."
                      : "VDCBD-র প্রফেশনাল ইঞ্জিনিয়ারিং ও আর্কিটেকচার কোর্সগুলোতে যুক্ত হোন।"}
                  </p>
                </div>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-all cursor-pointer shadow-xs"
                >
                  <RiCompass3Line className="text-sm" />
                  {language === "en" ? "Explore Courses" : "কোর্সগুলো দেখুন"}
                </Link>
              </div>
            )}
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 4: PROFILE PHOTO & AVATAR
        ───────────────────────────────────────────────────────────── */}
        {activeTab === "avatar" && (
          <div className="technical-card p-6 rounded-xl border border-border bg-card shadow-sm space-y-6 relative blueprint-corners">
            <div className="blueprint-corners-inner" />

            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="space-y-0.5">
                <h2 className="font-heading text-xs font-bold text-heading uppercase tracking-wider flex items-center gap-2">
                  <RiCameraSwitchLine className="text-primary text-base" />
                  {language === "en" ? "Profile Photo" : "প্রোফাইল ছবি পরিবর্তন"}
                </h2>
                <p className="text-[10px] text-muted-foreground">
                  {language === "en"
                    ? "Upload a clean headshot photo to customize your account avatar."
                    : "আপনার পরিষ্কার ছবি আপলোড করে প্রোফাইল কাস্টমাইজ করুন।"}
                </p>
              </div>
              {profile?.profilePictureUrl && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 font-bold border border-green-500/20">
                  {language === "en" ? "Custom Photo Active" : "ছবি সক্রিয়"}
                </span>
              )}
            </div>

            {/* Upload Drop Area */}
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              className={`p-6 sm:p-8 rounded-xl border-2 border-dashed transition-all flex flex-col items-center justify-center text-center space-y-4 ${
                isDragging
                  ? "border-primary bg-primary/5 scale-[1.01]"
                  : "border-border/80 bg-muted/10 hover:border-primary/50"
              }`}
            >
              {/* Visual Avatar */}
              <div className="relative group rounded-full p-1 ring-2 ring-primary/20">
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-muted/40 relative flex items-center justify-center border-2 border-background shadow-md">
                  {currentAvatar ? (
                    <img
                      src={currentAvatar}
                      alt={user?.fullName || "User Avatar"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-primary/10 text-primary">
                      <span className="text-3xl font-heading font-extrabold uppercase">
                        {user?.fullName?.charAt(0) || "U"}
                      </span>
                    </div>
                  )}
                </div>

                <div className="absolute bottom-1 right-1 bg-primary text-primary-foreground p-1.5 rounded-full shadow border-2 border-card">
                  <RiSparklingLine className="text-xs" />
                </div>
              </div>

              {/* Hidden File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/jpg, image/webp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelect(e.target.files[0]);
                  }
                }}
              />

              <div className="space-y-1">
                <p className="text-xs font-bold text-heading font-heading uppercase tracking-wide">
                  {language === "en"
                    ? "Drag & drop your photo here, or click to browse"
                    : "আপনার ছবি টেনে আনুন অথবা ফাইল থেকে নির্বাচন করুন"}
                </p>
                <p className="text-[10px] text-muted-foreground font-mono">
                  PNG, JPG, JPEG, WEBP • Maximum file size 5.0 MB
                </p>
              </div>

              {/* Buttons in Drop Area */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isWorking}
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                >
                  <RiUpload2Line className="text-sm" />
                  {language === "en" ? "Select From Device" : "ডিভাইস থেকে নির্বাচন করুন"}
                </button>

                {(profile?.profilePictureUrl || user?.profilePictureUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          language === "en"
                            ? "Are you sure you want to remove your profile picture?"
                            : "আপনি কি নিশ্চিত যে প্রোফাইল ছবি সরাতে চান?"
                        )
                      ) {
                        deleteMutation.mutate();
                      }
                    }}
                    disabled={isWorking}
                    className="px-4 py-2 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-heading font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RiDeleteBinLine className="text-sm" />
                    {deleteMutation.isPending
                      ? language === "en"
                        ? "Removing..."
                        : "মুছছে..."
                      : language === "en"
                      ? "Remove Photo"
                      : "ছবি মুছুন"}
                  </button>
                )}
              </div>
            </div>

            {/* Selected Preview Actions */}
            {selectedFile && (
              <div className="p-4 rounded-xl border border-primary/30 bg-primary/5 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-left">
                  <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-primary">
                    <img src={previewUrl!} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-heading truncate">{selectedFile.name}</p>
                    <p className="text-[10px] font-mono text-muted-foreground">
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleCancelPreview}
                    disabled={isWorking}
                    className="flex-1 sm:flex-none px-3 py-1.5 rounded-lg border border-border text-xs font-semibold hover:bg-muted transition-colors cursor-pointer"
                  >
                    {language === "en" ? "Cancel" : "বাতিল"}
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveUpload}
                    disabled={isWorking}
                    className="flex-1 sm:flex-none px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    <RiUpload2Line className="text-sm" />
                    {uploadMutation.isPending
                      ? language === "en"
                        ? "Uploading..."
                        : "আপলোড হচ্ছে..."
                      : language === "en"
                      ? "Save Photo"
                      : "সংরক্ষণ করুন"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
