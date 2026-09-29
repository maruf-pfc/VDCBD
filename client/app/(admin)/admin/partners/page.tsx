"use client";

import { useState } from "react";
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
  email: z.string().optional(),
  level: z.string().optional(),
  displayOrder: z.coerce.number().default(0),
  isActive: z.boolean().default(true),
});

type PartnerForm = z.infer<typeof schema>;

export default function AdminPartnersPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"Corporate" | "Team">("Corporate");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PartnerResponseDto | null>(null);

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

  const { data, isLoading } = useQuery({
    queryKey: ["admin-partners"],
    queryFn: () => partnerService.getAll(undefined, false),
  });

  const allPartners: PartnerResponseDto[] = data?.data ?? [];
  const filteredPartners = allPartners.filter(
    (p) => p.category.toLowerCase() === activeTab.toLowerCase()
  );

  const createMutation = useMutation({
    mutationFn: (d: PartnerForm) => partnerService.create(d as any),
    onSuccess: () => {
      toast.success("Partner created successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      queryClient.invalidateQueries({ queryKey: ["partners"] });
      reset();
      setShowForm(false);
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
      setEditing(null);
      reset();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => partnerService.delete(id),
    onSuccess: () => {
      toast.success("Partner removed successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      queryClient.invalidateQueries({ queryKey: ["partners"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: (partner: PartnerResponseDto) =>
      partnerService.update(partner.id, {
        name: partner.name,
        roleOrSector: partner.roleOrSector,
        category: partner.category,
        isActive: !partner.isActive,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      queryClient.invalidateQueries({ queryKey: ["partners"] });
      toast.success("Status updated!");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const onSubmit = (values: PartnerForm) => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: values });
    } else {
      createMutation.mutate(values);
    }
  };

  const startEdit = (p: PartnerResponseDto) => {
    setEditing(p);
    setShowForm(false);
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
  };

  const cancelEdit = () => {
    setEditing(null);
    reset();
  };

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
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <RiTeamLine className="text-primary" />
            Manage Partners & Alliances
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage Supported & Trusted By corporate alliances as well as Key Leadership Partners
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="btn btn-primary flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RiAddLine className="text-lg" />
          Add Partner
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab("Corporate")}
          className={`px-4 py-2.5 font-medium text-sm border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === "Corporate"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <RiBuilding4Line />
          Corporate Alliances (Supported & Trusted By)
          <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-primary/10 text-primary">
            {allPartners.filter((p) => p.category.toLowerCase() === "corporate").length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab("Team")}
          className={`px-4 py-2.5 font-medium text-sm border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === "Team"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <RiTeamLine />
          Team Partners (Our Partners)
          <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-primary/10 text-primary">
            {allPartners.filter((p) => p.category.toLowerCase() === "team").length}
          </span>
        </button>
      </div>

      {/* Form (Create / Edit) */}
      {(showForm || editing) && (
        <div className="card p-5 border border-primary/30 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-base flex items-center gap-1.5">
              {editing ? <RiEditLine className="text-primary" /> : <RiAddLine className="text-primary" />}
              {editing ? "Edit Partner" : "Add New Partner"}
            </h2>
            <button
              onClick={() => {
                setShowForm(false);
                cancelEdit();
              }}
              className="text-muted-foreground hover:text-foreground text-sm flex items-center gap-0.5"
            >
              <RiCloseLine className="text-base" /> Cancel
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase">
                  Category *
                </label>
                <select
                  {...register("category")}
                  className="input input-bordered w-full mt-1 text-sm"
                >
                  <option value="Corporate">Corporate Alliance (Supported & Trusted By)</option>
                  <option value="Team">Team Partner (Leadership / Key Partners)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase">
                  Display Order
                </label>
                <input
                  type="number"
                  {...register("displayOrder")}
                  className="input input-bordered w-full mt-1 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase">
                  Name (English) *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bangladesh Highways Authority or Engr. Zahidul Islam"
                  {...register("name")}
                  className="input input-bordered w-full mt-1 text-sm"
                />
                {errors.name && (
                  <p className="text-xs text-destructive mt-1">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase">
                  Name (Bengali)
                </label>
                <input
                  type="text"
                  placeholder="e.g. বাংলাদেশ হাইওয়ে কর্তৃপক্ষ"
                  {...register("nameBn")}
                  className="input input-bordered w-full mt-1 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase">
                  {selectedCategory === "Corporate" ? "Sector (English) *" : "Role / Title (English) *"}
                </label>
                <input
                  type="text"
                  placeholder={
                    selectedCategory === "Corporate"
                      ? "e.g. Govt Infrastructure"
                      : "e.g. Founder & Project Director"
                  }
                  {...register("roleOrSector")}
                  className="input input-bordered w-full mt-1 text-sm"
                />
                {errors.roleOrSector && (
                  <p className="text-xs text-destructive mt-1">{errors.roleOrSector.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase">
                  {selectedCategory === "Corporate" ? "Sector (Bengali)" : "Role / Title (Bengali)"}
                </label>
                <input
                  type="text"
                  placeholder={
                    selectedCategory === "Corporate"
                      ? "e.g. সরকারি অবকাঠামো"
                      : "e.g. প্রতিষ্ঠাতা ও প্রজেক্ট ডিরেক্টর"
                  }
                  {...register("roleOrSectorBn")}
                  className="input input-bordered w-full mt-1 text-sm"
                />
              </div>
            </div>

            {selectedCategory === "Team" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase">
                      Department
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Executive Leadership"
                      {...register("department")}
                      className="input input-bordered w-full mt-1 text-sm"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase">
                      Specialty
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. CAD & BIM (Civil)"
                      {...register("specialty")}
                      className="input input-bordered w-full mt-1 text-sm"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase">
                      Hierarchy Level
                    </label>
                    <select
                      {...register("level")}
                      className="input input-bordered w-full mt-1 text-sm"
                    >
                      <option value="">Standard</option>
                      <option value="founder">Founder</option>
                      <option value="director">Director</option>
                      <option value="engineer">Engineer</option>
                      <option value="surveyor">Surveyor</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase">
                      LinkedIn URL
                    </label>
                    <input
                      type="text"
                      placeholder="https://linkedin.com/in/..."
                      {...register("linkedinUrl")}
                      className="input input-bordered w-full mt-1 text-sm"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="name@vdcbd.com"
                      {...register("email")}
                      className="input input-bordered w-full mt-1 text-sm"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase">
                  Image / Logo URL
                </label>
                <input
                  type="text"
                  placeholder="e.g. /partners/Engr. Zahidul Islam.png or /logo-transparent.png"
                  {...register("imageUrl")}
                  className="input input-bordered w-full mt-1 text-sm"
                />
              </div>

              <div className="flex items-center gap-2 pt-6">
                <input
                  type="checkbox"
                  id="isActive"
                  {...register("isActive")}
                  className="checkbox checkbox-primary"
                />
                <label htmlFor="isActive" className="text-sm font-medium cursor-pointer">
                  Active (Display publicly on website)
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  cancelEdit();
                }}
                className="btn btn-outline btn-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="btn btn-primary btn-sm flex items-center gap-1.5"
              >
                <RiCheckDoubleLine className="text-base" />
                {editing ? "Save Changes" : "Create Partner"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Partners Table */}
      <div className="card overflow-hidden border border-border">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            Loading partners...
          </div>
        ) : filteredPartners.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">
            <RiErrorWarningLine className="mx-auto text-4xl mb-2 opacity-40" />
            <p className="font-semibold text-sm">No partners in this category yet</p>
            <p className="text-xs mt-1">Click "Add Partner" to create the first record.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table w-full text-sm">
              <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">{activeTab === "Corporate" ? "Sector" : "Role & Dept"}</th>
                  {activeTab === "Team" && <th className="py-3 px-4">Contact</th>}
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredPartners.map((partner) => (
                  <tr key={partner.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-muted-foreground">
                      #{partner.displayOrder}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {partner.imageUrl ? (
                          <img
                            src={partner.imageUrl}
                            alt={partner.name}
                            className="w-10 h-10 rounded-full object-cover border border-border"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                            {partner.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold">{partner.name}</div>
                          {partner.nameBn && (
                            <div className="text-xs text-muted-foreground font-sans">
                              {partner.nameBn}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-xs">{partner.roleOrSector}</div>
                      {partner.department && (
                        <span className="text-[11px] text-muted-foreground">
                          {partner.department}
                        </span>
                      )}
                    </td>
                    {activeTab === "Team" && (
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          {partner.linkedinUrl && (
                            <a
                              href={partner.linkedinUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:text-primary transition-colors text-base"
                              title="LinkedIn"
                            >
                              <RiLinkedinBoxFill />
                            </a>
                          )}
                          {partner.email && (
                            <a
                              href={`mailto:${partner.email}`}
                              className="hover:text-primary transition-colors text-base"
                              title={partner.email}
                            >
                              <RiMailLine />
                            </a>
                          )}
                        </div>
                      </td>
                    )}
                    <td className="py-3 px-4">
                      <button
                        onClick={() => toggleStatusMutation.mutate(partner)}
                        className={`badge text-xs cursor-pointer font-medium ${
                          partner.isActive
                            ? "bg-green-500/10 text-green-600 border border-green-500/20"
                            : "bg-muted text-muted-foreground border border-border"
                        }`}
                      >
                        {partner.isActive ? "Active" : "Hidden"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => startEdit(partner)}
                          className="btn btn-ghost btn-sm p-1.5 text-muted-foreground hover:text-foreground"
                          title="Edit"
                        >
                          <RiEditLine className="text-base" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Are you sure you want to delete ${partner.name}?`)) {
                              deleteMutation.mutate(partner.id);
                            }
                          }}
                          className="btn btn-ghost btn-sm p-1.5 text-destructive hover:bg-destructive/10"
                          title="Delete"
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
    </div>
  );
}
