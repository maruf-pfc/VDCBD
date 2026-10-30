// ─────────────────────────────────────────────────────────────────────────────
// Global API Response wrapper (matches backend ApiResponse<T>)
// ─────────────────────────────────────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
  errors?: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Auth
// ─────────────────────────────────────────────────────────────────────────────
export interface AuthResponseDto {
  token: string;
  refreshToken?: string;
  id?: string;
  userId?: string;
  email: string;
  fullName: string;
  role: "Admin" | "Student" | "User";
  profilePictureUrl?: string;
}

export interface RegisterRequestDto {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface GoogleLoginRequestDto {
  email: string;
  fullName: string;
  idToken: string;
}

export interface ChangePasswordRequestDto {
  currentPassword: string;
  newPassword: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Courses
// ─────────────────────────────────────────────────────────────────────────────
export interface CourseResponseDto {
  id: string;
  title: string;
  description: string;
  price: number;
  videoUrl?: string;
  videoPublicId?: string;
  instructorName?: string;
  thumbnailUrl?: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt?: string;
  moduleCount?: number;
  lessonCount?: number;
  enrollmentCount?: number;
  instructorImageUrl?: string;
}

export interface CourseSummaryDto {
  totalCourses: number;
  publishedCount: number;
  draftCount: number;
  totalEnrollments: number;
}

export interface CourseFilterParams {
  search?: string;
  status?: string;
  instructor?: string;
  sortBy?: string;
  pageNumber?: number;
  pageSize?: number;
}

export interface ReorderModulesDto {
  courseId: string;
  moduleIds: string[];
}

export interface ReorderLessonsDto {
  moduleId: string;
  lessonIds: string[];
}

export interface UpdateResourceLinkDto {
  title?: string;
  url?: string;
  type?: string;
}

export interface FeedbackResponseDto {
  id: string;
  courseId: string;
  courseTitle: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  comment: string;
  rating: number;
  sentiment: string;
  createdAt: string;
}

export interface CreateFeedbackDto {
  courseId: string;
  comment: string;
  rating: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Course Modules & Lessons
// ─────────────────────────────────────────────────────────────────────────────
export interface VideoLessonSummaryDto {
  id: string;
  title: string;
  videoUrl?: string;
  order: number;
  durationInSeconds: number;
  isPublished: boolean;
}

export interface ResourceLinkDto {
  id: string;
  title: string;
  url: string;
  type: string;
}

export interface ModuleResponseDto {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  order: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt?: string;
  videoLessons: VideoLessonSummaryDto[];
  resourceLinks: ResourceLinkDto[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Progress & Certificates
// ─────────────────────────────────────────────────────────────────────────────
export interface ModuleProgressDto {
  moduleId: string;
  moduleTitle: string;
  totalLessons: number;
  completedLessons: number;
  isModuleCompleted: boolean;
}

export interface CourseProgressResponseDto {
  courseId: string;
  courseTitle: string;
  totalLessons: number;
  completedLessons: number;
  progressPercentage: number;
  isCourseCompleted: boolean;
  completedLessonIds: string[];
  modules: ModuleProgressDto[];
}

export interface CertificateResponseDto {
  id: string;
  certificateNumber: string;
  studentName: string;
  courseTitle: string;
  issuedAt: string;
  certificateUrl?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Projects
// ─────────────────────────────────────────────────────────────────────────────
export interface ProjectImageItem {
  id?: string;
  url: string;
  publicId?: string;
  title: string;
  isCover?: boolean;
  order?: number;
}

export interface ProjectResponseDto {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  imagePublicId?: string;
  category?: string;
  clientName?: string;
  location?: string;
  completionDate?: string;
  status: string;
  videoUrl?: string;
  clientReview?: string;
  clientReviewerName?: string;
  secondaryImages?: string;
  galleryImages?: ProjectImageItem[];
  isPublished?: boolean;
  isFeaturedReview?: boolean;
  createdAt: string;
  updatedAt?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// CMS
// ─────────────────────────────────────────────────────────────────────────────
export interface ContentBlockResponseDto {
  id: string;
  identifier: string;
  content: string;
  type: string;
  isActive: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Payment
// ─────────────────────────────────────────────────────────────────────────────
export interface PaymentResponseDto {
  transactionId: string;
  status: string;
  message: string;
  isEnrolled: boolean;
  gatewayPageURL?: string;
}

export interface PaymentRecordDetailDto {
  id: string;
  userId: string;
  userEmail: string;
  userFullName: string;
  userAvatar?: string | null;
  courseId: string;
  courseTitle: string;
  courseDescription?: string | null;
  coursePrice: number;
  courseThumbnail?: string | null;
  amount: number;
  currency: string;
  status: string;
  transactionId?: string | null;
  paymentMethod?: string | null;
  phoneNumber?: string | null;
  createdAt: string;
  isEnrolled: boolean;
  enrolledAt?: string | null;
  enrollmentIsActive?: boolean | null;
}

export interface PaymentSummaryStatsDto {
  totalPayments: number;
  totalGrowthRate: number | null;
  totalSparkline: number[];
  pendingPayments: number;
  pendingGrowthRate: number | null;
  pendingSparkline: number[];
  approvedPayments: number;
  approvedGrowthRate: number | null;
  approvedSparkline: number[];
  refundedPayments: number;
  refundedGrowthRate: number | null;
  refundedSparkline: number[];
}

export interface PaymentFilterParams {
  search?: string;
  status?: string;
  paymentMethod?: string;
  courseId?: string;
  fromDate?: string;
  toDate?: string;
  sortBy?: string;
  pageNumber?: number;
  pageSize?: number;
  refresh?: boolean;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Jobs / Careers
// ─────────────────────────────────────────────────────────────────────────────
export interface JobResponseDto {
  id: string;
  title: string;
  department: string;
  location: string;
  jobType: string;
  description: string;
  requirements: string;
  salaryRange: string;
  googleFormUrl: string;
  isPublished: boolean;
  createdAt: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Service Offerings (admin-managed — e.g. Revit Modeling, Structural Design…)
// ─────────────────────────────────────────────────────────────────────────────
export interface ServiceResponseDto {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
  workflowSteps: string[];
  iconName?: string;
  category?: string;
  learnMoreUrl?: string;
  imageUrl?: string;
  isPublished: boolean;
  displayOrder: number;
  completedProjects?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FaqResponseDto {
  id: string;
  question: string;
  answer: string;
  isPublished: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt?: string;
}

export interface PartnerResponseDto {
  id: string;
  name: string;
  nameBn?: string;
  roleOrSector?: string;
  roleOrSectorBn?: string;
  category: "Corporate" | "Team" | string;
  imageUrl?: string;
  imagePublicId?: string;
  department?: string;
  departmentBn?: string;
  specialty?: string;
  specialtyBn?: string;
  linkedinUrl?: string;
  email?: string;
  level?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CreatePartnerDto {
  name: string;
  nameBn?: string;
  roleOrSector?: string;
  roleOrSectorBn?: string;
  category: "Corporate" | "Team" | string;
  imageUrl?: string;
  imagePublicId?: string;
  department?: string;
  departmentBn?: string;
  specialty?: string;
  specialtyBn?: string;
  linkedinUrl?: string;
  email?: string;
  level?: string;
  displayOrder?: number;
  isActive?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Blog & Comments
// ─────────────────────────────────────────────────────────────────────────────
export interface BlogCommentResponseDto {
  id: string;
  blogPostId: string;
  userId: string;
  userFullName: string;
  userProfilePictureUrl?: string;
  content: string;
  createdAt: string;
  parentCommentId?: string;
  replies: BlogCommentResponseDto[];
}

export interface BlogPostResponseDto {
  id: string;
  title: string;
  slug: string;
  content: string;
  summary: string;
  imageUrl?: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  authorId?: string;
  authorName?: string;
  comments: BlogCommentResponseDto[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Seminars & Free/Paid Sessions
// ─────────────────────────────────────────────────────────────────────────────
export interface SeminarSpeaker {
  name: string;
  role: string;
  company?: string;
  avatarUrl?: string;
  linkedinUrl?: string;
}

export interface SeminarResponseDto {
  id: string;
  title: string;
  titleBn?: string;
  description?: string;
  fullDescription?: string;
  imageUrl?: string;
  imagePublicId?: string;
  dateText: string;
  dateTextBn?: string;
  timeText: string;
  timeTextBn?: string;
  scheduledAt?: string;
  endAt?: string;
  location: string;
  locationBn?: string;
  joinUrl?: string;
  seminarType: string; // Online, Hybrid, In-Person
  status: string; // Upcoming, Completed, Cancelled
  capacity?: number;
  registeredCount: number;
  speakersJson?: string;
  isFree: boolean;
  formUrl: string;
  statusText?: string;
  statusTextBn?: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateSeminarDto {
  title: string;
  titleBn?: string;
  description?: string;
  fullDescription?: string;
  imageUrl?: string;
  imagePublicId?: string;
  dateText: string;
  dateTextBn?: string;
  timeText: string;
  timeTextBn?: string;
  scheduledAt?: string;
  endAt?: string;
  location: string;
  locationBn?: string;
  joinUrl?: string;
  seminarType: string;
  status: string;
  capacity?: number;
  registeredCount?: number;
  speakersJson?: string;
  isFree: boolean;
  formUrl: string;
  statusText?: string;
  statusTextBn?: string;
  isActive: boolean;
  displayOrder: number;
}

export interface UpdateSeminarDto {
  title: string;
  titleBn?: string;
  description?: string;
  fullDescription?: string;
  imageUrl?: string;
  imagePublicId?: string;
  dateText: string;
  dateTextBn?: string;
  timeText: string;
  timeTextBn?: string;
  scheduledAt?: string;
  endAt?: string;
  location: string;
  locationBn?: string;
  joinUrl?: string;
  seminarType: string;
  status: string;
  capacity?: number;
  registeredCount?: number;
  speakersJson?: string;
  isFree: boolean;
  formUrl: string;
  statusText?: string;
  statusTextBn?: string;
  isActive: boolean;
  displayOrder: number;
}

export interface SeminarSummaryDto {
  totalSeminars: number;
  upcomingCount: number;
  completedCount: number;
  cancelledCount: number;
  totalSparkline?: number[];
  upcomingSparkline?: number[];
  completedSparkline?: number[];
  cancelledSparkline?: number[];
}

export interface SeminarFilterParams {
  search?: string;
  status?: string;
  location?: string;
  type?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Admin Dashboard
// ─────────────────────────────────────────────────────────────────────────────
export interface DashboardEnrollmentDto {
  id: string;
  studentId: string;
  studentName: string;
  studentAvatar?: string | null;
  courseId: string;
  courseTitle: string;
  enrolledAt: string;
  isActive: boolean;
}

export interface DashboardPaymentDto {
  id: string;
  customerName: string;
  courseTitle: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod?: string | null;
  transactionId?: string | null;
  createdAt: string;
}

export interface DashboardSeminarDto {
  id: string;
  title: string;
  dateText: string;
  timeText: string;
  scheduledAt?: string | null;
  location: string;
  imageUrl?: string | null;
  isFree: boolean;
  formUrl: string;
  registeredCount?: number | null;
}

export interface AdminDashboardSummaryDto {
  totalUsers: number;
  userGrowthRate?: number | null;
  userSparkline: number[];

  totalCourses: number;
  courseGrowthRate?: number | null;
  courseSparkline: number[];

  totalEnrollments: number;
  enrollmentGrowthRate?: number | null;
  enrollmentSparkline: number[];

  upcomingSeminarsCount: number;
  seminarGrowthRate?: number | null;
  seminarSparkline: number[];

  totalBlogPosts: number;
  blogGrowthRate?: number | null;
  blogSparkline: number[];

  recentEnrollments: DashboardEnrollmentDto[];
  recentPayments: DashboardPaymentDto[];
  upcomingSeminars: DashboardSeminarDto[];
}

export interface RegistrationAnalyticsDto {
  date: string;
  dateIso: string;
  count: number;
}

export type {
  UserFilterParams,
  UserSummaryDto,
  UserActivityDto,
  UserEnrollmentDto,
  UserDetailDto,
  PagedUsersResult,
  CreateUserDto,
  UpdateUserDto,
} from "@/services/user.service";

