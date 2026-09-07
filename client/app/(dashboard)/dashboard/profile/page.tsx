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
} from "react-icons/ri";

export default function ProfilePage() {
  const { user } = useAuth();
  const updateProfilePicture = useAuthStore((s) => s.updateProfilePicture);
  const { language } = useTranslation();
  const queryClient = useQueryClient();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Fetch complete user profile data
  const { data: profileData, isLoading: isProfileLoading, refetch } = useQuery({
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

  // Delete/Remove Mutation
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

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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

    // Validate type
    if (!file.type.startsWith("image/")) {
      toast.error(
        language === "en"
          ? "Please upload a valid image file (JPG, PNG, WEBP)."
          : "অনুগ্রহ করে একটি ছবি ফাইল আপলোড করুন (JPG, PNG, WEBP)।"
      );
      return;
    }

    // Validate size (max 5MB)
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

  return (
    <div className="p-6 lg:p-8 space-y-8 bg-[#FAFAFA] min-h-screen">
      <title>
        {language === "en"
          ? "My Profile & Settings | Student Dashboard"
          : "আমার প্রোফাইল ও সেটিংস | স্টুডেন্ট ড্যাশবোর্ড"}
      </title>

      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2 text-primary text-xs font-mono font-bold uppercase tracking-wider mb-1">
          <RiShieldUserLine className="text-sm" />
          {language === "en" ? "User Account" : "ব্যবহারকারী অ্যাকাউন্ট"}
        </div>
        <h1 className="font-heading text-lg sm:text-2xl font-bold text-heading">
          {language === "en" ? "Profile & Account Settings" : "প্রোফাইল ও অ্যাকাউন্ট সেটিংস"}
        </h1>
        <p className="text-muted-foreground text-xs mt-1 font-sans">
          {language === "en"
            ? "Manage your avatar photo and view your personal learning account details."
            : "আপনার প্রোফাইল ছবি পরিবর্তন করুন এবং ব্যক্তিগত অ্যাকাউন্ট বিবরণ দেখুন।"}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Avatar Uploader Card */}
        <div className="lg:col-span-5 technical-card p-6 rounded-xl border border-border bg-card shadow-sm space-y-6 relative blueprint-corners">
          <div className="blueprint-corners-inner" />
          
          <div className="flex items-center justify-between pb-3 border-b border-border/80">
            <h2 className="font-heading text-xs font-bold text-heading uppercase tracking-wider flex items-center gap-2">
              <RiCameraSwitchLine className="text-primary text-base" />
              {language === "en" ? "Profile Picture" : "প্রোফাইল ছবি"}
            </h2>
            {profile?.profilePictureUrl && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 font-bold">
                {language === "en" ? "Active Photo" : "ছবি যুক্ত আছে"}
              </span>
            )}
          </div>

          {/* Interactive Avatar Area */}
          <div className="flex flex-col items-center text-center space-y-4">
            <div
              className={`relative group rounded-full p-1 transition-all ${
                isDragging
                  ? "ring-4 ring-primary ring-offset-2 scale-105"
                  : "ring-2 ring-border/80 hover:ring-primary/60"
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-full overflow-hidden bg-muted/40 relative flex items-center justify-center border-2 border-background shadow-inner">
                {currentAvatar ? (
                  <img
                    src={currentAvatar}
                    alt={user?.fullName || "User avatar"}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-primary/10 text-primary">
                    <span className="text-4xl font-heading font-extrabold uppercase">
                      {user?.fullName?.charAt(0) || "U"}
                    </span>
                    <span className="text-[9px] font-mono text-muted-foreground mt-1">
                      {language === "en" ? "No Photo" : "ছবি নেই"}
                    </span>
                  </div>
                )}

                {/* Hover overlay for quick change */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isWorking}
                  className="absolute inset-0 bg-black/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer"
                  title={language === "en" ? "Choose new photo" : "নতুন ছবি নির্বাচন করুন"}
                >
                  <RiCameraSwitchLine className="text-2xl mb-1 text-primary animate-bounce" />
                  <span className="text-[10px] font-bold font-heading uppercase tracking-wider">
                    {language === "en" ? "Change Photo" : "ছবি পরিবর্তন"}
                  </span>
                </button>
              </div>

              {/* Decorative verified ring */}
              <div className="absolute bottom-1 right-2 bg-primary text-primary-foreground p-1.5 rounded-full shadow-md border-2 border-card">
                <RiSparklingLine className="text-xs" />
              </div>
            </div>

            {/* Hidden Input */}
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

            {/* Drag & Drop Hint */}
            <div className="text-xs text-muted-foreground font-sans space-y-1">
              <p className="font-medium text-foreground">
                {language === "en"
                  ? "Drag and drop your photo here, or browse"
                  : "আপনার ছবি টেনে আনুন অথবা ফাইল থেকে নির্বাচন করুন"}
              </p>
              <p className="text-[10px] text-muted-foreground font-mono">
                PNG, JPG, WEBP • Max 5.0 MB
              </p>
            </div>

            {/* Action Buttons */}
            <div className="w-full pt-2 flex flex-col gap-2">
              {selectedFile ? (
                <div className="flex gap-2 w-full">
                  <button
                    type="button"
                    onClick={handleSaveUpload}
                    disabled={isWorking}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-opacity shadow-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RiUpload2Line className="text-sm" />
                    {uploadMutation.isPending
                      ? language === "en"
                        ? "Uploading..."
                        : "আপলোড হচ্ছে..."
                      : language === "en"
                      ? "Save New Photo"
                      : "ছবি সংরক্ষণ করুন"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelPreview}
                    disabled={isWorking}
                    className="py-2.5 px-3 rounded-lg border border-border text-xs font-semibold hover:bg-muted transition-colors cursor-pointer"
                  >
                    {language === "en" ? "Cancel" : "বাতিল"}
                  </button>
                </div>
              ) : (
                <div className="flex gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isWorking}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-opacity shadow-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RiUpload2Line className="text-sm" />
                    {language === "en" ? "Upload Photo" : "ছবি আপলোড করুন"}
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
                      className="py-2.5 px-3 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                      title={language === "en" ? "Remove picture" : "ছবি মুছে ফেলুন"}
                    >
                      <RiDeleteBinLine className="text-sm" />
                      {deleteMutation.isPending
                        ? "..."
                        : language === "en"
                        ? "Remove"
                        : "মুছুন"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Account Information Card */}
        <div className="lg:col-span-7 space-y-6">
          <div className="technical-card p-6 rounded-xl border border-border bg-card shadow-sm space-y-6 relative blueprint-corners">
            <div className="blueprint-corners-inner" />

            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <h2 className="font-heading text-xs font-bold text-heading uppercase tracking-wider flex items-center gap-2">
                <RiUser3Line className="text-primary text-base" />
                {language === "en" ? "Account Details" : "অ্যাকাউন্টের বিবরণ"}
              </h2>
              <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                {user?.role || "User"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Full Name */}
              <div className="p-3.5 rounded-lg border border-border bg-muted/20 space-y-1">
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <RiUser3Line className="text-primary" />
                  {language === "en" ? "Full Name" : "পুরো নাম"}
                </span>
                <p className="font-bold text-heading text-sm">{user?.fullName || "—"}</p>
              </div>

              {/* Email Address */}
              <div className="p-3.5 rounded-lg border border-border bg-muted/20 space-y-1">
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <RiMailLine className="text-primary" />
                  {language === "en" ? "Email Address" : "ইমেইল ঠিকানা"}
                </span>
                <p className="font-bold text-heading text-sm font-mono truncate">{user?.email || "—"}</p>
              </div>

              {/* Status */}
              <div className="p-3.5 rounded-lg border border-border bg-muted/20 space-y-1">
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <RiCheckDoubleLine className="text-green-500" />
                  {language === "en" ? "Account Status" : "অ্যাকাউন্ট স্ট্যাটাস"}
                </span>
                <p className="font-bold text-green-600 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-green-500 inline-block animate-pulse" />
                  {language === "en" ? "Active" : "সক্রিয়"}
                </p>
              </div>

              {/* Joined Date */}
              <div className="p-3.5 rounded-lg border border-border bg-muted/20 space-y-1">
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
          </div>

          {/* Change Password / Security Card */}
          <div className="technical-card p-6 rounded-xl border border-border bg-card shadow-sm space-y-5 relative blueprint-corners">
            <div className="blueprint-corners-inner" />

            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="space-y-0.5">
                <h2 className="font-heading text-xs font-bold text-heading uppercase tracking-wider flex items-center gap-2">
                  <RiShieldKeyholeLine className="text-primary text-base" />
                  {language === "en" ? "Change Password" : "পাসওয়ার্ড পরিবর্তন"}
                </h2>
                <p className="text-[10px] text-muted-foreground">
                  {language === "en"
                    ? "Update your account password with at least 6 characters"
                    : "কমপক্ষে ৬ অক্ষরের একটি নতুন শক্তিশালী পাসওয়ার্ড সেট করুন"}
                </p>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground border border-border px-2 py-0.5 rounded bg-muted/30">
                AUTH_SEC
              </span>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              {/* Current Password */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <RiLockPasswordLine className="text-primary" />
                  {language === "en" ? "Current Password" : "বর্তমান পাসওয়ার্ড"}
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
                    className="w-full text-xs font-mono px-3 py-2 pr-10 rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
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
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={
                        language === "en"
                          ? "Min. 6 characters"
                          : "কমপক্ষে ৬ অক্ষর"
                      }
                      className="w-full text-xs font-mono px-3 py-2 pr-10 rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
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
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={
                        language === "en"
                          ? "Repeat new password"
                          : "নতুন পাসওয়ার্ড আবার দিন"
                      }
                      className="w-full text-xs font-mono px-3 py-2 pr-10 rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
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

              {/* Action Button */}
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={changePasswordMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-all flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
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

          {/* Enrolled Courses Summary */}
          <div className="technical-card p-6 rounded-xl border border-border bg-card shadow-sm space-y-4 relative blueprint-corners">
            <div className="blueprint-corners-inner" />

            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <h2 className="font-heading text-xs font-bold text-heading uppercase tracking-wider flex items-center gap-2">
                <RiBookOpenLine className="text-primary text-base" />
                {language === "en" ? "Enrolled Courses" : "এনরোলকৃত কোর্সসমূহ"}
              </h2>
              <Link
                href="/dashboard/courses"
                className="text-[10px] font-heading font-bold text-primary hover:underline flex items-center gap-1 uppercase tracking-wider"
              >
                {language === "en" ? "Manage" : "পরিচালনা"} <RiArrowRightLine />
              </Link>
            </div>

            {isProfileLoading ? (
              <div className="py-4 text-center text-xs text-muted-foreground animate-pulse">
                {language === "en" ? "Loading enrollments..." : "এনরোলমেন্ট লোড হচ্ছে..."}
              </div>
            ) : profile?.enrolledCourses && profile.enrolledCourses.length > 0 ? (
              <div className="space-y-2.5">
                {profile.enrolledCourses.map((c) => (
                  <div
                    key={c.courseId}
                    className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/10 hover:border-primary/40 transition-colors"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="font-bold text-xs text-heading uppercase tracking-wide truncate">
                        {c.courseTitle}
                      </p>
                      <p className="text-[10px] font-mono text-muted-foreground">
                        {language === "en" ? "Enrolled on" : "এনরোল"}:{" "}
                        {new Date(c.enrolledAt).toLocaleDateString(
                          language === "en" ? "en-US" : "bn-BD"
                        )}
                      </p>
                    </div>
                    <Link
                      href={`/learn/${c.courseId}`}
                      className="shrink-0 px-3 py-1 rounded bg-primary text-primary-foreground text-[10px] font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      {language === "en" ? "Learn" : "শিখুন"}
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-muted-foreground font-sans">
                <p>
                  {language === "en"
                    ? "You have not enrolled in any training program yet."
                    : "আপনি এখনও কোনো ট্রেনিং প্রোগ্রামে যুক্ত হননি।"}
                </p>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-1 text-primary font-bold mt-2 uppercase tracking-wider text-[10px] hover:underline"
                >
                  {language === "en" ? "Explore Courses" : "কোর্সগুলো দেখুন"} <RiArrowRightLine />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
