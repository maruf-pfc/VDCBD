"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  RiDoubleQuotesL,
  RiCheckDoubleLine,
  RiCloseCircleLine,
  RiTimeLine,
  RiEmotionHappyLine,
  RiEmotionSadLine,
  RiQuestionLine,
  RiPieChartLine,
} from "react-icons/ri";
import { courseService } from "@/services/course.service";
import type { FeedbackResponseDto } from "@/types";

export default function AdminFeedbacksPage() {
  const queryClient = useQueryClient();

  // Fetch admin reviews
  const { data, isLoading } = useQuery({
    queryKey: ["admin-feedbacks"],
    queryFn: () => courseService.getAdminFeedbacks(),
  });

  const feedbacks: FeedbackResponseDto[] = data?.data ?? [];

  // Mutation to update feedback sentiment
  const updateSentimentMutation = useMutation({
    mutationFn: ({ id, sentiment }: { id: string; sentiment: string }) =>
      courseService.updateFeedbackSentiment(id, sentiment),
    onSuccess: (res) => {
      toast.success(res.message || "Review status updated successfully.");
      queryClient.invalidateQueries({ queryKey: ["admin-feedbacks"] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to update review status.");
    },
  });

  // Calculate statistics for analytics
  const totalCount = feedbacks.length;
  const positiveCount = feedbacks.filter((f) => f.sentiment === "Positive").length;
  const negativeCount = feedbacks.filter((f) => f.sentiment === "Negative").length;
  const pendingCount = feedbacks.filter((f) => f.sentiment === "Pending").length;

  const handleUpdate = (id: string, sentiment: string) => {
    updateSentimentMutation.mutate({ id, sentiment });
  };

  return (
    <div className="px-5 py-6 lg:px-6 space-y-8 bg-background min-h-screen text-foreground">
      {/* Page Header */}
      <div className="relative rounded-2xl overflow-hidden border border-border bg-card p-4 sm:p-6 blueprint-corners shadow-xs">
        <div className="blueprint-corners-inner" />
        <div className="relative z-10">
          <span className="inline-flex px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-mono font-semibold uppercase tracking-wider">
            Feedback Analytics
          </span>
          <h1 className="font-heading text-xl sm:text-2xl font-bold text-heading mt-1">Course Feedbacks & Sentiment Analytics</h1>
          <p className="text-xs text-muted-foreground mt-0.5 font-sans">
            Moderate student course feedbacks. Positive reviews are shown publicly, negative reviews are collected for internal analytics.
          </p>
        </div>
      </div>

      {/* Analytics Summary Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Feedbacks */}
        <div className="rounded-2xl border border-border bg-card p-5 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Total reviews</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-heading">{totalCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <RiDoubleQuotesL className="text-xl" />
          </div>
        </div>

        {/* Positive (Public) */}
        <div className="rounded-2xl border border-border bg-card p-5 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Positive (public)</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">{positiveCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <RiEmotionHappyLine className="text-xl" />
          </div>
        </div>

        {/* Negative (Analytics) */}
        <div className="rounded-2xl border border-border bg-card p-5 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">Negative (internal)</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">{negativeCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
            <RiEmotionSadLine className="text-xl" />
          </div>
        </div>

        {/* Pending Moderation */}
        <div className="rounded-2xl border border-border bg-card p-5 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400">Pending moderation</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">{pendingCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <RiTimeLine className="text-xl" />
          </div>
        </div>
      </div>

      {/* Main Reviews Moderation Panel */}
      <div className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-border bg-muted/10 flex items-center gap-2">
          <RiPieChartLine className="text-primary text-lg" />
          <h3 className="font-bold text-sm text-heading">Reviews queue</h3>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-4">
            <div className="h-10 bg-muted/20 animate-pulse rounded-lg" />
            <div className="h-14 bg-muted/20 animate-pulse rounded-lg" />
            <div className="h-14 bg-muted/20 animate-pulse rounded-lg" />
            <div className="h-14 bg-muted/20 animate-pulse rounded-lg" />
          </div>
        ) : feedbacks.length === 0 ? (
          <div className="p-16 text-center text-muted-foreground">
            <RiDoubleQuotesL className="text-5xl mx-auto mb-4 opacity-20" />
            <h4 className="font-bold text-sm mb-1">No feedbacks found</h4>
            <p className="text-xs">Student course reviews will appear here once submitted.</p>
          </div>
        ) : (
          <>
          {/* Mobile card view */}
          <div className="md:hidden divide-y divide-border/60">
            {feedbacks.map((f) => (
              <div key={f.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-heading">{f.userFullName}</p>
                    <p className="text-[10px] text-muted-foreground">{f.courseTitle}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${f.sentiment === "Positive" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400" : f.sentiment === "Negative" ? "bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400" : "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400"}`}>
                    {f.sentiment}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">"{f.comment}"</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {f.sentiment !== "Positive" && (
                    <button onClick={() => handleUpdate(f.id, "Positive")} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-all active:scale-[0.98]">
                      <RiCheckDoubleLine /> Positive
                    </button>
                  )}
                  {f.sentiment !== "Negative" && (
                    <button onClick={() => handleUpdate(f.id, "Negative")} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-all active:scale-[0.98]">
                      <RiCloseCircleLine /> Negative
                    </button>
                  )}
                  {f.sentiment !== "Pending" && (
                    <button onClick={() => handleUpdate(f.id, "Pending")} className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground font-medium text-xs transition-all active:scale-[0.98]">
                      <RiQuestionLine /> Reset
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {/* Desktop table view */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-muted-foreground font-semibold text-xs">
                  <th className="py-3.5 px-6">Student</th>
                  <th className="py-3.5 px-6">Course</th>
                  <th className="py-3.5 px-6">Comment</th>
                  <th className="py-3.5 px-6">Rating</th>
                  <th className="py-3.5 px-6">Sentiment / status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {feedbacks.map((f) => (
                  <tr key={f.id} className="hover:bg-muted/5 transition-colors">
                    {/* Student Info */}
                    <td className="py-4 px-6">
                      <div>
                        <p className="font-bold text-heading text-sm">{f.userFullName}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">{f.userEmail}</p>
                      </div>
                    </td>

                    {/* Course */}
                    <td className="py-4 px-6 font-medium text-muted-foreground">
                      {f.courseTitle}
                    </td>

                    {/* Comment */}
                    <td className="py-4 px-6 max-w-sm">
                      <p className="text-muted-foreground leading-relaxed line-clamp-3 text-pretty">
                        "{f.comment}"
                      </p>
                      <p className="text-[10px] text-muted-foreground/60 mt-1 font-mono tabular-nums">
                        Submitted: {new Date(f.createdAt).toLocaleString()}
                      </p>
                    </td>

                    {/* Rating */}
                    <td className="py-4 px-6 font-mono font-bold text-sm text-heading tabular-nums">
                      {f.rating} / 5
                    </td>

                    {/* Sentiment / Status pill */}
                    <td className="py-4 px-6">
                      {f.sentiment === "Positive" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-semibold text-[10px]">
                          <RiEmotionHappyLine /> Positive (public)
                        </span>
                      )}
                      {f.sentiment === "Negative" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 font-semibold text-[10px]">
                          <RiEmotionSadLine /> Negative (internal)
                        </span>
                      )}
                      {f.sentiment === "Pending" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 font-semibold text-[10px]">
                          <RiTimeLine /> Pending
                        </span>
                      )}
                    </td>

                    {/* Action buttons */}
                    <td className="py-4 px-6 text-right">
                      <div className="flex justify-end gap-2">
                        {f.sentiment !== "Positive" && (
                          <button
                            onClick={() => handleUpdate(f.id, "Positive")}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-all active:scale-[0.98] shadow-sm"
                            title="Verify as Positive (Show on Website)"
                          >
                            <RiCheckDoubleLine /> Positive
                          </button>
                        )}
                        {f.sentiment !== "Negative" && (
                          <button
                            onClick={() => handleUpdate(f.id, "Negative")}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold transition-all active:scale-[0.98] shadow-sm"
                            title="Verify as Negative (Keep for Analytics)"
                          >
                            <RiCloseCircleLine /> Negative
                          </button>
                        )}
                        {f.sentiment !== "Pending" && (
                          <button
                            onClick={() => handleUpdate(f.id, "Pending")}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground font-medium transition-all active:scale-[0.98]"
                            title="Reset to Pending"
                          >
                            <RiQuestionLine /> Reset
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
    </div>
  );
}
