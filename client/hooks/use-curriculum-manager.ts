import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { courseService } from "@/services/course.service";
import { toast } from "sonner";
import type { CourseResponseDto, ModuleResponseDto } from "@/types";

export function useCurriculumManager(
  course: CourseResponseDto | null,
  activeTab: "details" | "curriculum"
) {
  // Curriculum sub-states
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  const [editingModule, setEditingModule] = useState<{ id?: string; title: string; description?: string; order: number; isPublished: boolean } | null>(null);
  const [editingLesson, setEditingLesson] = useState<{ id?: string; moduleId: string; title: string; videoUrl?: string; order: number; durationInSeconds: number; isPublished: boolean } | null>(null);
  const [editingResource, setEditingResource] = useState<{ id?: string; moduleId: string; title: string; url: string; type: string } | null>(null);

  // Query Modules for the selected course
  const { data: modulesRes, refetch: refetchModules, isLoading: isLoadingModules } = useQuery({
    queryKey: ["admin-course-modules", course?.id],
    queryFn: () => (course ? courseService.getModules(course.id) : Promise.resolve({ success: true, message: "", data: [] as ModuleResponseDto[] })),
    enabled: !!course && activeTab === "curriculum",
  });

  const modules: ModuleResponseDto[] = modulesRes?.data ?? [];

  // Mutations
  const saveModuleMutation = useMutation({
    mutationFn: (payload: { id?: string; title: string; description?: string; order: number; isPublished: boolean }) => {
      if (payload.id) {
        return courseService.updateModule(payload.id, payload);
      }
      return courseService.createModule({ ...payload, courseId: course!.id });
    },
    onSuccess: () => {
      toast.success("Module saved successfully!");
      refetchModules();
      setEditingModule(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteModuleMutation = useMutation({
    mutationFn: (id: string) => courseService.deleteModule(id),
    onSuccess: () => {
      toast.success("Module removed!");
      refetchModules();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const saveLessonMutation = useMutation({
    mutationFn: (payload: { id?: string; moduleId: string; title: string; videoUrl?: string; order: number; durationInSeconds: number; isPublished: boolean }) => {
      if (payload.id) {
        return courseService.updateLesson(payload.id, payload);
      }
      return courseService.addLesson(payload);
    },
    onSuccess: () => {
      toast.success("Lesson video class saved!");
      refetchModules();
      setEditingLesson(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteLessonMutation = useMutation({
    mutationFn: (id: string) => courseService.deleteLesson(id),
    onSuccess: () => {
      toast.success("Lesson deleted!");
      refetchModules();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const addResourceMutation = useMutation({
    mutationFn: (payload: { moduleId: string; title: string; url: string; type: string }) => courseService.addResourceLink(payload),
    onSuccess: () => {
      toast.success("Attachment resource added!");
      refetchModules();
      setEditingResource(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteResourceMutation = useMutation({
    mutationFn: (id: string) => courseService.deleteResourceLink(id),
    onSuccess: () => {
      toast.success("Attachment resource removed!");
      refetchModules();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateResourceMutation = useMutation({
    mutationFn: (payload: { id: string; title: string; url: string; type: string }) =>
      courseService.updateResourceLink(payload.id, { title: payload.title, url: payload.url, type: payload.type }),
    onSuccess: () => {
      toast.success("Resource link updated!");
      refetchModules();
      setEditingResource(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const reorderModulesMutation = useMutation({
    mutationFn: (moduleIds: string[]) =>
      courseService.reorderModules({ courseId: course!.id, moduleIds }),
    onSuccess: () => {
      toast.success("Curriculum modules reordered!");
      refetchModules();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const reorderLessonsMutation = useMutation({
    mutationFn: (payload: { moduleId: string; lessonIds: string[] }) =>
      courseService.reorderLessons(payload),
    onSuccess: () => {
      toast.success("Lessons reordered!");
      refetchModules();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return {
    modules,
    isLoadingModules,
    refetchModules,
    
    expandedModule,
    setExpandedModule,
    
    editingModule,
    setEditingModule,
    
    editingLesson,
    setEditingLesson,
    
    editingResource,
    setEditingResource,
    
    saveModule: saveModuleMutation.mutate,
    isSavingModule: saveModuleMutation.isPending,
    
    deleteModule: deleteModuleMutation.mutate,
    isDeletingModule: deleteModuleMutation.isPending,

    reorderModules: reorderModulesMutation.mutate,
    isReorderingModules: reorderModulesMutation.isPending,
    
    saveLesson: saveLessonMutation.mutate,
    isSavingLesson: saveLessonMutation.isPending,
    
    deleteLesson: deleteLessonMutation.mutate,
    isDeletingLesson: deleteLessonMutation.isPending,

    reorderLessons: reorderLessonsMutation.mutate,
    isReorderingLessons: reorderLessonsMutation.isPending,
    
    addResource: addResourceMutation.mutate,
    isAddingResource: addResourceMutation.isPending,

    updateResource: updateResourceMutation.mutate,
    isUpdatingResource: updateResourceMutation.isPending,
    
    deleteResource: deleteResourceMutation.mutate,
    isDeletingResource: deleteResourceMutation.isPending,
  };
}
