"use client";

import { StepIndicator } from "@/components/StepIndicador";
import { FormProvider } from "react-hook-form";
import { Loader2, Monitor } from "lucide-react";
import { useSaleForm } from "@/modules/sales/sale/hooks/useSaleForm";
import { Button } from "@/components/ui/button";
import { openCustomerDisplay } from "@/modules/sales/sale/services/customerDisplay.service";
import { useCustomerDisplayPublisher } from "@/modules/sales/sale/hooks/useCustomerDisplayPublisher";
import { useCashSessionStore } from "@/modules/finances/cashbox/store/cashSession.store";
import { cash_session_status } from "@/types/types";

function CustomerDisplayPublisher() {
    useCustomerDisplayPublisher();
    return null;
}

export default function SaleNewLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const form = useSaleForm();
    const session = useCashSessionStore((state) => state.session);
    const checking = useCashSessionStore((state) => state.checking);
    const requestOpen = useCashSessionStore((state) => state.requestOpen);
    const hasOpenSession = session?.status === cash_session_status.open;

    const steps = [
        {
            id: "productos",
            label: "Productos",
            href: "/sales/sale/add",
        },
        /* {
            id: "cliente",
            label: "Cliente",
            href: "/sales/sale/add/customer",
        }, */
        {
            id: "pago",
            label: "Pago",
            href: "/sales/sale/add/payments",
        },
    ];

    if (!hasOpenSession) {
        return (
            <FormProvider {...form}>
                <div className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center gap-4 px-4 text-center">
                    {checking ? (
                        <>
                            <Loader2 className="size-6 animate-spin text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                                Verificando la sesión de caja...
                            </p>
                        </>
                    ) : (
                        <>
                            <h2 className="text-xl font-semibold">
                                Debes abrir tu caja para vender
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                La venta y sus pagos deben quedar vinculados a una
                                sesión de caja abierta.
                            </p>
                            <Button onClick={() => void requestOpen()}>
                                Abrir caja
                            </Button>
                        </>
                    )}
                </div>
            </FormProvider>
        );
    }

    return (
        <FormProvider {...form}>
            <CustomerDisplayPublisher />
            <div className="mx-auto w-full max-w-[1600px] px-4 py-2 lg:px-6">
                <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                        <StepIndicator steps={steps} />
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="shrink-0"
                        onClick={() => {
                            void openCustomerDisplay({ force: true });
                        }}
                    >
                        <Monitor />
                        <span className="hidden sm:inline">
                            Abrir pantalla cliente
                        </span>
                        <span className="sr-only sm:hidden">
                            Abrir pantalla cliente
                        </span>
                    </Button>
                </div>

                <div className="mt-4">
                    {children}
                </div>
            </div>
        </FormProvider>
    );
}
