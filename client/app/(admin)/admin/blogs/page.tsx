"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import {
  RiBookOpenLine,
  RiAddLine,
  RiDeleteBinLine,
  RiCheckDoubleLine,
  RiErrorWarningLine,
  RiEditLine,
  RiCloseLine,
  RiInformationLine,
  RiEyeLine,
} from "react-icons/ri";
import { blogService } from "@/services/blog.service";
import type { BlogPostResponseDto } from "@/types";
import Link from "next/link";

const schema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  slug: z.string().min(3, "Slug must be at least 3 characters"),
  summary: z.string().min(10, "Summary must be at least 10 characters"),
  content: z.string().min(20, "Content must be at least 20 characters"),
  imageUrl: z.string().optional().or(z.literal("")),
  isPublished: z.boolean(),
});

type BlogForm = z.infer<typeof schema>;

export default function AdminBlogsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<BlogPostResponseDto | null>(null);
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<BlogForm>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      title: "",
      slug: "",
      summary: "",
      content: "",
      imageUrl: "",
      isPublished: true,
    },
  });

  const watchTitle = watch("title");
  const watchContent = watch("content");

  // Auto-generate slug from title
  useEffect(() => {
    if (watchTitle && !editing) {
      const generated = watchTitle
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();
      setValue("slug", generated);
    }
  }, [watchTitle, editing, setValue]);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-blogs"],
    queryFn: () => blogService.getAll(false),
  });

  const posts: BlogPostResponseDto[] = data?.data ?? [];

  const createMutation = useMutation({
    mutationFn: (d: BlogForm) => blogService.create(d),
    onSuccess: () => {
      toast.success("Blog post created successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-blogs"] });
      queryClient.invalidateQueries({ queryKey: ["blogs"] });
      reset();
      setShowForm(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: BlogForm }) =>
      blogService.update(id, data),
    onSuccess: () => {
      toast.success("Blog post updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-blogs"] });
      queryClient.invalidateQueries({ queryKey: ["blogs"] });
      setEditing(null);
      reset();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => blogService.delete(id),
    onSuccess: () => {
      toast.success("Blog post deleted successfully.");
      queryClient.invalidateQueries({ queryKey: ["admin-blogs"] });
      queryClient.invalidateQueries({ queryKey: ["blogs"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const openEdit = (post: BlogPostResponseDto) => {
    setEditing(post);
    setValue("title", post.title);
    setValue("slug", post.slug);
    setValue("summary", post.summary);
    setValue("content", post.content);
    setValue("imageUrl", post.imageUrl ?? "");
    setValue("isPublished", post.isPublished);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    reset();
  };

  const onSubmit = (formData: BlogForm) => {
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
            Blog Publications Management
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Create, edit, publish, and preview articles for Victory Design & Construction Blog.
          </p>
        </div>
        {!showForm && !editing && (
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:bg-primary/95 transition-all shadow-md shadow-primary/10 cursor-pointer"
          >
            <RiAddLine className="text-base" />
            Write Article
          </button>
        )}
      </div>

      {/* Write / Edit Form */}
      {(showForm || editing) && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm relative blueprint-corners max-w-5xl">
          <div className="blueprint-corners-inner" />
          
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-sm font-heading font-extrabold uppercase tracking-wider text-heading">
              {editing ? `Edit Article: ${editing.title}` : "Write New Article"}
            </h2>
            <button
              onClick={closeForm}
              className="p-1 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
            >
              <RiCloseLine className="text-lg" />
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Left Column: Form Fields */}
              <div className="space-y-4">
                {/* Title */}
                <div className="space-y-1.5">
                  <label className="text-xs font-heading font-bold uppercase tracking-wider text-heading">
                    Article Title
                  </label>
                  <input
                    type="text"
                    {...register("title")}
                    placeholder="e.g. Design Principles of Modern Skyscrapers"
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-xs focus:outline-none focus:border-primary/50 transition-all font-sans"
                  />
                  {errors.title && (
                    <p className="text-[10px] text-red-500 font-bold font-sans">
                      {errors.title.message}
                    </p>
                  )}
                </div>

                {/* Slug */}
                <div className="space-y-1.5">
                  <label className="text-xs font-heading font-bold uppercase tracking-wider text-heading">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    {...register("slug")}
                    placeholder="e.g. design-principles-modern-skyscrapers"
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-xs focus:outline-none focus:border-primary/50 transition-all font-sans"
                  />
                  {errors.slug && (
                    <p className="text-[10px] text-red-500 font-bold font-sans">
                      {errors.slug.message}
                    </p>
                  )}
                </div>

                {/* Image URL */}
                <div className="space-y-1.5">
                  <label className="text-xs font-heading font-bold uppercase tracking-wider text-heading">
                    Thumbnail Image URL
                  </label>
                  <input
                    type="text"
                    {...register("imageUrl")}
                    placeholder="e.g. https://images.unsplash.com/photo-..."
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-xs focus:outline-none focus:border-primary/50 transition-all font-sans"
                  />
                </div>

                {/* Summary */}
                <div className="space-y-1.5">
                  <label className="text-xs font-heading font-bold uppercase tracking-wider text-heading">
                    Brief Summary / Teaser
                  </label>
                  <textarea
                    rows={3}
                    {...register("summary")}
                    placeholder="Provide a brief introductory description..."
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-xs focus:outline-none focus:border-primary/50 transition-all font-sans resize-y"
                  />
                  {errors.summary && (
                    <p className="text-[10px] text-red-500 font-bold font-sans">
                      {errors.summary.message}
                    </p>
                  )}
                </div>

                {/* Publish Toggle */}
                <div className="flex items-center gap-3 pt-2">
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
                    Publish immediately (make visible to public)
                  </label>
                </div>
              </div>

              {/* Right Column: Content Body & Dual-pane editor */}
              <div className="flex flex-col border border-border rounded-2xl overflow-hidden h-[420px] bg-background">
                {/* Editor Toolbar */}
                <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2">
                  <span className="text-xs font-heading font-bold uppercase tracking-wider text-heading">
                    Article Body (Markdown Supported)
                  </span>
                  <div className="flex rounded-lg border border-border overflow-hidden bg-card">
                    <button
                      type="button"
                      onClick={() => setActiveTab("write")}
                      className={`px-3 py-1 text-[10px] font-heading font-bold uppercase tracking-wider transition-colors ${
                        activeTab === "write" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      Write
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("preview")}
                      className={`px-3 py-1 text-[10px] font-heading font-bold uppercase tracking-wider transition-colors ${
                        activeTab === "preview" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      Preview
                    </button>
                  </div>
                </div>

                {/* Dual pane content area */}
                <div className="flex-grow overflow-y-auto p-4">
                  {activeTab === "write" ? (
                    <textarea
                      {...register("content")}
                      placeholder="Paste your AI-generated article here in Markdown format..."
                      className="w-full h-full border-none outline-none focus:ring-0 text-xs font-mono bg-transparent resize-none leading-relaxed"
                    />
                  ) : (
                    <div className="prose max-w-none text-xs font-sans leading-relaxed">
                      {watchContent ? (
                        <ReactMarkdown
                          components={{
                            h1: ({ node, ...props }) => <h1 className="text-lg font-heading font-extrabold text-heading mt-4 mb-2 pb-1 border-b border-border/60" {...props} />,
                            h2: ({ node, ...props }) => <h2 className="text-base font-heading font-bold text-heading mt-3 mb-2" {...props} />,
                            p: ({ node, ...props }) => <p className="text-xs font-sans text-muted-foreground leading-relaxed mb-3" {...props} />,
                            ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-3 text-muted-foreground space-y-1" {...props} />,
                            ol: ({ node, ...props }) => <ol className="list-decimal pl-5 mb-3 text-muted-foreground space-y-1" {...props} />,
                            code: ({ node, ...props }) => <code className="bg-muted px-1 py-0.5 rounded font-mono text-[10px] text-primary" {...props} />,
                            pre: ({ node, ...props }) => <pre className="bg-muted/50 p-2.5 rounded-lg border border-border overflow-x-auto font-mono text-[9px] my-3" {...props} />,
                            strong: ({ node, ...props }) => <strong className="font-bold text-heading" {...props} />,
                          }}
                        >
                          {watchContent}
                        </ReactMarkdown>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">Nothing to preview yet.</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {errors.content && (
              <p className="text-[10px] text-red-500 font-bold font-sans">
                {errors.content.message}
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 pt-4 border-t border-border">
              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:bg-primary/95 transition-all shadow-md shadow-primary/10 cursor-pointer"
              >
                {editing ? "Save Changes" : "Publish Article"}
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

      {/* Grid list of articles */}
      {!showForm && !editing && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm blueprint-corners">
          <div className="blueprint-corners-inner" />

          {isLoading ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              Loading articles...
            </div>
          ) : posts.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
              <RiBookOpenLine className="text-2xl text-primary" />
              <span>No articles found. Click 'Write Article' to create one.</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/20">
                    <th className="p-4 text-xs font-heading font-bold uppercase tracking-wider text-heading">
                      Article Title & Summary
                    </th>
                    <th className="p-4 text-xs font-heading font-bold uppercase tracking-wider text-heading w-32">
                      Author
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
                  {posts.map((post) => (
                    <tr key={post.id} className="hover:bg-muted/10 transition-colors">
                      <td className="p-4 space-y-1">
                        <div className="text-xs font-heading font-bold text-heading">
                          {post.title}
                        </div>
                        <div className="text-[10px] text-muted-foreground font-mono">
                          Slug: /{post.slug}
                        </div>
                        <div className="text-[11px] text-muted-foreground font-sans line-clamp-2 max-w-xl">
                          {post.summary}
                        </div>
                      </td>
                      <td className="p-4 text-xs font-medium text-heading">
                        {post.authorName || "Administrator"}
                      </td>
                      <td className="p-4">
                        {post.isPublished ? (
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
                          <Link
                            href={`/blogs/${post.slug}`}
                            target="_blank"
                            className="p-1.5 rounded border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                            title="Preview Article"
                          >
                            <RiEyeLine className="text-base" />
                          </Link>
                          <button
                            onClick={() => openEdit(post)}
                            className="p-1.5 rounded border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                            title="Edit Article"
                          >
                            <RiEditLine className="text-base" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this article?")) {
                                deleteMutation.mutate(post.id);
                              }
                            }}
                            className="p-1.5 rounded border border-border hover:bg-red-500/10 text-muted-foreground hover:text-red-500 hover:border-red-500/30 transition-all cursor-pointer"
                            title="Delete Article"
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
