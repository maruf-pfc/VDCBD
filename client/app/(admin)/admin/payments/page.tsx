"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  RiShieldCheckLine,
  RiCheckboxCircleLine,
  RiTimeLine,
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

type TabType = "pending" | "approved" | "refunded";

export default function AdminPaymentsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>("pending");
  const { language } = useTranslation();

  // Fetch all payment records for verification
  const { data, isLoading } = useQuery({
    queryKey: ["admin-payments-history"],
    queryFn: () => paymentService.getAllPayments(),
  });

  const payments: any[] = data?.data ?? [];

  // Sort latest transactions at the top
  const sortedPayments = [...payments].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Mutation to approve enrollment payment
  const approveMutation = useMutation({
    mutationFn: (id: string) => paymentService.approvePayment(id),
    onSuccess: (res) => {
      toast.success(res.message || "Payment verified & Student enrolled successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-payments-history"] });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to approve payment verification.");
    },
  });

  // Mutation to refund payment
  const refundMutation = useMutation({
    mutationFn: (id: string) => paymentService.refundPayment(id),
    onSuccess: (res) => {
      toast.success(res.message || "Payment status marked as Refunded and enrollment removed.");
      queryClient.invalidateQueries({ queryKey: ["admin-payments-history"] });
    },
    onError: (err: Error) => {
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
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-800 bg-emerald-700 text-white dark:bg-emerald-950 dark:text-emerald-100 dark:border-emerald-700 text-xs font-bold shadow-2xs">
            <RiCheckboxCircleLine className="text-sm text-emerald-200" /> Verified
          </span>
        );
      case "refunded":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-blue-800 bg-blue-700 text-white dark:bg-blue-950 dark:text-blue-100 dark:border-blue-700 text-xs font-bold shadow-2xs">
            <RiRefreshLine className="text-sm text-blue-200" /> Refunded
          </span>
        );
      case "pending":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-800 bg-amber-700 text-white dark:bg-amber-950 dark:text-amber-100 dark:border-amber-700 text-xs font-bold shadow-2xs">
            <RiTimeLine className="text-sm text-amber-200" /> Pending Approval
          </span>
        );
    }
  };

  // Filter payments by Tab
  const filteredPayments = sortedPayments.filter((p: any) => {
    const status = p.status?.toLowerCase();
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

  return (
    <div className="px-5 py-6 lg:px-6 space-y-8 bg-[#FAFAFA] min-h-screen">
      {/* Title Header welcome banner */}
      <div className="relative rounded-2xl overflow-hidden border border-primary/25 bg-gradient-to-br from-primary/5 via-secondary/5 to-transparent p-4 sm:p-6 blueprint-corners">
        <div className="blueprint-corners-inner" />
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <span className="inline-flex px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary text-[10px] font-mono font-bold uppercase tracking-wider">
              {language === "en" ? "Finance & Verification" : "ফাইন্যান্স ও ভেরিফিকেশন"}
            </span>
            <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-heading">
              {language === "en" ? "Payment & Enrollment Management" : "পেমেন্ট ও এনরোলমেন্ট ম্যানেজমেন্ট"}
            </h1>
            <p className="text-muted-foreground text-xs font-sans mt-0.5">
              {language === "en"
                ? "Review manual transactions, verify student course fees, and manage refunds."
                : "ম্যানুয়াল ট্রানজেকশন পর্যালোচনা, শিক্ষার্থীদের ফি যাচাইকরণ এবং রিফান্ড পরিচালনা করুন।"}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-card border border-border text-primary font-bold text-xs flex items-center gap-1.5 shadow-sm shrink-0">
            <RiShieldCheckLine className="text-base animate-pulse" /> Secure CMS Admin Gate
          </div>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex gap-2 p-1 bg-muted/40 rounded-xl border border-border/80 w-fit max-w-full overflow-x-auto shrink-0">
        {(["pending", "approved", "refunded"] as TabType[]).map((tab) => {
          const count = sortedPayments.filter((p) => {
            const status = p.status?.toLowerCase();
            if (tab === "pending") return status === "pending";
            if (tab === "approved") return status === "success" || status === "approved";
            if (tab === "refunded") return status === "refunded";
            return false;
          }).length;

          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-xs font-heading font-extrabold uppercase tracking-wider rounded-lg transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                isActive
                  ? "bg-card text-primary shadow-sm border border-border/50"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>{tab === "pending" ? (language === "en" ? "Pending Approval" : "যাচাইাধীন") : tab}</span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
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
      <div className="rounded-2xl border border-border/80 bg-background shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 w-full bg-muted/40 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-16 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
            <RiExchangeLine className="text-5xl text-muted-foreground/30" />
            <h3 className="font-bold text-lg text-foreground">No transaction records</h3>
            <p className="text-xs text-muted-foreground">
              No payments match this status filter at this time.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            {/* Desktop Table View */}
            <table className="w-full text-left border-collapse text-xs hidden md:table">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-muted-foreground uppercase font-bold tracking-wider">
                  <th className="p-4">Student Details</th>
                  <th className="p-4">Training Target</th>
                  <th className="p-4">Method & Account</th>
                  <th className="p-4">Transaction Reference</th>
                  <th className="p-4">Verification Status</th>
                  <th className="p-4 text-center">Action</th>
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
                      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                        <RiMailLine className="text-muted-foreground shrink-0" />
                        {payment.userEmail || "N/A"}
                      </div>
                    </td>

                    {/* Training TARGET */}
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
                      <div className="flex items-center gap-1 text-[10px] text-muted-foreground mt-1">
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

                    {/* Action Buttons */}
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {payment.status?.toLowerCase() === "pending" && (
                          <button
                            disabled={approveMutation.isPending}
                            onClick={() => approveMutation.mutate(payment.id)}
                            className="px-4 py-2 rounded bg-primary text-primary-foreground font-heading font-bold text-xs hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center gap-1 shadow-sm"
                          >
                            {approveMutation.isPending && (
                              <RiLoader2Line className="animate-spin text-sm" />
                            )}
                            Approve
                          </button>
                        )}

                        {(payment.status?.toLowerCase() === "success" ||
                          payment.status?.toLowerCase() === "approved") && (
                          <button
                            disabled={refundMutation.isPending}
                            onClick={() => {
                              if (confirm("Are you sure you want to mark this transaction as refunded? This will revoke the student's course access.")) {
                                refundMutation.mutate(payment.id);
                              }
                            }}
                            className="px-4 py-2 rounded bg-red-500 hover:opacity-90 text-white font-heading font-bold text-xs transition-opacity disabled:opacity-60 flex items-center gap-1 shadow-sm"
                          >
                            {refundMutation.isPending && (
                              <RiLoader2Line className="animate-spin text-sm" />
                            )}
                            <RiArrowGoBackLine className="text-sm" />
                            Refund
                          </button>
                        )}

                        {payment.status?.toLowerCase() === "refunded" && (
                          <span className="text-xs text-muted-foreground font-medium italic">Refunded</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile Cards View */}
            <div className="grid grid-cols-1 gap-4 p-4 md:hidden">
              {filteredPayments.map((payment: any) => (
                <div key={payment.id} className="technical-card p-4 rounded-md space-y-3 flex flex-col justify-between">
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
                      <span className="text-muted-foreground">Course:</span>
                      <span className="font-medium text-heading text-right">{payment.courseTitle || "Professional Training"}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Method:</span>
                      <span className="font-mono text-primary font-bold">{payment.paymentMethod} ({payment.phoneNumber || "N/A"})</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Txn ID:</span>
                      <span className="font-mono font-bold text-heading uppercase">{payment.transactionId}</span>
                    </div>
                    <div className="flex justify-between text-xs items-center">
                      <span className="text-muted-foreground">Amount:</span>
                      <span className="font-mono font-bold text-heading">{formatPrice(payment.amount || 0)}</span>
                    </div>
                  </div>

                  <div className="border-t border-border/60 pt-3 flex justify-end gap-2">
                    {payment.status?.toLowerCase() === "pending" && (
                      <button
                        disabled={approveMutation.isPending}
                        onClick={() => approveMutation.mutate(payment.id)}
                        className="w-full px-4 py-2.5 rounded bg-primary text-primary-foreground font-heading font-bold text-xs hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center justify-center gap-1"
                      >
                        {approveMutation.isPending && (
                          <RiLoader2Line className="animate-spin text-sm" />
                        )}
                        Approve Payment
                      </button>
                    )}

                    {(payment.status?.toLowerCase() === "success" ||
                      payment.status?.toLowerCase() === "approved") && (
                      <button
                        disabled={refundMutation.isPending}
                        onClick={() => {
                          if (confirm("Are you sure you want to mark this transaction as refunded? This will revoke the student's course access.")) {
                            refundMutation.mutate(payment.id);
                          }
                        }}
                        className="w-full px-4 py-2.5 rounded bg-red-500 hover:opacity-90 text-white font-heading font-bold text-xs transition-opacity disabled:opacity-60 flex items-center justify-center gap-1"
                      >
                        {refundMutation.isPending && (
                          <RiLoader2Line className="animate-spin text-sm" />
                        )}
                        <RiArrowGoBackLine className="text-sm" />
                        Refund Transaction
                      </button>
                    )}

                    {payment.status?.toLowerCase() === "refunded" && (
                      <span className="text-xs text-muted-foreground font-medium italic w-full text-center py-1">Refunded</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
