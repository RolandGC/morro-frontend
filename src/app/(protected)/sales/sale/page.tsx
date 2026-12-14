'use client';

import { Button } from "@/components/ui/button";
import { SaleDataTable } from "@/modules/sales/sale/components/SaleDataTable";
import { useRouter } from "next/navigation";
import { getColumns } from "./columns";
import { useEffect, useState } from "react";
import { saleService } from "@/modules/sales/sale/services/sale.service";
import { Sale, SaleQueryParams } from "@/modules/sales/sale/types/sale.types";
import { PaginationMeta } from "@/types/types";
import { Spinner } from "@/components/Spinner";
import TicketFormModal from "@/modules/sales/sale/components/TicketFormModal";
import { useReceiptStore } from "@/modules/sales/sale/store/ticket.store";
import { getSelectedCompanyId } from "@/modules/reports/utils/company";
import { useSaleStore } from "@/modules/sales/sale/store/sale.store";

export default function SalePage() {
    const router = useRouter();
    const [data, setData] = useState<Sale[]>([])
    const [pages, setPages] = useState<PaginationMeta | null>(null);
    const [loading, setLoading] = useState(true);
    const [filterLoading, setFilterLoading] = useState(false);
    const [ticketOpen, setTicketOpen] = useState(false);
    const { open, saleId, close } = useReceiptStore();

    const [saleFilter, setSaleFilter] = useState<SaleQueryParams>({
        page: 1,
        limit: 10,
        //status: sale_status,
    });

    const handleFilter = <K extends keyof SaleQueryParams>(
        key: K,
        value: SaleQueryParams[K]
    ) => {
        setSaleFilter((prev) => ({
            ...prev,
            [key]: value,
        }));
    };
    const fetchData = async () => {
        const isInitial = loading;

        try {
            const companyId = getSelectedCompanyId();

            if (!companyId) {
                setData([]);
                setPages(null);
                return;
            }

            if (isInitial) {
                setLoading(true);
            } else {
                setFilterLoading(true);
            }
            const response = await saleService.getAll({
                ...saleFilter,
                company_id: companyId,
            })
            if (response.status === 200) {
                setData(response.data.data)
                setPages(response.data.meta)
            } else {
                console.error("Error fetching purchases:", response.statusText);
            }
        } catch (error) {
            console.error("Error fetching purchases:", error);
        } finally {
            if (isInitial) {
                setLoading(false);
            } else {
                setFilterLoading(false);
            }
        }
    }

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchData();
        }, 350);

        return () => clearTimeout(timer);
    }, [
        saleFilter?.date_to,
        saleFilter?.page,
        saleFilter?.limit,
        saleFilter?.customer_id,
        saleFilter?.status,
    ])

    if (loading) {
        return (
            <div className="container mx-auto py-4 px-2">
                <Spinner />
            </div>
        );
    }
    return (
        <div className="container mx-auto py-4 px-4">
            <div className="flex justify-between">
                <h1 className="text-2xl font-bold">Ventas</h1>
                <Button
                    onClick={() => {
                        useSaleStore.getState().startNew();
                        router.push("/sales/sale/add");
                    }}
                    className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
                >
                    Nueva Venta
                </Button>
            </div>
            <SaleDataTable
                columns={getColumns({ fetchData })}
                data={data}
                filter={saleFilter}
                handleFilter={handleFilter}
                totalPages={pages?.totalPages ?? 1}
                totalRecords={pages?.total ?? 0}
            />

            <TicketFormModal
                open={open}
                onOpenChange={(next) => {
                    if (!next) {
                        close();
                    }
                }}
                saleId={saleId ?? undefined}
                onSuccess={() => {
                    // Solo actualizamos el listado.
                    // NO cerramos el modal.
                    void fetchData();
                }}
                onClosed={() => {
                    close();
                }}
            />
        </div>
    );
}