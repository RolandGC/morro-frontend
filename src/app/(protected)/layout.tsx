// app/(protected)/layout.tsx
"use client";

import { AppBreadcrumb } from "@/components/app-breadcrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { AuthProvider } from "@/components/auth-provider";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { CashSessionGuard } from "@/modules/finances/cashbox/components/CashSessionGuard";
import {
    SidebarInset,
    SidebarProvider,
    SidebarTrigger,
} from "@/components/ui/sidebar";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { NavUser } from "@/components/nav-user";

export default function ProtectedLayout({
    children,
}: {
    children: React.ReactNode;
}) {

      const { user } = useAuthStore()
    
    return (
        <AuthProvider>
            <CashSessionGuard />
            <SidebarProvider>
                <AppSidebar />

                <SidebarInset>
                    <header className="sticky top-0 z-50 flex h-16 shrink-0 items-center gap-2 border-b border-border/70 bg-background/80 backdrop-blur-md transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
                        <div className="flex items-center justify-between w-full">
                            <div className="flex items-center gap-2 px-4">
                                <SidebarTrigger className="-ml-1" />
                                <Separator
                                    orientation="vertical"
                                    className="mr-2 data-vertical:h-4 data-vertical:self-auto"
                                />
                                <AppBreadcrumb />
                            </div>
                            {/* <div className="flex">
                                <NavUser user={user} />
                            </div> */}
                        </div>
                    </header>
                    {children}
                </SidebarInset>
            </SidebarProvider>
        </AuthProvider>
    );
}