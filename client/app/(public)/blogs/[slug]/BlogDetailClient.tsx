"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import {
  RiCalendarLine,
  RiUserLine,
  RiArrowLeftLine,
  RiLockLine,
  RiSendPlane2Line,
  RiDeleteBinLine,
  RiReplyLine,
  RiDiscussLine,
} from "react-icons/ri";
import { blogService } from "@/services/blog.service";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import type { BlogPostResponseDto, BlogCommentResponseDto } from "@/types";

interface BlogDetailClientProps {
  slug: string;
  initialPost?: BlogPostResponseDto | null;
}

export default function BlogDetailClient({ slug, initialPost }: BlogDetailClientProps) {
  const queryClient = useQueryClient();
  const { isAuthenticated, user } = useAuth();
  
  const [commentContent, setCommentContent] = useState("");
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["blog-post", slug],
    queryFn: () => blogService.getBySlug(slug),
    initialData: initialPost ? { success: true, message: "", data: initialPost } : undefined,
    enabled: !!slug,
  });

  const post: BlogPostResponseDto | null = data?.data ?? initialPost ?? null;

  const addCommentMutation = useMutation({
    mutationFn: (request: { content: string; parentCommentId?: string }) =>
      blogService.addComment(post?.id ?? "", request),
    onSuccess: () => {
      toast.success("Comment posted successfully!");
      setCommentContent("");
      setReplyContent("");
      setReplyToId(null);
      queryClient.invalidateQueries({ queryKey: ["blog-post", slug] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => blogService.deleteComment(commentId),
    onSuccess: () => {
      toast.success("Comment deleted.");
      queryClient.invalidateQueries({ queryKey: ["blog-post", slug] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim()) return;
    addCommentMutation.mutate({ content: commentContent });
  };

  const handleReplySubmit = (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!replyContent.trim()) return;
    addCommentMutation.mutate({ content: replyContent, parentCommentId: parentId });
  };

  if (isLoading && !post) {
    return (
      <div className="pt-28 pb-16 min-h-screen bg-background flex items-center justify-center">
        <div className="text-xs text-muted-foreground font-mono animate-pulse">
          Loading article details...
        </div>
      </div>
    );
  }

  if ((error || !post) && !isLoading) {
    return (
      <div className="pt-28 pb-16 min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <p className="text-xs text-red-500 font-mono">Article not found or failed to load.</p>
        <Link
          href="/blogs"
          className="inline-flex items-center gap-2 text-xs font-mono font-bold text-primary"
        >
          <RiArrowLeftLine /> Back to Publications
        </Link>
      </div>
    );
  }

  if (!post) return null;

  // Recursive Comment Component
  const CommentNode = ({ comment }: { comment: BlogCommentResponseDto }) => {
    const isOwner = user && user.id ? comment.userId === user.id : false;
    const isAdmin = user && user.role === "Admin";
    const canDelete = isOwner || isAdmin;
    const isReplying = replyToId === comment.id;

    const userInitials = comment.userFullName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();

    return (
      <div className="space-y-4">
        <div className="flex gap-3 group/comment items-start">
          {/* Avatar */}
          <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 text-xs font-mono font-bold text-primary flex items-center justify-center flex-shrink-0">
            {comment.userProfilePictureUrl ? (
              <img
                src={comment.userProfilePictureUrl}
                alt={comment.userFullName}
                className="w-full h-full rounded-lg object-cover"
              />
            ) : (
              userInitials
            )}
          </div>

          {/* Comment Details */}
          <div className="flex-grow space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-heading font-bold text-heading">
                {comment.userFullName}
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">
                {new Date(comment.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>

            <p className="text-xs text-muted-foreground font-sans leading-relaxed">
              {comment.content}
            </p>

            {/* Actions */}
            <div className="flex items-center gap-4 pt-1">
              {isAuthenticated && (
                <button
                  onClick={() => {
                    if (isReplying) {
                      setReplyToId(null);
                    } else {
                      setReplyToId(comment.id);
                      setReplyContent("");
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[10px] font-heading font-bold uppercase tracking-wider text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                >
                  <RiReplyLine /> Reply
                </button>
              )}
              
              {canDelete && (
                <button
                  onClick={() => {
                    if (confirm("Are you sure you want to delete this comment?")) {
                      deleteCommentMutation.mutate(comment.id);
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[10px] font-heading font-bold uppercase tracking-wider text-muted-foreground hover:text-red-500 transition-colors cursor-pointer ml-auto opacity-0 group-hover/comment:opacity-100"
                >
                  <RiDeleteBinLine /> Delete
                </button>
              )}
            </div>

            {/* Inline Reply Form */}
            {isReplying && (
              <form
                onSubmit={(e) => handleReplySubmit(e, comment.id)}
                className="mt-3 space-y-2 max-w-xl"
              >
                <textarea
                  rows={2}
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder={`Reply to ${comment.userFullName.split(" ")[0]}...`}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-card text-xs focus:outline-none focus:border-primary/50 transition-all font-sans resize-none"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={addCommentMutation.isPending || !replyContent.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-[10px] font-heading font-bold uppercase tracking-wider hover:bg-primary/95 transition-all shadow-sm shadow-primary/10 cursor-pointer"
                  >
                    <RiSendPlane2Line /> Submit Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyToId(null)}
                    className="px-3 py-1.5 rounded-lg border border-border text-[10px] font-heading font-bold uppercase tracking-wider hover:bg-muted transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Render Nested Replies */}
        {comment.replies && comment.replies.length > 0 && (
          <div className="pl-6 border-l border-border/80 ml-4 space-y-4">
            {comment.replies.map((reply) => (
              <CommentNode key={reply.id} comment={reply} />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="pt-24 pb-20 min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        
        {/* Back Link */}
        <Link
          href="/blogs"
          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-muted-foreground hover:text-primary transition-colors mb-8"
        >
          <RiArrowLeftLine /> Back to Publications
        </Link>

        {/* Article Metadata */}
        <div className="space-y-4 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full text-xs font-mono text-muted-foreground">
            <span className="flex items-center gap-1.5 w-full sm:w-auto">
              <RiCalendarLine className="text-xs text-primary/70 shrink-0" />
              <span>
                {new Date(post.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            </span>
            <span className="flex items-center gap-1.5 w-full sm:w-auto">
              <RiUserLine className="text-xs text-primary/70 shrink-0" />
              <span className="truncate">Published by {post.authorName || "VDCBD Admin"}</span>
            </span>
          </div>
          
          <h1 className="text-3xl md:text-4xl font-heading font-bold leading-tight text-heading text-balance">
            {post.title}
          </h1>
          
          <p className="text-sm text-muted-foreground leading-relaxed border-l-2 border-primary pl-4 font-sans text-pretty">
            {post.summary}
          </p>
        </div>

        {/* Feature Image */}
        {post.imageUrl && (
          <div className="aspect-[21/9] rounded-2xl overflow-hidden border border-border mb-10">
            <img src={post.imageUrl} alt={post.title} className="w-full h-full object-cover" />
          </div>
        )}

        {/* Main Content (Markdown Renderer) */}
        <div className="pb-12 border-b border-border/80">
          <ReactMarkdown
            components={{
              h1: ({ node, ...props }) => (
                <h1 className="text-2xl font-heading font-bold text-heading mt-8 mb-4 border-b border-border/50 pb-2" {...props} />
              ),
              h2: ({ node, ...props }) => (
                <h2 className="text-xl font-heading font-bold text-heading mt-6 mb-3" {...props} />
              ),
              h3: ({ node, ...props }) => (
                <h3 className="text-lg font-heading font-semibold text-heading mt-5 mb-2.5" {...props} />
              ),
              p: ({ node, ...props }) => (
                <p className="text-xs font-sans text-muted-foreground leading-relaxed mb-5" {...props} />
              ),
              ul: ({ node, ...props }) => (
                <ul className="list-disc pl-5 mb-5 text-xs text-muted-foreground space-y-2" {...props} />
              ),
              ol: ({ node, ...props }) => (
                <ol className="list-decimal pl-5 mb-5 text-xs text-muted-foreground space-y-2" {...props} />
              ),
              li: ({ node, ...props }) => <li className="font-sans" {...props} />,
              code: ({ node, className, children, ...props }) => (
                <code className="bg-muted px-1.5 py-0.5 rounded font-mono text-[11px] text-primary" {...props}>
                  {children}
                </code>
              ),
              pre: ({ node, ...props }) => (
                <pre className="bg-muted/50 p-4 rounded-xl border border-border overflow-x-auto font-mono text-[10px] my-5 text-foreground leading-relaxed" {...props} />
              ),
              table: ({ node, ...props }) => (
                <table className="w-full text-left border-collapse my-6 text-[11px] border border-border rounded-xl overflow-hidden" {...props} />
              ),
              th: ({ node, ...props }) => (
                <th className="p-3 border-b border-border font-heading font-bold uppercase tracking-wider text-heading bg-muted/20" {...props} />
              ),
              td: ({ node, ...props }) => (
                <td className="p-3 border-b border-border/60 text-muted-foreground font-sans" {...props} />
              ),
              blockquote: ({ node, ...props }) => (
                <blockquote className="border-l-4 border-primary pl-4 my-5 text-muted-foreground font-sans bg-primary/5 py-2.5 rounded-r-lg" {...props} />
              ),
              strong: ({ node, ...props }) => <strong className="font-bold text-heading" {...props} />,
            }}
          >
            {post.content}
          </ReactMarkdown>
        </div>

        {/* Comments System Section */}
        <div className="pt-12 space-y-8">
          <div className="flex items-center gap-2 border-b border-border pb-4">
            <RiDiscussLine className="text-xl text-primary" />
            <h2 className="text-base font-heading font-bold text-heading">
              Discussion (<span className="font-mono tabular-nums">{post.comments?.length ?? 0}</span>)
            </h2>
          </div>

          {/* Add Top-Level Comment Form */}
          {isAuthenticated ? (
            <form onSubmit={handleCommentSubmit} className="space-y-3">
              <label className="text-[10px] font-heading font-bold uppercase tracking-widest text-muted-foreground block">
                Leave a comment
              </label>
              <textarea
                rows={4}
                value={commentContent}
                onChange={(e) => setCommentContent(e.target.value)}
                placeholder="Share your thoughts or ask a question about this article..."
                className="w-full px-4 py-3 rounded-xl border border-border bg-card text-xs focus:outline-none focus:border-primary/50 transition-all font-sans resize-y"
              />
              <button
                type="submit"
                disabled={addCommentMutation.isPending || !commentContent.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:bg-primary/95 transition-all shadow-md shadow-primary/10 cursor-pointer"
              >
                <RiSendPlane2Line /> Post Comment
              </button>
            </form>
          ) : (
            /* Unauthenticated Prompt */
            <div className="rounded-xl border border-dashed border-border bg-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 blueprint-corners">
              <div className="blueprint-corners-inner" />
              <div className="flex gap-3 items-center">
                <div className="w-10 h-10 rounded-lg bg-primary/5 border border-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                  <RiLockLine className="text-lg" />
                </div>
                <div>
                  <h4 className="text-xs font-heading font-bold text-heading">Join the conversation</h4>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    You must sign in or create an account to post comments.
                  </p>
                </div>
              </div>
              <Link
                href="/auth/login"
                className="w-full sm:w-auto text-center px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:bg-primary/95 transition-all shadow-sm"
              >
                Login to Account
              </Link>
            </div>
          )}

          {/* Comments List */}
          <div className="space-y-6 pt-4">
            {post.comments && post.comments.length > 0 ? (
              post.comments.map((comment) => (
                <CommentNode key={comment.id} comment={comment} />
              ))
            ) : (
              <p className="text-xs text-muted-foreground text-center py-6 font-sans">
                No comments yet. Be the first to share your thoughts!
              </p>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
