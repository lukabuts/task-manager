export type AdminSection =
  | "overview"
  | "users"
  | "tasks"
  | "groups"
  | "controls"
  | "security"
  | "audit"
  | "system";

export const VALID_ADMIN_SECTIONS = new Set<string>([
  "users",
  "tasks",
  "groups",
  "controls",
  "security",
  "audit",
  "system",
]);

export interface AdminMePayload {
  admin: {
    id: number;
    name: string;
    email: string;
    photo: string | null;
    locale: string;
    is_admin?: boolean;
  };
  provider: "google" | "github";
  provider_subject: string;
  token_id: number | null;
}

export interface AdminSettings {
  maintenance_mode: { enabled: boolean; message: string };
  public_signups: { enabled: boolean };
  announcement_banner: { enabled: boolean; severity: "info" | "warning" | "critical"; text: string };
  task_limits: { max_tasks_per_user: number; max_groups_per_user: number };
  auth_controls: { allow_github_admin_login: boolean };
  feature_flags: {
    kanban_view: boolean;
    calendar_view: boolean;
    group_invitations: boolean;
    public_oauth_google: boolean;
    public_oauth_github: boolean;
  };
}

export interface AuditEntry {
  id: number;
  actor_email: string;
  action: string;
  target_type: string;
  target_id: string | null;
  severity: "info" | "warning" | "critical";
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string | null;
}

export interface AdminOverviewData {
  kpis: {
    total_users: number;
    active_users: number;
    suspended_users: number;
    new_users_7d: number;
    oauth_users: number;
    total_groups: number;
    active_groups: number;
    archived_groups: number;
    total_tasks: number;
    completed_tasks: number;
    in_progress_tasks: number;
    overdue_tasks: number;
    completion_rate: number;
    total_comments: number;
    total_subtasks: number;
    pending_invitations: number;
    active_sessions: number;
    auth_denials_24h: number;
  };
  series_14d: Array<{
    date: string;
    label: string;
    tasks_created: number;
    tasks_completed: number;
    users_joined: number;
  }>;
  status_breakdown: Record<string, number>;
  priority_breakdown: Record<string, number>;
  top_groups: Array<{
    id: number;
    name: string;
    key: string;
    color: string;
    is_archived: boolean;
    owner_name: string | null;
    members_count: number;
    tasks_count: number;
    done_tasks_count: number;
  }>;
  settings: AdminSettings;
  recent_audit: AuditEntry[];
}

export function fmtRelative(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const sec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (sec < 60) return "Just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.floor(hr / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const STATUS_LABELS: Record<string, string> = {
  backlog: "Backlog",
  todo: "Todo",
  in_progress: "In Progress",
  in_review: "In Review",
  done: "Done",
};

export const PRIORITY_LABELS: Record<string, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
};
