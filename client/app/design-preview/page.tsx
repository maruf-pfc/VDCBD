"use client";

import React from "react";
import Link from "next/link";
import { 
  RiCompass3Line, 
  RiBookOpenLine, 
  RiUser3Line, 
  RiCheckDoubleLine, 
  RiArrowRightLine,
  RiArrowLeftLine,
  RiBuildingLine,
  RiCalendarEventLine
} from "react-icons/ri";

export default function DesignPreviewPage() {
  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/20 p-8 sm:p-12 space-y-16">
      
      {/* HEADER META INFO */}
      <header className="max-w-7xl mx-auto border-b border-border pb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">[ VDCBD DESIGN SYSTEM PREVIEW ]</div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-heading mt-1">
            Phase 1: Architecture-led Styling Overhaul
          </h1>
        </div>
        <div className="flex gap-3">
          <Link 
            href="/"
            className="px-4 py-2 text-xs font-mono border border-border rounded hover:bg-muted transition-all uppercase"
          >
            &larr; Back to Platform
          </Link>
        </div>
      </header>

      {/* SECTION 1: HOMEPAGE HERO (Asymmetric Technical Layout) */}
      <section className="max-w-7xl mx-auto border border-border rounded-lg overflow-hidden bg-card/20 relative">
        <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:16px_16px] opacity-30 pointer-events-none" />
        <div className="relative z-10 px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/20 text-primary text-xs font-mono uppercase tracking-wider rounded">
              <span>[ Section // 01 ]</span>
              <span className="w-1 h-1 rounded-full bg-secondary animate-pulse" />
              <span>Civil engineering excellence</span>
            </div>
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-heading leading-[1.05]">
              ENGINEERING RIGOR. <br />
              <span className="text-primary">ARCHITECTURAL PRECISION.</span>
            </h2>
            <p className="font-sans text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
              Professional-grade training modules tailored for structural design and project supervision in Bangladesh. Grounded in standard engineering blueprints, calculations, and industry compliance.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button className="px-5 py-2.5 font-heading font-bold text-xs bg-primary text-primary-foreground hover:opacity-90 transition-all uppercase tracking-wider rounded-sm shadow-sm">
                Explore Curriculum
              </button>
              <button className="px-5 py-2.5 font-heading font-bold text-xs bg-transparent border border-border hover:bg-muted text-foreground transition-all uppercase tracking-wider rounded-sm">
                Consultancy Services
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative aspect-square max-w-sm mx-auto w-full border border-dashed border-border bg-card/60 rounded p-6 flex flex-col justify-between">
            <div className="flex justify-between items-center text-[10px] font-mono text-muted-foreground border-b border-border/60 pb-3">
              <span>DESIGN-MODEL: DM-2026</span>
              <span>SCALE: 1:25</span>
            </div>
            
            {/* Technical grid placeholder */}
            <div className="flex-1 my-4 border border-border/80 rounded bg-muted/20 relative flex flex-col items-center justify-center p-4">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:14px_14px] opacity-25" />
              <RiCompass3Line className="text-4xl text-primary/60 mb-2 relative z-10" />
              <span className="text-[9px] font-mono text-muted-foreground relative z-10 uppercase tracking-widest">[ Structural Blueprint View ]</span>
            </div>

            <div className="space-y-2 border-t border-border/60 pt-3">
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className="text-muted-foreground">STRUCTURAL COMPLIANCE</span>
                <span className="text-primary font-bold">100% BNBC SECURE</span>
              </div>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full w-full bg-primary" />
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* SECTION 2: COURSE CARD (Rigid structural card) */}
      <section className="max-w-7xl mx-auto space-y-4">
        <h3 className="font-heading text-lg font-bold uppercase tracking-wider text-muted-foreground">[ 02 // Course Cards Layout ]</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className="technical-card flex flex-col justify-between p-5 space-y-4 group">
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <span className="px-2 py-0.5 bg-primary/10 border border-primary/20 text-primary text-[9px] font-mono uppercase rounded">
                  Structural
                </span>
                <span className="text-[10px] font-mono text-muted-foreground">32 Modules</span>
              </div>
              <h4 className="font-heading text-base font-bold text-heading group-hover:text-primary transition-colors">
                ETABS & SAFE: Reinforced Concrete Design
              </h4>
              <p className="font-sans text-xs text-muted-foreground line-clamp-2">
                Master analysis and concrete slab reinforcement calculation under local BNBC earthquake load definitions.
              </p>
            </div>
            
            <div className="border-t border-border/60 pt-3 flex justify-between items-center text-xs">
              <div className="font-mono font-bold text-heading">
                ৳ 4,500
              </div>
              <div className="flex items-center gap-1 text-primary font-heading font-bold text-[10px] uppercase tracking-wider">
                View Details <RiArrowRightLine />
              </div>
            </div>
          </div>

          <div className="technical-card flex flex-col justify-between p-5 space-y-4 group">
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <span className="px-2 py-0.5 bg-secondary/15 text-primary text-[9px] font-mono uppercase rounded">
                  CAD Drafts
                </span>
                <span className="text-[10px] font-mono text-muted-foreground">24 Modules</span>
              </div>
              <h4 className="font-heading text-base font-bold text-heading group-hover:text-primary transition-colors">
                AutoCAD 2D & 3D Engineering Layouts
              </h4>
              <p className="font-sans text-xs text-muted-foreground line-clamp-2">
                Create scale layouts, elevation plans, and professional design documentation templates from scratch.
              </p>
            </div>
            
            <div className="border-t border-border/60 pt-3 flex justify-between items-center text-xs">
              <div className="font-mono font-bold text-heading">
                ৳ 3,000
              </div>
              <div className="flex items-center gap-1 text-primary font-heading font-bold text-[10px] uppercase tracking-wider">
                View Details <RiArrowRightLine />
              </div>
            </div>
          </div>

          <div className="technical-card flex flex-col justify-between p-5 space-y-4 group">
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <span className="px-2 py-0.5 bg-primary/10 border border-primary/20 text-primary text-[9px] font-mono uppercase rounded">
                  Management
                </span>
                <span className="text-[10px] font-mono text-muted-foreground">16 Modules</span>
              </div>
              <h4 className="font-heading text-base font-bold text-heading group-hover:text-primary transition-colors">
                Site Supervision & Project Economics
              </h4>
              <p className="font-sans text-xs text-muted-foreground line-clamp-2">
                Resource scheduling, material estimation checklists, and site health monitoring for modern building development.
              </p>
            </div>
            
            <div className="border-t border-border/60 pt-3 flex justify-between items-center text-xs">
              <div className="font-mono font-bold text-heading">
                ৳ 2,500
              </div>
              <div className="flex items-center gap-1 text-primary font-heading font-bold text-[10px] uppercase tracking-wider">
                View Details <RiArrowRightLine />
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* SECTION 3: ADMIN TABLE ROW (Structured, responsive layout) */}
      <section className="max-w-7xl mx-auto space-y-4">
        <h3 className="font-heading text-lg font-bold uppercase tracking-wider text-muted-foreground">[ 03 // Responsive Admin Table Row ]</h3>
        
        {/* Header reference for table */}
        <div className="border border-border rounded-lg overflow-hidden bg-card">
          <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 bg-muted/40 border-b border-border text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
            <div className="col-span-4">Student Info</div>
            <div className="col-span-3">Selected Course</div>
            <div className="col-span-2">Payment ID</div>
            <div className="col-span-2">Verification Status</div>
            <div className="col-span-1 text-right">Actions</div>
          </div>

          <div className="divide-y divide-border/60">
            
            {/* Table Row 1 */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 px-6 py-4 items-center hover:bg-muted/10 transition-colors">
              <div className="col-span-1 md:col-span-4 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                  RH
                </div>
                <div>
                  <span className="font-sans text-xs font-bold block text-heading">Rashedul Hasan</span>
                  <span className="text-[10px] text-muted-foreground font-mono">rashedul@example.com</span>
                </div>
              </div>
              
              <div className="col-span-1 md:col-span-3">
                <span className="text-[10px] md:hidden font-mono text-muted-foreground block uppercase">Course</span>
                <span className="text-xs font-medium text-heading">ETABS & SAFE Structural Concrete</span>
              </div>
              
              <div className="col-span-1 md:col-span-2">
                <span className="text-[10px] md:hidden font-mono text-muted-foreground block uppercase">Payment ID</span>
                <span className="text-xs font-mono text-muted-foreground">TXN-98402830</span>
              </div>
              
              <div className="col-span-1 md:col-span-2">
                <span className="text-[10px] md:hidden font-mono text-muted-foreground block uppercase">Status</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 dark:text-green-400 text-[10px] font-medium border border-green-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                  Verified & Enrolled
                </span>
              </div>
              
              <div className="col-span-1 md:col-span-1 text-left md:text-right">
                <button className="px-2.5 py-1 text-[10px] font-mono font-bold border border-border rounded hover:bg-muted text-heading">
                  Manage
                </button>
              </div>
            </div>

            {/* Table Row 2 */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 px-6 py-4 items-center hover:bg-muted/10 transition-colors">
              <div className="col-span-1 md:col-span-4 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                  TA
                </div>
                <div>
                  <span className="font-sans text-xs font-bold block text-heading">Tasmiah Akter</span>
                  <span className="text-[10px] text-muted-foreground font-mono">tasmiah@example.com</span>
                </div>
              </div>
              
              <div className="col-span-1 md:col-span-3">
                <span className="text-[10px] md:hidden font-mono text-muted-foreground block uppercase">Course</span>
                <span className="text-xs font-medium text-heading">AutoCAD 2D Engineering Layouts</span>
              </div>
              
              <div className="col-span-1 md:col-span-2">
                <span className="text-[10px] md:hidden font-mono text-muted-foreground block uppercase">Payment ID</span>
                <span className="text-xs font-mono text-muted-foreground">TXN-49204018</span>
              </div>
              
              <div className="col-span-1 md:col-span-2">
                <span className="text-[10px] md:hidden font-mono text-muted-foreground block uppercase">Status</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-medium border border-amber-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Pending Approval
                </span>
              </div>
              
              <div className="col-span-1 md:col-span-1 text-left md:text-right">
                <button className="px-2.5 py-1 text-[10px] font-mono font-bold bg-primary text-primary-foreground rounded hover:opacity-90">
                  Approve
                </button>
              </div>
            </div>

          </div>
        </div>
      </section>

    </div>
  );
}
