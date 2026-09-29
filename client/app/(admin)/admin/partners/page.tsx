"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  RiTeamLine,
  RiBuilding4Line,
  RiAddLine,
  RiDeleteBinLine,
  RiCheckDoubleLine,
  RiErrorWarningLine,
  RiEditLine,
  RiCloseLine,
  RiLinkedinBoxFill,
  RiMailLine,
  RiSearchLine,
  RiEyeLine,
  RiEyeOffLine,
  RiShieldCheckLine,
  RiBriefcaseLine,
  RiGlobalLine,
  RiImageLine,
} from "react-icons/ri";
import { partnerService } from "@/services/partner.service";
import type { PartnerResponseDto } from "@/types";

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  nameBn: z.string().optional(),
  roleOrSector: z.string().min(2, "Role or Sector is required"),
  roleOrSectorBn: z.string().optional(),
  category: z.enum(["Corporate", "Team"]),
  imageUrl: z.string().optional(),
  department: z.string().optional(),
  departmentBn: z.string().optional(),
  specialty: z.string().optional(),
  specialtyBn: z.string().optional(),
  linkedinUrl: z.string().optional(),
  email: z.string().email("Invalid email address").or(z.literal("")).optional(),
  level: z.string().optional(),
  displayOrder: z.coerce.number().default(0),
  isActive: z.boolean().default(true),
});

type PartnerForm = z.infer<typeof schema>;

