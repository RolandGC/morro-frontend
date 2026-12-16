import { Company } from "@/modules/core/companies/types/company.type";
import { User } from "@/modules/core/user/types/user.types";
import { Warehouse } from "@/modules/core/warehouses/types/warehouse.types";
import { Currency } from "@/modules/finances/currency/types/currency.types";

export interface Supplier{
    
    id: string;
    name: string;
    ruc: string;
    phone: string;
    email: string;
    is_active?: boolean;
    company_id: string;
    warehouse_id: string;
    supplier_id: string;
    currency_id: string;
    exchange_rate: string;
    created_by: string;
    status: string;
    reference_doc: string;
    total: string;
    total_base: string;
    purchase_date: string;
    created_at: string;
    updated_at: string;
    series: string;
    number: number;
    purchase_series_id: string;

    suppliers: Supplier;
    companies: Company;
    warehouses: Warehouse;
    currencies: Currency;
    users: User;
}


export interface SupplierQueryParams {
    page?: number; // default: 1
    limit?: number; // default: 20
    name?: string;
    company_id?: string;
    ruc?: string;
    phone?: string;
    email?: string;
    is_active?: boolean;
}