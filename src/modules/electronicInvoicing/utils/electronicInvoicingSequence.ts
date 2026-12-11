import { electronicInvoicingService } from "../services/electronicInvoicing.service";
import type { ElectronicDocument } from "../types/electronicInvoicing.types";

const BLOCKING_STATUSES = [
  "not_sent",
  "pending",
  "rejected",
  "contingency",
] as const;
const PAGE_SIZE = 100;

export async function findPreviousUnprocessedDocument(
  companyId: string,
  environment: string,
  series: string,
  number: number,
  ignoredIds: ReadonlySet<string> = new Set()
): Promise<ElectronicDocument | null> {
  const pendingDocuments: ElectronicDocument[] = [];

  for (const status of BLOCKING_STATUSES) {
    let page = 1;
    let totalPages = 1;

    do {
      const response = await electronicInvoicingService.getAll({
        page,
        limit: PAGE_SIZE,
        company_id: companyId,
        status,
      });

      if (response.status !== 200) {
        throw new Error("No se pudo verificar la secuencia de comprobantes");
      }

      pendingDocuments.push(...response.data.data);
      totalPages = response.data.meta.totalPages;
      page += 1;
    } while (page <= totalPages);
  }

  return (
    pendingDocuments
      .filter(
        (document) =>
          document.environment === environment &&
          document.series === series &&
          document.number < number &&
          !document.cancelled_at &&
          !ignoredIds.has(document.id)
      )
      .sort((left, right) => left.number - right.number)[0] ?? null
  );
}