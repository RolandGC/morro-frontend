"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import {
  Clock,
  CloudOff,
  DatabaseBackup,
  Download,
  HardDrive,
  RefreshCw,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { RequirePermission } from "@/components/RequirePermission";
import { SectionCard } from "@/components/section-card";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useProtectedRoute } from "@/hooks/useProtectedRoute";
import { showToast } from "@/hooks/useToast";
import { formatDateTime } from "@/hooks/dateFormat";
import { confirmAction } from "@/lib/swal";
import { cn } from "@/lib/utils";
import { backupService } from "@/modules/backups/services/backup.service";
import type {
  BackupJob,
  BackupLocalStatus,
  BackupRemoteStatus,
  BackupStatus,
} from "@/modules/backups/types/backup.types";
import type { PaginationMeta } from "@/types/types";

const PAGE_SIZE = 10;
const ACTIVE_STATUSES: BackupStatus[] = ["pending", "running"];

const STATUS_META: Record<
  BackupStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Pendiente",
    className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  },
  running: {
    label: "En ejecución",
    className: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-200",
  },
  success: {
    label: "Completado",
    className:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200",
  },
  partial: {
    label: "Parcial (revisar remoto)",
    className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  },
  failed: {
    label: "Falló",
    className: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-200",
  },
};

const LOCAL_STATUS_LABEL: Record<BackupLocalStatus, string> = {
  pending: "Pendiente",
  success: "Guardado",
  failed: "Falló",
};

const REMOTE_STATUS_LABEL: Record<BackupRemoteStatus, string> = {
  pending: "Pendiente",
  skipped: "No realizado",
  success: "Copiado",
  failed: "Falló",
};

function formatSize(bytes: number | null): string {
  if (bytes === null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(value >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const message = (error.response?.data as { message?: unknown } | undefined)
      ?.message;
    if (typeof message === "string") return message;
    if (Array.isArray(message)) return message.join(", ");
  }
  return fallback;
}

function StatusBadge({
  status,
  labels = STATUS_META,
}: {
  status: BackupStatus;
  labels?: Record<BackupStatus, { label: string; className: string }>;
}) {
  const meta = labels[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        meta.className
      )}
    >
      {meta.label}
    </span>
  );
}

function SubStatus({
  label,
  ok,
}: {
  label: string;
  ok: "success" | "pending" | "failed" | "skipped";
}) {
  return (
    <span
      className={cn(
        "text-xs font-medium",
        ok === "success" && "text-emerald-600 dark:text-emerald-400",
        ok === "pending" && "text-muted-foreground",
        ok === "failed" && "text-red-600 dark:text-red-400",
        ok === "skipped" && "text-amber-600 dark:text-amber-400"
      )}
    >
      {label}
    </span>
  );
}

