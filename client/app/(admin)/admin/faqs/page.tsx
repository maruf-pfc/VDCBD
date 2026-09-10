"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  RiQuestionLine,
  RiAddLine,
  RiDeleteBinLine,
  RiCheckDoubleLine,
  RiErrorWarningLine,
  RiEditLine,
  RiCloseLine,
  RiInformationLine,
} from "react-icons/ri";
import { faqService } from "@/services/faq.service";
import type { FaqResponseDto } from "@/types";

const schema = z.object({
  question: z.string().min(5, "Question must be at least 5 characters"),
  answer: z.string().min(10, "Answer must be at least 10 characters"),
  displayOrder: z.coerce.number(),
  isPublished: z.boolean(),
});

type FaqForm = z.infer<typeof schema>;

export default function AdminFaqsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<FaqResponseDto | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FaqForm>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      question: "",
      answer: "",
      isPublished: true,
      displayOrder: 0,
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ["admin-faqs"],
    queryFn: () => faqService.getAll(false),
  });

  const faqs: FaqResponseDto[] = data?.data ?? [];

  const createMutation = useMutation({
    mutationFn: (d: FaqForm) => faqService.create(d),
    onSuccess: () => {
      toast.success("FAQ created successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-faqs"] });
      queryClient.invalidateQueries({ queryKey: ["faqs"] });
      reset();
      setShowForm(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: FaqForm }) =>
      faqService.update(id, data),
    onSuccess: () => {
      toast.success("FAQ updated!");
      queryClient.invalidateQueries({ queryKey: ["admin-faqs"] });
      queryClient.invalidateQueries({ queryKey: ["faqs"] });
      setEditing(null);
      reset();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => faqService.delete(id),
    onSuccess: () => {
      toast.success("FAQ deleted.");
      queryClient.invalidateQueries({ queryKey: ["admin-faqs"] });
      queryClient.invalidateQueries({ queryKey: ["faqs"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const openEdit = (faq: FaqResponseDto) => {
    setEditing(faq);
    setValue("question", faq.question);
    setValue("answer", faq.answer);
    setValue("displayOrder", faq.displayOrder);
    setValue("isPublished", faq.isPublished);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    reset();
  };

  const onSubmit = (formData: FaqForm) => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  return (
    <div className="px-5 py-6 lg:px-6 space-y-8 bg-background min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-border">
        <div>
          <h1 className="text-xl font-heading font-extrabold tracking-tight text-heading">
            FAQ Management
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Create, edit, and publish Frequently Asked Questions for the main site.
          </p>
        </div>
        {!showForm && !editing && (
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:bg-primary/95 transition-all shadow-md shadow-primary/10 cursor-pointer"
          >
            <RiAddLine className="text-base" />
            Add FAQ
          </button>
        )}
      </div>

      {/* Form Section */}
      {(showForm || editing) && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm relative blueprint-corners max-w-3xl">
          <div className="blueprint-corners-inner" />
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-sm font-heading font-extrabold uppercase tracking-wider text-heading">
              {editing ? "Edit FAQ" : "Create New FAQ"}
            </h2>
            <button
              onClick={closeForm}
              className="p-1 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
            >
              <RiCloseLine className="text-lg" />
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Question */}
            <div className="space-y-1.5">
              <label className="text-xs font-heading font-bold uppercase tracking-wider text-heading">
                Question
              </label>
              <input
                type="text"
                {...register("question")}
                placeholder="e.g. Do you offer residential building designs?"
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-xs focus:outline-none focus:border-primary/50 transition-all font-sans"
              />
              {errors.question && (
                <p className="text-[10px] text-red-500 font-bold font-sans">
                  {errors.question.message}
                </p>
              )}
            </div>

            {/* Answer */}
            <div className="space-y-1.5">
              <label className="text-xs font-heading font-bold uppercase tracking-wider text-heading">
                Answer
              </label>
              <textarea
                rows={5}
                {...register("answer")}
                placeholder="Write the details answer here..."
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-xs focus:outline-none focus:border-primary/50 transition-all font-sans resize-y"
              />
              {errors.answer && (
                <p className="text-[10px] text-red-500 font-bold font-sans">
                  {errors.answer.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Display Order */}
              <div className="space-y-1.5">
                <label className="text-xs font-heading font-bold uppercase tracking-wider text-heading">
                  Display Order
                </label>
                <input
                  type="number"
                  {...register("displayOrder")}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-xs focus:outline-none focus:border-primary/50 transition-all font-sans"
                />
              </div>

              {/* Status */}
              <div className="flex items-center gap-3 pt-6 sm:pt-8">
                <input
                  type="checkbox"
                  id="isPublished"
                  {...register("isPublished")}
                  className="w-4 h-4 rounded border-border text-primary focus:ring-primary/20 cursor-pointer"
                />
                <label
                  htmlFor="isPublished"
                  className="text-xs font-heading font-bold uppercase tracking-wider text-heading cursor-pointer"
                >
                  Published / Active
                </label>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-4 border-t border-border">
              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:bg-primary/95 transition-all shadow-md shadow-primary/10 cursor-pointer"
              >
                {editing ? "Save Changes" : "Create FAQ"}
              </button>
              <button
                type="button"
                onClick={closeForm}
                className="px-5 py-2.5 rounded-xl border border-border bg-card text-foreground text-xs font-heading font-bold uppercase tracking-wider hover:bg-muted transition-all cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grid/Table List */}
      {!showForm && !editing && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm blueprint-corners">
          <div className="blueprint-corners-inner" />
          
          {isLoading ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              Loading FAQs...
            </div>
          ) : faqs.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
              <RiInformationLine className="text-2xl text-primary" />
              <span>No FAQs found. Click 'Add FAQ' to create one.</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/20">
                    <th className="p-4 text-xs font-heading font-bold uppercase tracking-wider text-heading w-16">
                      Order
                    </th>
                    <th className="p-4 text-xs font-heading font-bold uppercase tracking-wider text-heading">
                      Question & Answer
                    </th>
                    <th className="p-4 text-xs font-heading font-bold uppercase tracking-wider text-heading w-24">
                      Status
                    </th>
                    <th className="p-4 text-xs font-heading font-bold uppercase tracking-wider text-heading w-32">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {faqs.map((faq) => (
                    <tr key={faq.id} className="hover:bg-muted/10 transition-colors">
                      <td className="p-4 text-xs font-mono font-bold text-heading">
                        {faq.displayOrder}
                      </td>
                      <td className="p-4 space-y-1">
                        <div className="text-xs font-heading font-bold text-heading">
                          {faq.question}
                        </div>
                        <div className="text-[11px] text-muted-foreground font-sans line-clamp-2 max-w-xl">
                          {faq.answer}
                        </div>
                      </td>
                      <td className="p-4">
                        {faq.isPublished ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono font-bold text-emerald-600 uppercase">
                            <RiCheckDoubleLine /> Published
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-[10px] font-mono font-bold text-yellow-600 uppercase">
                            <RiErrorWarningLine /> Draft
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEdit(faq)}
                            className="p-1.5 rounded border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                            title="Edit FAQ"
                          >
                            <RiEditLine className="text-base" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this FAQ?")) {
                                deleteMutation.mutate(faq.id);
                              }
                            }}
                            className="p-1.5 rounded border border-border hover:bg-red-500/10 text-muted-foreground hover:text-red-500 hover:border-red-500/30 transition-all cursor-pointer"
                            title="Delete FAQ"
                          >
                            <RiDeleteBinLine className="text-base" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
