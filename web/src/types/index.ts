export type Locale = "en" | "ka";

export type OAuthProvider = "google" | "github";

export interface OAuthProvidersMap {
  google: boolean;
  github: boolean;
}

export interface SocialAccountInfo {
  provider: OAuthProvider;
  email: string | null;
  name: string | null;
  avatar: string | null;
  connected_at?: string;
}

export type ThemeMode = "light" | "dark" | "system";

export type ColorPaletteId =
  | "amber"
  | "pixel_blue"
  | "sage"
  | "lavender"
  | "terracotta"
  | "rose"
  | "terminal"
  | "monochrome"
  | "custom";

export type FontFamilyId =
  | "inter"
  | "jakarta"
  | "grotesk"
  | "plex"
  | "lora"
  | "nunito"
  | "mono"
  | "system";

export type FontScaleId = "sm" | "md" | "lg";

export type RadiusStyleId = "sharp" | "default" | "rounded";

export type DensityId = "compact" | "comfortable" | "spacious";

export type SurfaceTintId = "tinted" | "neutral";

export interface AppearancePreferences {
  palette: ColorPaletteId;
  custom_color: string | null;
  surface_tint: SurfaceTintId;
  font_family: FontFamilyId;
  font_scale: FontScaleId;
  radius: RadiusStyleId;
  density: DensityId;
}

export type TaskStatus =
  | "backlog"
  | "todo"
  | "in_progress"
  | "in_review"
  | "done";

export type TaskPriority = "low" | "medium" | "high" | "urgent";

export type GroupRole = "owner" | "admin" | "member" | "viewer";

export interface LegalStatus {
  accepted: boolean;
  terms_version: string | null;
  privacy_version: string | null;
  accepted_at: string | null;
  current_terms_version: string;
  current_privacy_version: string;
  current_cookies_version: string;
  current_data_protection_version: string;
  effective_date: string;
  min_age: number;
}

export interface UserConsentRecord {
  id: number;
  document_type: "terms_of_service" | "privacy_notice" | "age_confirmation" | string;
  document_version: string;
  action: "accepted" | "acknowledged" | string;
  source: string;
  locale: Locale | string;
  created_at: string | null;
}

export interface StorageConsentPreferences {
  version: string;
  necessary: true;
  preferences: boolean;
  gpcDetected: boolean;
  updatedAt: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  locale: Locale;
  theme: ThemeMode;
  preferences?: AppearancePreferences;
  photo: string | null;
  is_admin?: boolean;
  suspended_at?: string | null;
  has_password?: boolean;
  social_accounts?: SocialAccountInfo[];
  legal?: LegalStatus;
  role?: GroupRole;
  joined_at?: string;
  created_at?: string;
}

export interface Label {
  id: number;
  group_id: number | null;
  name: string;
  color: string;
}

export interface GroupSummary {
  id: number;
  name: string;
  slug: string;
  key: string;
  description: string | null;
  color: string;
  icon: string;
  owner_id: number;
  is_archived: boolean;
  my_role?: GroupRole;
  members_count?: number;
  tasks_count?: number;
  done_tasks_count?: number;
  open_tasks_count?: number;
  owner?: User;
  members?: User[];
  labels?: Label[];
  invitations?: GroupInvitation[];
  created_at?: string;
  updated_at?: string;
}

export interface GroupInvitation {
  id: number;
  group_id: number;
  email: string;
  role: Exclude<GroupRole, "owner">;
  token: string;
  status: "pending" | "accepted" | "declined" | "revoked";
  expires_at: string | null;
  created_at: string;
  group?: GroupSummary;
  inviter?: User;
}

export interface TaskSubtask {
  id: number;
  task_id: number;
  title: string;
  completed: boolean;
  position: number;
  assignee_id: number | null;
}

export interface TaskComment {
  id: number;
  task_id: number;
  user_id: number;
  body: string;
  user: Pick<User, "id" | "name" | "email" | "photo"> | null;
  created_at: string;
  updated_at: string;
}

export interface TaskActivity {
  id: number;
  task_id?: number;
  task_name?: string;
  action: string;
  meta: Record<string, unknown>;
  user: Pick<User, "id" | "name" | "photo"> | null;
  created_at: string;
}

export interface Task {
  id: number;
  code: string;
  user_id: number;
  group_id: number | null;
  assignee_id: number | null;
  name: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  position: number;
  task_number: number | null;
  completed: boolean;
  completed_at: string | null;
  due_date: string | null;
  start_date: string | null;
  estimated_minutes: number | null;
  subtasks_count: number;
  completed_subtasks_count: number;
  comments_count: number;
  creator?: User | null;
  assignee?: User | null;
  group?: Pick<GroupSummary, "id" | "name" | "slug" | "key" | "color" | "icon"> | null;
  labels?: Label[];
  subtasks?: TaskSubtask[];
  comments?: TaskComment[];
  activities?: TaskActivity[];
  created_at: string;
  updated_at: string;
}

export interface DashboardPayload {
  user: User;
  stats: {
    total: number;
    completed: number;
    in_progress: number;
    due_soon: number;
    overdue: number;
    pending: number;
    completion_rate: number;
  };
  status_breakdown: Record<TaskStatus, number>;
  priority_breakdown: Record<TaskPriority, number>;
  assigned_to_me: Task[];
  overdue_tasks: Task[];
  recent_tasks: Task[];
  groups: GroupSummary[];
  pending_invitations: GroupInvitation[];
  recent_activity: TaskActivity[];
}

export interface PublicAppStatus {
  maintenance_mode: { enabled: boolean; message: string };
  public_signups: { enabled: boolean };
  announcement_banner: { enabled: boolean; severity: "info" | "warning" | "critical"; text: string };
  task_limits: { max_tasks_per_user: number; max_groups_per_user: number };
  feature_flags: {
    kanban_view: boolean;
    calendar_view: boolean;
    group_invitations: boolean;
    public_oauth_google: boolean;
    public_oauth_github: boolean;
  };
  allow_github_admin_login: boolean;
  oauth_configured?: { google: boolean; github: boolean };
}