export default function AdminPartnersPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"Corporate" | "Team">("Corporate");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<PartnerResponseDto | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "hidden">("all");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PartnerForm>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      name: "",
      nameBn: "",
      roleOrSector: "",
      roleOrSectorBn: "",
      category: "Corporate",
      imageUrl: "",
      department: "",
      departmentBn: "",
      specialty: "",
      specialtyBn: "",
      linkedinUrl: "",
      email: "",
      level: "",
      displayOrder: 0,
      isActive: true,
    },
  });

  const selectedCategory = watch("category");
  const previewImageUrl = watch("imageUrl");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-partners"],
    queryFn: () => partnerService.getAll(undefined, false),
  });

  const allPartners: PartnerResponseDto[] = useMemo(() => data?.data ?? [], [data]);

  // Summary Metrics
  const stats = useMemo(() => {
    const total = allPartners.length;
    const corporateCount = allPartners.filter((p) => p.category.toLowerCase() === "corporate").length;
    const teamCount = allPartners.filter((p) => p.category.toLowerCase() === "team").length;
    const activeCount = allPartners.filter((p) => p.isActive).length;
    return { total, corporateCount, teamCount, activeCount };
  }, [allPartners]);

  // Tab & Search filtered list
  const filteredPartners = useMemo(() => {
    return allPartners
      .filter((p) => p.category.toLowerCase() === activeTab.toLowerCase())
      .filter((p) => {
        if (statusFilter === "active") return p.isActive;
        if (statusFilter === "hidden") return !p.isActive;
        return true;
      })
      .filter((p) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.nameBn && p.nameBn.toLowerCase().includes(q)) ||
          (p.roleOrSector && p.roleOrSector.toLowerCase().includes(q)) ||
          (p.department && p.department.toLowerCase().includes(q)) ||
          (p.specialty && p.specialty.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [allPartners, activeTab, statusFilter, searchQuery]);

  const createMutation = useMutation({
    mutationFn: (d: PartnerForm) => partnerService.create(d as any),
    onSuccess: () => {
      toast.success("Partner created successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      queryClient.invalidateQueries({ queryKey: ["partners"] });
      closeModal();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: PartnerForm }) =>
      partnerService.update(id, data as any),
    onSuccess: () => {
      toast.success("Partner updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      queryClient.invalidateQueries({ queryKey: ["partners"] });
      closeModal();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => partnerService.delete(id),
    onSuccess: () => {
      toast.success("Partner deleted successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      queryClient.invalidateQueries({ queryKey: ["partners"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: (partner: PartnerResponseDto) =>
      partnerService.update(partner.id, {
        name: partner.name,
        roleOrSector: partner.roleOrSector ?? "",
        category: partner.category,
        isActive: !partner.isActive,
      }),
    onSuccess: (_, partner) => {
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      queryClient.invalidateQueries({ queryKey: ["partners"] });
      toast.success(
        partner.isActive
          ? `Partner "${partner.name}" hidden from public view.`
          : `Partner "${partner.name}" is now live publicly.`
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const openCreateModal = () => {
    setEditing(null);
    reset({
      name: "",
      nameBn: "",
      roleOrSector: "",
      roleOrSectorBn: "",
      category: activeTab,
      imageUrl: "",
      department: "",
      departmentBn: "",
      specialty: "",
      specialtyBn: "",
      linkedinUrl: "",
      email: "",
      level: "",
      displayOrder: filteredPartners.length + 1,
      isActive: true,
    });
    setShowModal(true);
  };

  const startEdit = (p: PartnerResponseDto) => {
    setEditing(p);
    setValue("name", p.name);
    setValue("nameBn", p.nameBn ?? "");
    setValue("roleOrSector", p.roleOrSector ?? "");
    setValue("roleOrSectorBn", p.roleOrSectorBn ?? "");
    setValue("category", (p.category === "Corporate" ? "Corporate" : "Team") as any);
    setValue("imageUrl", p.imageUrl ?? "");
    setValue("department", p.department ?? "");
    setValue("departmentBn", p.departmentBn ?? "");
    setValue("specialty", p.specialty ?? "");
    setValue("specialtyBn", p.specialtyBn ?? "");
    setValue("linkedinUrl", p.linkedinUrl ?? "");
    setValue("email", p.email ?? "");
    setValue("level", p.level ?? "");
    setValue("displayOrder", p.displayOrder);
    setValue("isActive", p.isActive);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
    reset();
  };

  const onSubmit = (values: PartnerForm) => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: values });
    } else {
      createMutation.mutate(values);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 bg-background min-h-screen">
      {/* Header Bar */}
      <div className="relative rounded-2xl overflow-hidden border border-border bg-card p-5 sm:p-6 shadow-xs blueprint-corners">
        <div className="blueprint-corners-inner" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-primary/10 text-primary border border-primary/20 uppercase tracking-wider">
              Network & Governance
            </span>
            <h1 className="text-xl sm:text-2xl font-heading font-bold text-heading flex items-center gap-2.5">
              <RiTeamLine className="text-primary text-2xl" />
              Partners & Strategic Alliances
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
              Curate institutional alliances, corporate clients, and leadership profiles showcased across the home page, about page, and leadership directory.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/95 transition-all shadow-sm active:scale-[0.98] cursor-pointer self-start md:self-auto shrink-0"
          >
            <RiAddLine className="text-base" />
            <span>Add New Partner</span>
          </button>
        </div>
      </div>

      {/* KPI Metric Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-xs transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Records</span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold">
              <RiGlobalLine />
            </div>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground mt-2">{stats.total}</div>
          <p className="text-xs text-muted-foreground mt-0.5">Corporate & team profiles</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-xs transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Corporate Alliances</span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center text-sm font-semibold">
              <RiBuilding4Line />
            </div>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground mt-2">{stats.corporateCount}</div>
          <p className="text-xs text-muted-foreground mt-0.5">Institutional & enterprise</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-xs transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Leadership & Team</span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center text-sm font-semibold">
              <RiBriefcaseLine />
            </div>
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground mt-2">{stats.teamCount}</div>
          <p className="text-xs text-muted-foreground mt-0.5">Key executives & directors</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-xs transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Live Publicly</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center text-sm font-semibold">
              <RiShieldCheckLine />
            </div>
          </div>
          <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 mt-2">
            {stats.activeCount}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">Visible across live web</p>
        </div>
      </div>

      {/* Tabs & Search / Filter Controls */}
      <div className="flex flex-col gap-4">
        {/* Navigation Tabs */}
        <div className="flex border-b border-border overflow-x-auto scrollbar-none">
          <button
            onClick={() => {
              setActiveTab("Corporate");
              setSearchQuery("");
            }}
            className={`px-4 sm:px-6 py-3 font-semibold text-sm border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === "Corporate"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <RiBuilding4Line className="text-base" />
            <span>Corporate Alliances</span>
            <span
              className={`ml-1 px-2 py-0.5 text-xs rounded-full font-bold ${
                activeTab === "Corporate" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {stats.corporateCount}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("Team");
              setSearchQuery("");
            }}
            className={`px-4 sm:px-6 py-3 font-semibold text-sm border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === "Team"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <RiTeamLine className="text-base" />
            <span>Leadership & Key Partners</span>
            <span
              className={`ml-1 px-2 py-0.5 text-xs rounded-full font-bold ${
                activeTab === "Team" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {stats.teamCount}
            </span>
          </button>
        </div>

        {/* Filter / Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 sm:p-4 rounded-2xl border border-border">
          <div className="relative flex-1">
            <RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-base" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${activeTab === "Corporate" ? "alliances, companies, or sectors..." : "team members, roles, or specialties..."}`}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-background border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground hidden sm:inline whitespace-nowrap">Filter:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-3 py-2 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all cursor-pointer"
            >
              <option value="all">All Visibility ({filteredPartners.length})</option>
              <option value="active">Active Only</option>
              <option value="hidden">Hidden Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Partners Listing */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-muted-foreground">Loading directory data...</p>
          </div>
        ) : filteredPartners.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-3 max-w-md mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto text-2xl">
              <RiErrorWarningLine />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              {searchQuery ? "No matching partners found" : `No ${activeTab.toLowerCase()} records found`}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {searchQuery
                ? `No results match "${searchQuery}". Try searching by another keyword or reset the search filter.`
                : `Create your first ${activeTab === "Corporate" ? "corporate alliance" : "leadership partner profile"} to showcase on the live portal.`}
            </p>
            {searchQuery ? (
              <button
                onClick={() => setSearchQuery("")}
                className="btn btn-outline btn-sm rounded-xl text-xs cursor-pointer"
              >
                Reset Search
              </button>
            ) : (
              <button
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/95 transition-all shadow-sm cursor-pointer"
              >
                <RiAddLine /> Add First Record
              </button>
            )}
          </div>
        ) : (
          <div>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border/80 bg-muted/30 text-xs font-semibold uppercase text-muted-foreground">
                    <th className="py-4 px-5 w-16 text-center">Order</th>
                    <th className="py-4 px-5 min-w-[240px]">Partner / Entity</th>
                    <th className="py-4 px-5 min-w-[180px]">
                      {activeTab === "Corporate" ? "Industry / Sector" : "Role & Department"}
                    </th>
                    {activeTab === "Team" && (
                      <th className="py-4 px-5 min-w-[120px]">Social & Direct</th>
                    )}
                    <th className="py-4 px-5 w-28 text-center">Visibility</th>
                    <th className="py-4 px-5 w-28 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredPartners.map((partner) => (
                    <tr
                      key={partner.id}
                      className="hover:bg-muted/15 transition-colors group"
                    >
                      {/* Order Badge */}
                      <td className="py-4 px-5 text-center font-mono text-xs text-muted-foreground">
                        <span className="px-2 py-0.5 rounded-md bg-muted/60 text-muted-foreground font-semibold">
                          #{partner.displayOrder}
                        </span>
                      </td>

                      {/* Partner Name & Avatar */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          {partner.imageUrl ? (
                            <img
                              src={partner.imageUrl}
                              alt={partner.name}
                              className="w-10 h-10 rounded-xl object-cover border border-border/80 shadow-2xs shrink-0 bg-background"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0 border border-primary/20">
                              {partner.name.charAt(0)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                              {partner.name}
                            </div>
                            {partner.nameBn && (
                              <div className="text-xs text-muted-foreground/80 font-sans truncate">
                                {partner.nameBn}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Sector or Role */}
                      <td className="py-4 px-5">
                        <div className="font-medium text-foreground text-xs sm:text-sm">
                          {partner.roleOrSector}
                        </div>
                        {partner.department && (
                          <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <span>{partner.department}</span>
                            {partner.specialty && <span>• {partner.specialty}</span>}
                          </div>
                        )}
                        {partner.level && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-primary/5 text-primary border border-primary/10">
                            {partner.level}
                          </span>
                        )}
                      </td>

                      {/* Direct Links (Team tab) */}
                      {activeTab === "Team" && (
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-2">
                            {partner.linkedinUrl ? (
                              <a
                                href={partner.linkedinUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="w-7 h-7 rounded-lg bg-muted/60 hover:bg-primary/10 text-muted-foreground hover:text-primary flex items-center justify-center text-sm transition-colors"
                                title="LinkedIn Profile"
                              >
                                <RiLinkedinBoxFill />
                              </a>
                            ) : null}
                            {partner.email ? (
                              <a
                                href={`mailto:${partner.email}`}
                                className="w-7 h-7 rounded-lg bg-muted/60 hover:bg-primary/10 text-muted-foreground hover:text-primary flex items-center justify-center text-sm transition-colors"
                                title={partner.email}
                              >
                                <RiMailLine />
                              </a>
                            ) : null}
                            {!partner.linkedinUrl && !partner.email && (
                              <span className="text-xs text-muted-foreground/50 italic">None</span>
                            )}
                          </div>
                        </td>
                      )}

                      {/* Status Toggle */}
                      <td className="py-4 px-5 text-center">
                        <button
                          type="button"
                          onClick={() => toggleStatusMutation.mutate(partner)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                            partner.isActive
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20"
                              : "bg-muted text-muted-foreground hover:bg-muted/80 border border-border"
                          }`}
                          title="Click to toggle public visibility"
                        >
                          {partner.isActive ? (
                            <>
                              <RiEyeLine className="text-xs" />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <RiEyeOffLine className="text-xs" />
                              <span>Hidden</span>
                            </>
                          )}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(partner)}
                            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
                            title="Edit Record"
                          >
                            <RiEditLine className="text-base" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Are you sure you want to delete ${partner.name}? This action cannot be undone.`)) {
                                deleteMutation.mutate(partner.id);
                              }
                            }}
                            className="p-2 rounded-xl text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                            title="Delete Partner"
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

            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-border/60">
              {filteredPartners.map((partner) => (
                <div key={partner.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {partner.imageUrl ? (
                        <img
                          src={partner.imageUrl}
                          alt={partner.name}
                          className="w-11 h-11 rounded-xl object-cover border border-border shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0 border border-primary/20">
                          {partner.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <div className="font-semibold text-sm text-foreground">{partner.name}</div>
                        {partner.nameBn && (
                          <div className="text-xs text-muted-foreground font-sans">
                            {partner.nameBn}
                          </div>
                        )}
                        <span className="inline-block mt-0.5 text-xs text-primary font-medium">
                          {partner.roleOrSector}
                        </span>
                      </div>
                    </div>

                    <span className="font-mono text-xs text-muted-foreground font-semibold px-2 py-0.5 bg-muted rounded">
                      #{partner.displayOrder}
                    </span>
                  </div>

                  {partner.department && (
                    <div className="text-xs text-muted-foreground bg-muted/30 px-3 py-1.5 rounded-lg flex items-center justify-between">
                      <span>{partner.department}</span>
                      {partner.specialty && <span>{partner.specialty}</span>}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-border/40">
                    <button
                      type="button"
                      onClick={() => toggleStatusMutation.mutate(partner)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                        partner.isActive
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {partner.isActive ? <RiEyeLine /> : <RiEyeOffLine />}
                      {partner.isActive ? "Active" : "Hidden"}
                    </button>

                    <div className="flex items-center gap-1">
                      {partner.linkedinUrl && (
                        <a
                          href={partner.linkedinUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 text-muted-foreground hover:text-primary text-base"
                        >
                          <RiLinkedinBoxFill />
                        </a>
                      )}
                      {partner.email && (
                        <a
                          href={`mailto:${partner.email}`}
                          className="p-1.5 text-muted-foreground hover:text-primary text-base"
                        >
                          <RiMailLine />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => startEdit(partner)}
                        className="p-1.5 text-muted-foreground hover:text-foreground text-base cursor-pointer"
                      >
                        <RiEditLine />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Delete ${partner.name}?`)) {
                            deleteMutation.mutate(partner.id);
                          }
                        }}
                        className="p-1.5 text-destructive text-base cursor-pointer"
                      >
                        <RiDeleteBinLine />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modern Modal Form (Create / Edit) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/20">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                  {editing ? <RiEditLine /> : <RiAddLine />}
                </div>
                <div>
                  <h3 className="font-bold text-base text-foreground">
                    {editing ? "Edit Partner Profile" : "Register New Partner / Alliance"}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {editing
                      ? `Updating details for "${editing.name}"`
                      : "Fill in the partner profile to publish across the website."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
              >
                <RiCloseLine className="text-lg" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
              {/* Classification */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Target Category *
                  </label>
                  <select
                    {...register("category")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all cursor-pointer"
                  >
                    <option value="Corporate">Corporate Alliance (Home & About Page)</option>
                    <option value="Team">Team Partner (Leadership & Key Team Members)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Display Priority / Order
                  </label>
                  <input
                    type="number"
                    {...register("displayOrder")}
                    placeholder="0"
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                  <p className="text-[11px] text-muted-foreground">Lower numbers appear first.</p>
                </div>
              </div>

              {/* Names (EN & BN) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Official Name (English) *
                  </label>
                  <input
                    type="text"
                    placeholder={
                      selectedCategory === "Corporate"
                        ? "e.g. Bangladesh Highway Authority"
                        : "e.g. Engr. Zahidul Islam"
                    }
                    {...register("name")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                  {errors.name && (
                    <p className="text-xs text-destructive">{errors.name.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Official Name (Bengali)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. বাংলাদেশ হাইওয়ে কর্তৃপক্ষ"
                    {...register("nameBn")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-sans"
                  />
                </div>
              </div>

              {/* Role or Sector (EN & BN) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {selectedCategory === "Corporate" ? "Industry / Sector (English) *" : "Designation / Role (English) *"}
                  </label>
                  <input
                    type="text"
                    placeholder={
                      selectedCategory === "Corporate"
                        ? "e.g. Government Infrastructure"
                        : "e.g. Project Director & Structural Lead"
                    }
                    {...register("roleOrSector")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                  {errors.roleOrSector && (
                    <p className="text-xs text-destructive">{errors.roleOrSector.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {selectedCategory === "Corporate" ? "Industry / Sector (Bengali)" : "Designation / Role (Bengali)"}
                  </label>
                  <input
                    type="text"
                    placeholder={
                      selectedCategory === "Corporate"
                        ? "e.g. সরকারি অবকাঠামো"
                        : "e.g. প্রজেক্ট ডিরেক্টর ও স্ট্রাকচারাল লিড"
                    }
                    {...register("roleOrSectorBn")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-sans"
                  />
                </div>
              </div>

              {/* Department, Specialty & Level (Visible for Team, or optional) */}
              {selectedCategory === "Team" && (
                <div className="p-4 rounded-xl bg-muted/20 border border-border/70 space-y-4">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <RiBriefcaseLine className="text-primary" />
                    Team & Organizational Placement
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">Department</label>
                      <input
                        type="text"
                        placeholder="e.g. Structural Engineering"
                        {...register("department")}
                        className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">Specialty</label>
                      <input
                        type="text"
                        placeholder="e.g. CAD & BIM (Civil)"
                        {...register("specialty")}
                        className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">Hierarchy Level</label>
                      <select
                        {...register("level")}
                        className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all cursor-pointer"
                      >
                        <option value="">Standard</option>
                        <option value="founder">Founder & Executive</option>
                        <option value="director">Director / Head</option>
                        <option value="engineer">Principal Engineer</option>
                        <option value="surveyor">Consultant / Surveyor</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">LinkedIn URL</label>
                      <input
                        type="text"
                        placeholder="https://linkedin.com/in/username"
                        {...register("linkedinUrl")}
                        className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">Official Email</label>
                      <input
                        type="email"
                        placeholder="officer@vdcbd.com"
                        {...register("email")}
                        className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                      />
                      {errors.email && (
                        <p className="text-xs text-destructive">{errors.email.message}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Avatar / Logo with Preview */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
                  <span>Image / Logo Asset URL</span>
                  <span className="text-[11px] text-muted-foreground font-normal">
                    Local static path or external HTTPS link
                  </span>
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl border border-border bg-muted/30 flex items-center justify-center shrink-0 overflow-hidden">
                    {previewImageUrl ? (
                      <img
                        src={previewImageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <RiImageLine className="text-xl text-muted-foreground/60" />
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. /partners/Engr. Zahidul Islam.png or /logo-transparent.png"
                    {...register("imageUrl")}
                    className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>
              </div>

              {/* Public Visibility Switch */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/15">
                <div>
                  <label htmlFor="isActive" className="text-sm font-semibold text-foreground cursor-pointer">
                    Live Public Status
                  </label>
                  <p className="text-xs text-muted-foreground">
                    When active, this profile will render on the public landing page and directories.
                  </p>
                </div>
                <input
                  type="checkbox"
                  id="isActive"
                  {...register("isActive")}
                  className="w-4 h-4 text-primary rounded border-border focus:ring-primary cursor-pointer accent-primary"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-border hover:bg-muted transition-colors text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-sm cursor-pointer"
                >
                  <RiCheckDoubleLine className="text-base" />
                  {createMutation.isPending || updateMutation.isPending
                    ? "Saving..."
                    : editing
                    ? "Update Partner"
                    : "Create Partner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
