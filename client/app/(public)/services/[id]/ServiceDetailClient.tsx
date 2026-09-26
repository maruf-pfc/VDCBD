"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { serviceService } from "@/services/service.service";
import {
  RiBox3Line,
  RiBuilding2Line,
  RiSettings4Line,
  RiShareLine,
  RiCheckboxCircleLine,
  RiArrowLeftLine,
  RiBuildingLine,
  RiPencilRulerLine,
  RiHammerLine,
  RiCodeSSlashLine,
  RiLayoutMasonryLine,
  RiRobotLine,
} from "react-icons/ri";
import type { ServiceResponseDto } from "@/types";

// ── Icon resolver ─────────────────────────────────────────────────────────────
function ServiceIcon({ name, className }: { name?: string; className?: string }) {
  const cls = className ?? "text-2xl";
  switch (name) {
    case "beam":         return <RiBuilding2Line className={cls} />;
    case "settings":     return <RiSettings4Line className={cls} />;
    case "network":      return <RiShareLine className={cls} />;
    case "architecture": return <RiBuildingLine className={cls} />;
    case "interior":     return <RiPencilRulerLine className={cls} />;
    case "construction": return <RiHammerLine className={cls} />;
    case "code":         return <RiCodeSSlashLine className={cls} />;
    case "cms":          return <RiLayoutMasonryLine className={cls} />;
    case "automation":   return <RiRobotLine className={cls} />;
    default:             return <RiBox3Line className={cls} />;
  }
}

function getServiceBannerImage(service: { imageUrl?: string; title?: string }): string {
  if (service.imageUrl && service.imageUrl.trim() !== "") {
    return service.imageUrl;
  }
  
  const title = (service.title || "").toLowerCase();
  
  if (title.includes("web") || title.includes("mern") || title.includes("dotnet") || title.includes("full-stack") || title.includes("software") || title.includes("code")) {
    return "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&auto=format&fit=crop&q=80";
  }
  if (title.includes("cms") || title.includes("wordpress") || title.includes("webflow")) {
    return "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80";
  }
  if (title.includes("automation") || title.includes("n8n") || title.includes("pipeline") || title.includes("workflow")) {
    return "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&auto=format&fit=crop&q=80";
  }
  if (title.includes("revit") || title.includes("model") || title.includes("architect")) {
    return "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&auto=format&fit=crop&q=80";
  }
  if (title.includes("structur") || title.includes("concrete") || title.includes("beam") || title.includes("etabs")) {
    return "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200&auto=format&fit=crop&q=80";
  }
  if (title.includes("mep") || title.includes("hvac") || title.includes("pipe") || title.includes("plumb")) {
    return "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=1200&auto=format&fit=crop&q=80";
  }
  if (title.includes("bim") || title.includes("manag") || title.includes("coordinat") || title.includes("network")) {
    return "https://images.unsplash.com/photo-1531538606174-0f90ff5dce83?w=1200&auto=format&fit=crop&q=80";
  }
  if (title.includes("interior") || title.includes("furnit") || title.includes("room")) {
    return "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1200&auto=format&fit=crop&q=80";
  }
  
  return "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=1200&auto=format&fit=crop&q=80";
}

interface ServiceDetailClientProps {
  id: string;
  initialService?: ServiceResponseDto | null;
}

