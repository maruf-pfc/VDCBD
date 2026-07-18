"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { RiSearchLine, RiCalendarLine, RiUserLine, RiArrowRightSLine, RiBookOpenLine } from "react-icons/ri";
import { blogService } from "@/services/blog.service";
import type { BlogPostResponseDto } from "@/types";

export default function BlogsPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["blogs"],
    queryFn: () => blogService.getAll(true),
  });

  const posts: BlogPostResponseDto[] = data?.data ?? [];

  const filteredPosts = posts.filter(
    (post) =>
      post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.summary.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="pt-24 pb-16 min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center space-y-4 max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-mono font-bold text-primary uppercase">
            <RiBookOpenLine /> VDCBD Publications
          </div>
          <h1 className="text-4xl md:text-5xl font-heading font-extrabold tracking-tight text-heading">
            Victory Engineering & <span className="text-primary">Design Blog</span>
          </h1>
          <p className="text-muted-foreground text-sm max-w-xl mx-auto">
            Deep dives into construction technologies, BNBC building compliance, sustainable modern architecture, and luxury interior design in Bangladesh.
          </p>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-12">
          <div className="relative w-full md:max-w-md">
            <RiSearchLine className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-lg" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search articles by title or keyword..."
              className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-border bg-card text-xs focus:outline-none focus:border-primary/50 transition-all font-sans"
            />
          </div>
          <div className="text-xs font-mono text-muted-foreground self-end md:self-center">
            Showing {filteredPosts.length} of {posts.length} posts
          </div>
        </div>

        {/* Loading / Empty States */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-2xl border border-border bg-card overflow-hidden h-[400px] animate-pulse"
              >
                <div className="bg-muted h-[200px] w-full" />
                <div className="p-6 space-y-4">
                  <div className="h-4 bg-muted rounded w-2/3" />
                  <div className="h-6 bg-muted rounded w-full" />
                  <div className="h-4 bg-muted rounded w-full" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="text-center py-20 rounded-2xl border border-dashed border-border bg-card/50 blueprint-corners max-w-xl mx-auto p-8">
            <div className="blueprint-corners-inner" />
            <p className="text-xs text-muted-foreground font-mono">
              No matching articles found. Try adjusting your search query.
            </p>
          </div>
        ) : (
          /* Grid list */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredPosts.map((post) => (
              <article
                key={post.id}
                className="group flex flex-col rounded-2xl border border-border bg-card overflow-hidden hover:border-primary/30 hover:shadow-lg transition-all duration-300 blueprint-corners"
              >
                <div className="blueprint-corners-inner" />
                
                {/* Thumbnail Image */}
                <div className="relative aspect-[16/10] bg-muted overflow-hidden">
                  {post.imageUrl ? (
                    <img
                      src={post.imageUrl}
                      alt={post.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-primary/5 text-primary/30">
                      <RiBookOpenLine className="text-4xl" />
                    </div>
                  )}
                </div>

                {/* Article Info */}
                <div className="p-6 flex flex-col flex-grow justify-between space-y-4">
                  <div className="space-y-2">
                    {/* Meta info */}
                    <div className="flex items-center gap-4 text-[10px] font-mono text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <RiCalendarLine className="text-xs text-primary/70" />
                        {new Date(post.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <span className="flex items-center gap-1">
                        <RiUserLine className="text-xs text-primary/70" />
                        {post.authorName || "VDCBD Admin"}
                      </span>
                    </div>

                    {/* Title */}
                    <h2 className="text-base font-heading font-extrabold leading-snug text-heading group-hover:text-primary transition-colors line-clamp-2">
                      {post.title}
                    </h2>

                    {/* Summary */}
                    <p className="text-[11px] font-sans text-muted-foreground leading-relaxed line-clamp-3">
                      {post.summary}
                    </p>
                  </div>

                  {/* Read More link */}
                  <div className="pt-4 border-t border-border/60">
                    <Link
                      href={`/blogs/${post.slug}`}
                      className="inline-flex items-center gap-1 text-[10px] font-heading font-bold uppercase tracking-wider text-primary hover:text-primary/80 transition-colors"
                    >
                      Read Full Article
                      <RiArrowRightSLine className="text-xs transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
