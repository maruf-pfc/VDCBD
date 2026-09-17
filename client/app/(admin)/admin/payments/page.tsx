"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  RiShieldCheckLine,
  RiCheckLine,
  RiUserLine,
  RiMailLine,
  RiPhoneLine,
  RiExchangeLine,
  RiCoinsLine,
  RiArrowGoBackLine,
  RiLoader2Line,
  RiRefreshLine,
} from "react-icons/ri";
import { paymentService } from "@/services/progress.service";
import { useTranslation } from "@/hooks/useTranslation";

type TabType = "all" | "pending" | "approved" | "refunded";

const TABS: { key: TabType; labelEn: string; labelBn: string }[] = [
  { key: "all", labelEn: "All Enrollments", labelBn: "সকল এনরোলমেন্ট" },
  { key: "pending", labelEn: "Pending", labelBn: "যাচাইাধীন" },
  { key: "approved", labelEn: "Approved", labelBn: "অনুমোদিত" },
  { key: "refunded", labelEn: "Refunded", labelBn: "রিফান্ডেড" },
];

/**
 * Deduplicate payments to ensure no duplicate info is shown:
 * 1. Filter out exact duplicate payment IDs.
 * 2. Deduplicate identical transaction IDs (preferring approved over pending/refunded).
 * 3. Group by student + course: if a student has an approved enrollment for that course,
 *    suppress redundant/duplicate pending retry submissions.
 */