export default function ServiceDetailClient({ id, initialService }: ServiceDetailClientProps) {
  const router = useRouter();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["service", id],
    queryFn: () => serviceService.getById(id),
    initialData: initialService ? { success: true, message: "", data: initialService } : undefined,
    enabled: !!id,
  });

  const service = data?.data ?? initialService;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Navigation & breadcrumbs */}
      <div className="pt-6">
        <button
          onClick={() => router.push("/")}
          className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary transition-colors cursor-pointer"
        >
          <RiArrowLeftLine className="text-sm" /> Back to Home
        </button>
      </div>

      {isLoading && !service && (
        <div className="space-y-8 animate-pulse">
          <div className="h-80 w-full bg-muted/30 rounded-3xl border border-border/50" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 h-60 bg-muted/20 rounded-2xl" />
            <div className="lg:col-span-5 h-60 bg-muted/20 rounded-2xl" />
          </div>
        </div>
      )}

      {isError && !service && (
        <div className="max-w-xl mx-auto text-center py-24 space-y-4">
          <p className="text-destructive font-semibold">Failed to load the requested service.</p>
          <button
            onClick={() => router.push("/")}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-bold text-xs shadow-md shadow-primary/10 cursor-pointer hover:bg-primary/95 transition-all"
          >
            Return to Home
          </button>
        </div>
      )}

      {!isLoading && !service && !isError && (
        <div className="max-w-xl mx-auto text-center py-24 space-y-4">
          <p className="text-muted-foreground">The requested service could not be found.</p>
          <button
            onClick={() => router.push("/")}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-bold text-xs shadow-md shadow-primary/10 cursor-pointer hover:bg-primary/95 transition-all"
          >
            Return to Home
          </button>
        </div>
      )}

      {service && (
        <div className="space-y-10">
          {/* Banner Section */}
          <div className="relative rounded-2xl border border-border overflow-hidden bg-card shadow-lg animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="relative h-64 sm:h-96 w-full overflow-hidden bg-muted">
              {(() => {
                const bannerUrl = getServiceBannerImage(service);
                return bannerUrl ? (
                  <>
                    <div
                      className="absolute inset-0 bg-cover bg-center"
                      style={{ backgroundImage: `url(${bannerUrl})` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                  </>
                ) : (
                  <div className="absolute inset-0 bg-card/80 flex items-center justify-center">
                    <div className="blueprint-grid absolute inset-0 opacity-20" />
                    <ServiceIcon name={service.iconName} className="text-9xl text-primary/10 animate-pulse" />
                  </div>
                );
              })()}

              {/* Badges & Titles overlay */}
              <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10 text-white space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  {service.category && (
                    <span className="px-3 py-1 rounded-full text-xs font-mono font-bold tracking-wider uppercase bg-primary text-primary-foreground shadow-lg shadow-primary/25">
                      {service.category}
                    </span>
                  )}
                  <span className="px-3 py-1 rounded-full text-xs font-mono font-bold tracking-wider uppercase bg-white/10 text-white backdrop-blur-sm">
                    {service.subtitle}
                  </span>
                </div>
                <h1 className="font-heading font-bold text-3xl sm:text-4xl lg:text-5xl tracking-tight drop-shadow-md text-white text-balance">
                  {service.title}
                </h1>
              </div>
            </div>

            {/* Core Details grid */}
            <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
              {/* Description & deliverables */}
              <div className="lg:col-span-7 space-y-8">
                {/* Overview */}
                <div className="space-y-4">
                  <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    About this Service
                  </h2>
                  <p className="text-base text-foreground leading-relaxed font-sans bg-muted/20 p-5 rounded-xl border border-border/40">
                    {service.description}
                  </p>
                </div>

                {/* Features */}
                {service.features && service.features.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      Scope of Work & Deliverables
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {service.features.map((feat, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-3 p-4 rounded-xl border border-border/60 bg-muted/10 hover:border-primary/20 hover:bg-primary/5 transition-all duration-300 group"
                        >
                          <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                            <RiCheckboxCircleLine className="text-lg" />
                          </div>
                          <span className="text-sm text-foreground font-medium truncate">
                            {feat}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Workflow stepper */}
              <div className="lg:col-span-5 space-y-8">
                {service.workflowSteps && service.workflowSteps.length > 0 && (
                  <div className="space-y-5">
                    <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      Execution Pipeline
                    </h2>
                    <div className="relative space-y-6">
                      {service.workflowSteps.map((step, i) => (
                        <div
                          key={i}
                          className="relative flex items-start gap-4 group animate-in fade-in slide-in-from-left-4 duration-300"
                          style={{ animationDelay: `${i * 100}ms` }}
                        >
                          {/* Connecting Line to next step */}
                          {i < service.workflowSteps.length - 1 && (
                            <div className="absolute left-4 top-8 -bottom-6 w-[2px] -translate-x-1/2 bg-border pointer-events-none" />
                          )}

                          {/* Stepper Dot */}
                          <div
                            className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-mono font-bold text-xs shrink-0 transition-all duration-300 z-10 ${
                              i === 0
                                ? "bg-primary border-primary text-primary-foreground scale-110 shadow-md shadow-primary/20"
                                : "bg-background border-border text-muted-foreground group-hover:border-primary/40 group-hover:text-primary"
                            }`}
                          >
                            {i + 1}
                          </div>
                          
                          {/* Step Info */}
                          <div className="flex-1 p-4 rounded-xl border border-border/60 bg-muted/10 hover:bg-background hover:shadow-md hover:border-primary/20 transition-all duration-300 min-w-0">
                            <h4 className="font-heading font-bold text-sm uppercase tracking-wide text-heading group-hover:text-primary transition-colors">
                              {step.split(":")[0]}
                            </h4>
                            {step.includes(":") && (
                              <p className="text-sm text-muted-foreground mt-1 leading-relaxed font-sans">
                                {step.split(":").slice(1).join(":")}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Action Card footer */}
            <div className="bg-muted/30 border-t border-border p-6 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="space-y-1">
                <h3 className="font-heading font-bold text-base sm:text-lg text-heading">Interested in this consultancy?</h3>
                <p className="text-sm text-muted-foreground font-sans">Request a custom proposal compliant with BNBC/LOD engineering standards.</p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <Link
                  href={`/contact?serviceId=${service.id}&subject=Consultation:%20${encodeURIComponent(service.title)}`}
                  className="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-heading font-bold hover:bg-primary/95 text-center transition-all shadow-md shadow-primary/10 active:scale-[0.98]"
                >
                  Request Free Quote
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
