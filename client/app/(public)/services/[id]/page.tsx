"use client";

import { useParams, useRouter } from "next/navigation";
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
  RiArrowRightLine,
  RiLoader4Line,
  RiBuildingLine,
  RiPencilRulerLine,
  RiHammerLine,
} from "react-icons/ri";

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
    default:             return <RiBox3Line className={cls} />;
  }
}

function getServiceBannerImage(service: any): string {
  if (service.imageUrl && service.imageUrl.trim() !== "") {
    return service.imageUrl;
  }
  
  const title = (service.title || "").toLowerCase();
  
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

export default function DedicatedServicePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["service", id],
    queryFn: () => serviceService.getById(id),
    enabled: !!id,
  });

  const service = data?.data;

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

      {isLoading && (
        <div className="flex flex-col items-center justify-center py-32 text-muted-foreground gap-3">
          <RiLoader4Line className="animate-spin text-3xl text-primary" />
          <span className="text-sm font-medium">Loading service details…</span>
        </div>
      )}

      {isError && (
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

      {!isLoading && !service && (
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

      {!isLoading && service && (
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
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent flex items-center justify-center">
                    <div className="blueprint-grid absolute inset-0 opacity-20" />
                    <ServiceIcon name={service.iconName} className="text-9xl text-primary/10 animate-pulse" />
                  </div>
                );
              })()}

              {/* Badges & Titles overlay */}
              <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10 text-white space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  {service.category && (
                    <span className="px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase bg-primary text-primary-foreground shadow-lg shadow-primary/25">
                      {service.category}
                    </span>
                  )}
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase bg-white/10 text-white backdrop-blur-sm">
                    {service.subtitle}
                  </span>
                </div>
                <h1 className="font-heading font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight drop-shadow-md text-white">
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
                  <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/80 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    About this Service
                  </h2>
                  <p className="text-sm sm:text-base text-foreground/90 leading-relaxed font-sans font-medium bg-muted/20 p-5 rounded-xl border border-border/40">
                    {service.description}
                  </p>
                </div>

                {/* Features */}
                {service.features && service.features.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/80 flex items-center gap-2">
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
                          <span className="text-xs text-foreground font-semibold truncate">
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
                    <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/80 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      Execution Pipeline
                    </h2>
                    <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[2px] before:bg-border">
                      {service.workflowSteps.map((step, i) => (
                        <div
                          key={i}
                          className="relative group animate-in fade-in slide-in-from-left-4 duration-300"
                          style={{ animationDelay: `${i * 100}ms` }}
                        >
                          {/* Stepper Dot */}
                          <div
                            className={`absolute -left-9 sm:-left-11 w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold text-xs transition-all duration-300 z-10 ${
                              i === 0
                                ? "bg-primary border-primary text-primary-foreground scale-110 shadow-md shadow-primary/20"
                                : "bg-background border-border text-muted-foreground group-hover:border-primary/40 group-hover:text-primary"
                            }`}
                          >
                            {i + 1}
                          </div>
                          
                          {/* Step Info */}
                          <div className="p-4 rounded-xl border border-border/60 bg-muted/10 hover:bg-background hover:shadow-md hover:border-primary/20 transition-all duration-300">
                            <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-heading group-hover:text-primary transition-colors">
                              {step.split(":")[0]}
                            </h4>
                            {step.includes(":") && (
                              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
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
                <h3 className="font-heading font-bold text-sm text-heading">Interested in this consultancy?</h3>
                <p className="text-xs text-muted-foreground">Request a custom proposal compliant with BNBC/LOD engineering standards.</p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                {service.learnMoreUrl && (
                  <Link
                    href={service.learnMoreUrl}
                    className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl border border-border bg-card text-foreground text-xs font-heading font-bold hover:bg-muted text-center transition-all"
                  >
                    View Documentation
                  </Link>
                )}
                <Link
                  href={`/contact?serviceId=${service.id}&subject=Consultation:%20${encodeURIComponent(service.title)}`}
                  className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-heading font-bold hover:bg-primary/95 text-center transition-all shadow-md shadow-primary/10"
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
