export type BackupTrigger = "automatic" | "manual";

export type BackupStatus =
  | "pending"
  | "running"
  | "success"
  | "partial"
  | "failed";

export type BackupLocalStatus = "pending" | "success" | "failed";

export type BackupRemoteStatus =
  | "pending"
  | "skipped"
  | "success"
  | "failed";

export interface BackupJob {
  id: string;
  trigger_type: BackupTrigger;
  requested_by: string | null;
  requested_by_name: string;
  status: BackupStatus;
  local_status: BackupLocalStatus;
  remote_status: BackupRemoteStatus;
  file_name: string | null;
  size_bytes: number | null;
  error: string | null;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BackupQueryParams {
  page?: number;
  limit?: number;
  status?: BackupStatus;
}