function deduplicatePayments(rawPayments: any[]): any[] {
  if (!rawPayments || rawPayments.length === 0) return [];

  // Sort latest first
  const sorted = [...rawPayments].sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );

  // 1. Deduplicate by unique payment ID
  const uniqueByIdMap = new Map<string, any>();
  for (const item of sorted) {
    if (item.id && !uniqueByIdMap.has(item.id)) {
      uniqueByIdMap.set(item.id, item);
    }
  }
  const byIdList = Array.from(uniqueByIdMap.values());

  // 2. Deduplicate identical transaction IDs (ignore placeholder "N/A" and "FREE_")
  const uniqueByTxnMap = new Map<string, any>();
  for (const item of byIdList) {
    const txn = item.transactionId?.trim().toUpperCase();
    if (txn && txn !== "N/A" && !txn.startsWith("FREE_")) {
      if (!uniqueByTxnMap.has(txn)) {
        uniqueByTxnMap.set(txn, item);
      } else {
        const existing = uniqueByTxnMap.get(txn);
        const existingApproved =
          existing.status?.toLowerCase() === "success" || existing.status?.toLowerCase() === "approved";
        const itemApproved =
          item.status?.toLowerCase() === "success" || item.status?.toLowerCase() === "approved";
        if (itemApproved && !existingApproved) {
          uniqueByTxnMap.set(txn, item);
        }
      }
    } else {
      uniqueByTxnMap.set(item.id, item);
    }
  }
  const byTxnList = Array.from(uniqueByTxnMap.values());

  // 3. Deduplicate by student + course enrollment
  const courseGroupMap = new Map<string, any[]>();
  for (const item of byTxnList) {
    const studentKey = (item.userId || item.userEmail || "").trim().toLowerCase();
    const courseKey = (item.courseId || item.courseTitle || "").trim().toLowerCase();
    const groupKey = studentKey && courseKey ? `${studentKey}:::${courseKey}` : `item:::${item.id}`;

    if (!courseGroupMap.has(groupKey)) {
      courseGroupMap.set(groupKey, []);
    }
    courseGroupMap.get(groupKey)!.push(item);
  }

  const result: any[] = [];
  for (const [, group] of courseGroupMap) {
    if (group.length === 1) {
      result.push(group[0]);
      continue;
    }

    // Sort group: approved records take precedence; if neither or both approved, newest wins
    group.sort((a, b) => {
      const aIsApproved = a.status?.toLowerCase() === "success" || a.status?.toLowerCase() === "approved";
      const bIsApproved = b.status?.toLowerCase() === "success" || b.status?.toLowerCase() === "approved";
      if (aIsApproved && !bIsApproved) return -1;
      if (!aIsApproved && bIsApproved) return 1;

      const aIsRefunded = a.status?.toLowerCase() === "refunded";
      const bIsRefunded = b.status?.toLowerCase() === "refunded";
      if (aIsRefunded && !bIsRefunded) return -1;
      if (!aIsRefunded && bIsRefunded) return 1;

      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

    result.push(group[0]);
  }

  return result.sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
}

export default function AdminPaymentsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const { language } = useTranslation();

  // Fetch all payment records for verification
  const { data, isLoading } = useQuery({
    queryKey: ["admin-payments-history"],
    queryFn: () => paymentService.getAllPayments(),
  });

  const rawPayments: any[] = data?.data ?? [];

  // Deduplicate records to eliminate duplicate entries
  const deduplicatedPayments = useMemo(() => deduplicatePayments(rawPayments), [rawPayments]);

  // Mutation to approve enrollment payment with optimistic update
  const approveMutation = useMutation({
    mutationFn: (id: string) => paymentService.approvePayment(id),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["admin-payments-history"] });
      const previousData = queryClient.getQueryData<any>(["admin-payments-history"]);
      if (previousData?.data) {
        queryClient.setQueryData(["admin-payments-history"], {
          ...previousData,
          data: previousData.data.map((p: any) =>
            p.id === id ? { ...p, status: "Success", updatedAt: new Date().toISOString() } : p
          ),
        });
      }
      return { previousData };
    },
    onSuccess: (res) => {
      toast.success(res.message || "Payment verified & student enrolled successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-payments-history"] });
    },
    onError: (err: Error, _, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["admin-payments-history"], context.previousData);
      }
      toast.error(err.message || "Failed to approve payment verification.");
    },
  });

  // Mutation to refund payment with optimistic update
  const refundMutation = useMutation({
    mutationFn: (id: string) => paymentService.refundPayment(id),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["admin-payments-history"] });
      const previousData = queryClient.getQueryData<any>(["admin-payments-history"]);
      if (previousData?.data) {
        queryClient.setQueryData(["admin-payments-history"], {
          ...previousData,
          data: previousData.data.map((p: any) =>
            p.id === id ? { ...p, status: "Refunded", updatedAt: new Date().toISOString() } : p
          ),
        });
      }
      return { previousData };
    },
    onSuccess: (res) => {
      toast.success(res.message || "Payment marked as Refunded and enrollment removed.");
      queryClient.invalidateQueries({ queryKey: ["admin-payments-history"] });
    },
    onError: (err: Error, _, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["admin-payments-history"], context.previousData);
      }
      toast.error(err.message || "Failed to process refund.");
    },
  });

  const formatPrice = (price: number) => {
    return `${price.toLocaleString("en-US")} TK`;
  };

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "success":
      case "approved":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400 text-[11px] font-mono font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
            Verified
          </span>
        );
      case "refunded":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-[11px] font-mono font-bold">
            <RiRefreshLine className="text-xs" />
            Refunded
          </span>
        );
      case "pending":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[11px] font-mono font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Pending Approval
          </span>
        );
    }
  };

  // Filter payments by Tab
  const filteredPayments = useMemo(() => {
    return deduplicatedPayments.filter((p: any) => {
      const status = p.status?.toLowerCase();
      if (activeTab === "all") {
        return true;
      }
      if (activeTab === "pending") {
        return status === "pending";
      }
      if (activeTab === "approved") {
        return status === "success" || status === "approved";
      }
      if (activeTab === "refunded") {
        return status === "refunded";
      }
      return false;
    });
  }, [deduplicatedPayments, activeTab]);

  const getTabCount = (tab: TabType) => {
    switch (tab) {
      case "all":
        return deduplicatedPayments.length;
      case "pending":
        return deduplicatedPayments.filter((p) => p.status?.toLowerCase() === "pending").length;
      case "approved":
        return deduplicatedPayments.filter(
          (p) => p.status?.toLowerCase() === "success" || p.status?.toLowerCase() === "approved"
        ).length;
      case "refunded":
        return deduplicatedPayments.filter((p) => p.status?.toLowerCase() === "refunded").length;
    }
  };

  const getEmptyMessage = () => {
    switch (activeTab) {
      case "pending":
        return language === "en" ? "No pending payments awaiting verification." : "কোনো পেন্ডিং পেমেন্ট অপেক্ষমান নেই।";
      case "approved":
        return language === "en" ? "No approved enrollments found." : "কোনো অনুমোদিত এনরোলমেন্ট পাওয়া যায়নি।";
      case "refunded":
        return language === "en" ? "No refunded transactions recorded." : "কোনো রিফান্ডেড ট্রানজেকশন নেই।";
      case "all":
      default:
        return language === "en" ? "No enrollment records found." : "কোনো এনরোলমেন্ট তথ্য পাওয়া যায়নি।";
    }
  };

  return (
    <div className="px-5 py-6 lg:px-6 space-y-8 bg-background min-h-screen">
      {/* Title Header welcome banner */}
      <div className="relative rounded-2xl overflow-hidden border border-border bg-card p-4 sm:p-6 blueprint-corners shadow-xs">
        <div className="blueprint-corners-inner" />
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <span className="inline-flex px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-mono font-semibold uppercase tracking-wider">
              {language === "en" ? "Finance & Verification" : "ফাইন্যান্স ও ভেরিফিকেশন"}
            </span>
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-heading">
              {language === "en" ? "Payment & Enrollment Management" : "পেমেন্ট ও এনরোলমেন্ট ম্যানেজমেন্ট"}
            </h1>
            <p className="text-muted-foreground text-xs font-sans mt-0.5">
              {language === "en"
                ? "Review manual transactions, verify student course fees, and manage refunds."
                : "ম্যানুয়াল ট্রানজেকশন পর্যালোচনা, শিক্ষার্থীদের ফি যাচাইকরণ এবং রিফান্ড পরিচালনা করুন।"}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-card border border-border text-primary font-bold text-xs flex items-center gap-1.5 shadow-xs shrink-0">
            <RiShieldCheckLine className="text-base animate-pulse" /> Secure CMS Admin Gate
          </div>
        </div>
      </div>

      {/* Tabs Switcher: All Enrollments | Pending | Approved | Refunded */}
      <div className="flex gap-2 p-1 bg-muted/40 rounded-xl border border-border/80 w-fit max-w-full overflow-x-auto shrink-0">
        {TABS.map((tab) => {
          const count = getTabCount(tab.key);
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-all flex items-center gap-2 cursor-pointer shrink-0 active:scale-[0.98] ${
                isActive
                  ? "bg-card text-primary shadow-xs border border-border/50 font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>{language === "en" ? tab.labelEn : tab.labelBn}</span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full tabular-nums ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Content list */}
      <div className="rounded-2xl border border-border/80 bg-background shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 w-full bg-muted/40 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-16 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
            <RiExchangeLine className="text-5xl text-muted-foreground/30" />
            <h3 className="font-bold text-lg text-foreground">
              {language === "en" ? "No transaction records" : "কোনো ট্রানজেকশন রেকর্ড নেই"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {getEmptyMessage()}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            {/* Desktop Table View */}
            <table className="w-full text-left border-collapse text-xs hidden md:table">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-muted-foreground font-semibold text-xs">
                  <th className="p-4">{language === "en" ? "Student Details" : "শিক্ষার্থীর বিবরণ"}</th>
                  <th className="p-4">{language === "en" ? "Training Target" : "কোর্স"}</th>
                  <th className="p-4">{language === "en" ? "Method & Account" : "মেথড ও একাউন্ট"}</th>
                  <th className="p-4">{language === "en" ? "Transaction Reference" : "ট্রানজেকশন আইডি"}</th>
                  <th className="p-4">{language === "en" ? "Verification Status" : "স্ট্যাটাস"}</th>
                  {activeTab === "pending" && (
                    <th className="p-4 text-center">{language === "en" ? "Action" : "পদক্ষেপ"}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredPayments.map((payment: any) => (
                  <tr key={payment.id} className="hover:bg-muted/10 transition-colors">
                    {/* Student Name & Email */}
                    <td className="p-4 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-foreground">
                        <RiUserLine className="text-primary text-sm shrink-0" />
                        {payment.userFullName || "Student Partner"}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono">
                        <RiMailLine className="text-muted-foreground shrink-0" />
                        {payment.userEmail || "N/A"}
                      </div>
                    </td>

                    {/* Training Target */}
                    <td className="p-4 space-y-1 font-semibold text-foreground">
                      <div className="line-clamp-1">{payment.courseTitle || "Professional Training"}</div>
                      <div className="flex items-center gap-1 text-[10px] text-primary font-bold">
                        <RiCoinsLine className="text-sm text-primary shrink-0" />
                        {formatPrice(payment.amount || 0)}
                      </div>
                    </td>

                    {/* Method & Phone */}
                    <td className="p-4 space-y-1">
                      <span className="px-2.5 py-0.5 rounded bg-primary/10 border border-primary/20 text-[10px] font-mono font-bold text-primary">
                        {payment.paymentMethod}
                      </span>
                      <div className="flex items-center gap-1 text-[10px] text-muted-foreground mt-1 font-mono">
                        <RiPhoneLine className="shrink-0" />
                        {payment.phoneNumber || "N/A"}
                      </div>
                    </td>

                    {/* Transaction ID */}
                    <td className="p-4 font-mono font-bold text-foreground text-xs uppercase tracking-wider">
                      {payment.transactionId}
                    </td>

                    {/* Status Badge */}
                    <td className="p-4">
                      {getStatusBadge(payment.status)}
                    </td>

                    {/* Action Column — shown in the pending list with icon-only buttons */}
                    {activeTab === "pending" && (
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Approve Action Icon */}
                          <button
                            disabled={approveMutation.isPending || refundMutation.isPending}
                            onClick={() => approveMutation.mutate(payment.id)}
                            title={language === "en" ? "Approve enrollment" : "অনুমোদন করুন"}
                            aria-label="Approve"
                            className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-all active:scale-[0.95] disabled:opacity-60 flex items-center justify-center shadow-xs cursor-pointer"
                          >
                            {approveMutation.isPending && approveMutation.variables === payment.id ? (
                              <RiLoader2Line className="animate-spin text-sm" />
                            ) : (
                              <RiCheckLine className="text-sm" />
                            )}
                          </button>

                          {/* Refund Action Icon */}
                          <button
                            disabled={approveMutation.isPending || refundMutation.isPending}
                            onClick={() => {
                              if (confirm("Are you sure you want to mark this pending payment as refunded?")) {
                                refundMutation.mutate(payment.id);
                              }
                            }}
                            title={language === "en" ? "Refund payment" : "রিফান্ড করুন"}
                            aria-label="Refund"
                            className="p-2 rounded-lg bg-rose-600/10 hover:bg-rose-600/20 text-rose-600 dark:text-rose-400 border border-rose-600/30 transition-all active:scale-[0.95] disabled:opacity-60 flex items-center justify-center shadow-xs cursor-pointer"
                          >
                            {refundMutation.isPending && refundMutation.variables === payment.id ? (
                              <RiLoader2Line className="animate-spin text-sm" />
                            ) : (
                              <RiArrowGoBackLine className="text-sm" />
                            )}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile Cards View */}
            <div className="grid grid-cols-1 gap-4 p-4 md:hidden">
              {filteredPayments.map((payment: any) => (
                <div key={payment.id} className="technical-card p-4 rounded-xl space-y-3 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-foreground">
                        <RiUserLine className="text-primary text-sm shrink-0" />
                        {payment.userFullName || "Student Partner"}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono">
                        <RiMailLine className="text-muted-foreground shrink-0 text-xs" />
                        {payment.userEmail || "N/A"}
                      </div>
                    </div>
                    {getStatusBadge(payment.status)}
                  </div>

                  <div className="border-t border-border/60 pt-2 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{language === "en" ? "Course:" : "কোর্স:"}</span>
                      <span className="font-medium text-heading text-right">
                        {payment.courseTitle || "Professional Training"}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{language === "en" ? "Method:" : "মেথড:"}</span>
                      <span className="font-mono text-primary font-semibold">
                        {payment.paymentMethod} ({payment.phoneNumber || "N/A"})
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{language === "en" ? "Txn ID:" : "ট্রানজেকশন ID:"}</span>
                      <span className="font-mono font-semibold text-heading">{payment.transactionId}</span>
                    </div>
                    <div className="flex justify-between text-xs items-center">
                      <span className="text-muted-foreground">{language === "en" ? "Amount:" : "টাকা:"}</span>
                      <span className="font-mono font-bold text-heading tabular-nums">
                        {formatPrice(payment.amount || 0)}
                      </span>
                    </div>
                  </div>

                  {/* Action row in mobile cards for pending list */}
                  {activeTab === "pending" && (
                    <div className="border-t border-border/60 pt-3 flex items-center justify-end gap-2">
                      <button
                        disabled={approveMutation.isPending || refundMutation.isPending}
                        onClick={() => approveMutation.mutate(payment.id)}
                        title={language === "en" ? "Approve enrollment" : "অনুমোদন করুন"}
                        aria-label="Approve"
                        className="p-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-all active:scale-[0.95] disabled:opacity-60 flex items-center justify-center shadow-xs cursor-pointer"
                      >
                        {approveMutation.isPending && approveMutation.variables === payment.id ? (
                          <RiLoader2Line className="animate-spin text-base" />
                        ) : (
                          <RiCheckLine className="text-base" />
                        )}
                      </button>

                      <button
                        disabled={approveMutation.isPending || refundMutation.isPending}
                        onClick={() => {
                          if (confirm("Are you sure you want to mark this pending payment as refunded?")) {
                            refundMutation.mutate(payment.id);
                          }
                        }}
                        title={language === "en" ? "Refund payment" : "রিফান্ড করুন"}
                        aria-label="Refund"
                        className="p-2.5 rounded-lg bg-rose-600/10 hover:bg-rose-600/20 text-rose-600 dark:text-rose-400 border border-rose-600/30 transition-all active:scale-[0.95] disabled:opacity-60 flex items-center justify-center shadow-xs cursor-pointer"
                      >
                        {refundMutation.isPending && refundMutation.variables === payment.id ? (
                          <RiLoader2Line className="animate-spin text-base" />
                        ) : (
                          <RiArrowGoBackLine className="text-base" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