export default function BackupsPage() {
  const { isLoading: routeLoading } = useProtectedRoute("backups.read");

  const [jobs, setJobs] = useState<BackupJob[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const hasActiveJob = useMemo(
    () => jobs.some((job) => ACTIVE_STATUSES.includes(job.status)),
    [jobs]
  );

  const fetchJobs = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const response = await backupService.getAll({
          page,
          limit: PAGE_SIZE,
        });
        setJobs(response.data.data);
        setMeta(response.data.meta);
      } catch (error) {
        showToast(
          getErrorMessage(error, "No se pudieron cargar los backups"),
          "error"
        );
      } finally {
        if (silent) setRefreshing(false);
        else setLoading(false);
      }
    },
    [page]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchJobs();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchJobs]);

  useEffect(() => {
    if (!hasActiveJob) return;
    const timer = window.setInterval(() => {
      void fetchJobs(true);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [hasActiveJob, fetchJobs]);

  const handleCreate = async () => {
    if (creating || hasActiveJob) return;
    const result = await confirmAction(
      "Crear backup manual",
      "Se generará un backup cifrado de la base de datos y se copiará al equipo secundario. ¿Continuar?",
      "Sí, crear backup"
    );
    if (!result.isConfirmed) return;

    setCreating(true);
    try {
      await backupService.create();
      showToast(
        "Backup programado. El estado se actualizará automáticamente.",
        "success",
        4000
      );
      setPage(1);
      await fetchJobs();
    } catch (error) {
      showToast(
        getErrorMessage(error, "No se pudo programar el backup"),
        "error"
      );
    } finally {
      setCreating(false);
    }
  };

  const handleDownload = async (job: BackupJob) => {
    if (downloadingId || !job.file_name) return;
    setDownloadingId(job.id);
    try {
      const response = await backupService.download(job.id);
      const blob = response.data;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = job.file_name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Backup cifrado descargado", "success");
    } catch (error) {
      const message =
        isAxiosError(error) && error.code === "ECONNABORTED"
          ? "La descarga tardó demasiado. Intenta nuevamente."
          : getErrorMessage(error, "No se pudo descargar el backup");
      showToast(message, "error");
    } finally {
      setDownloadingId(null);
    }
  };

  const totalPages = meta?.totalPages ?? 1;
  const total = meta?.total ?? 0;

  if (routeLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-4 px-4 py-4">
      <PageHeader
        title="Backups"
        description="Respaldos cifrados de la base de datos en el VPS."
        icon={DatabaseBackup}
        actions={
          <RequirePermission permission="backups.create">
            <Button
              onClick={() => void handleCreate()}
              disabled={creating || hasActiveJob}
            >
              <DatabaseBackup className="size-4" />
              {creating ? "Programando..." : "Crear backup ahora"}
            </Button>
          </RequirePermission>
        }
      />

      <div className="grid gap-3 md:grid-cols-3">
        <SectionCard
          title="Frecuencia automática"
          icon={Clock}
          bodyClassName="p-4"
        >
          <p className="text-sm text-muted-foreground">
            Todos los días a las <strong>03:30</strong> hora de Lima. Si el
            servidor estaba apagado, se ejecuta al volver a iniciar.
          </p>
        </SectionCard>
        <SectionCard
          title="Almacenamiento local"
          icon={HardDrive}
          bodyClassName="p-4"
        >
          <p className="text-sm text-muted-foreground">
            Copias cifradas en el VPS con retención automática de 7 días.
          </p>
        </SectionCard>
        <SectionCard
          title="Copia secundaria"
          icon={CloudOff}
          bodyClassName="p-4"
        >
          <p className="text-sm text-muted-foreground">
            No configurada actualmente. Si se habilita, se envía a un equipo
            on-premise mediante SSH, sin servicios de nube.
          </p>
        </SectionCard>
      </div>

      <SectionCard
        title="Historial de backups"
        description={`${total} registro${total === 1 ? "" : "s"}`}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchJobs(true)}
            disabled={refreshing || loading}
          >
            <RefreshCw
              className={cn("size-3.5", refreshing && "animate-spin")}
            />
            Actualizar
          </Button>
        }
        bodyClassName="p-0"
      >
        {loading ? (
          <div className="flex items-center justify-center py-10">
            <Spinner />
          </div>
        ) : jobs.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            Todavía no hay backups registrados.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Origen</TableHead>
                <TableHead>Solicitó</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Local</TableHead>
                <TableHead>Secundario</TableHead>
                <TableHead>Tamaño</TableHead>
                <TableHead>Detalle</TableHead>
                <TableHead>Descarga</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell>{formatDateTime(job.created_at)}</TableCell>
                  <TableCell>
                    {job.trigger_type === "automatic"
                      ? "Automático"
                      : "Manual"}
                  </TableCell>
                  <TableCell>{job.requested_by_name}</TableCell>
                  <TableCell>
                    <StatusBadge status={job.status} />
                  </TableCell>
                  <TableCell>
                    <SubStatus
                      label={LOCAL_STATUS_LABEL[job.local_status]}
                      ok={job.local_status}
                    />
                  </TableCell>
                  <TableCell>
                    <SubStatus
                      label={REMOTE_STATUS_LABEL[job.remote_status]}
                      ok={job.remote_status}
                    />
                  </TableCell>
                  <TableCell>{formatSize(job.size_bytes)}</TableCell>
                  <TableCell className="max-w-[320px] whitespace-normal">
                    {job.error ? (
                      <span
                        className="text-xs text-red-600 dark:text-red-400"
                        title={job.error}
                      >
                        {job.error}
                      </span>
                    ) : job.file_name ? (
                      <span
                        className="block truncate font-mono text-xs text-muted-foreground"
                        title={job.file_name}
                      >
                        {job.file_name}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {job.local_status === "success" && job.file_name ? (
                      <Button
                        variant="outline"
                        size="sm"
                        title="Descargar backup cifrado (.dump.gpg)"
                        disabled={Boolean(downloadingId)}
                        onClick={() => void handleDownload(job)}
                      >
                        <Download
                          className={cn(
                            "size-3.5",
                            downloadingId === job.id && "animate-pulse"
                          )}
                        />
                        {downloadingId === job.id
                          ? "Descargando..."
                          : "Descargar"}
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              Página {page} de {totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
              >
                Siguiente
              </Button>
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
