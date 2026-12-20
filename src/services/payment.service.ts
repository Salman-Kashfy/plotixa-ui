import { apiUrl, constants } from '../utils/constants';
import { GET, POST } from './api.service.wrapper';
export enum PaymentType {
    token = 'token',
    booking = 'booking',
    installment = 'installment',
    allocation = 'allocation',
    confirmation = 'confirmation',
    start_of_work = 'start_of_work',
    possession = 'possession',
}

export const PaymentTypeLabel: Record<PaymentType, string> = {
    [PaymentType.token]: 'Token',
    [PaymentType.booking]: 'Booking',
    [PaymentType.installment]: 'Installment',
    [PaymentType.allocation]: 'Allocation',
    [PaymentType.confirmation]: 'Confirmation',
    [PaymentType.start_of_work]: 'Start of Work',
    [PaymentType.possession]: 'Possession',
};

export enum PossessionStatus {
    installments = 'installments',
    post_installments = 'post_installments',
    paid = 'paid',
}

export const PossessionStatusLabel: Record<PossessionStatus, string> = {
    [PossessionStatus.installments]: 'Installments',
    [PossessionStatus.post_installments]: 'After Installments',
    [PossessionStatus.paid]: 'Paid',
};

export enum PaymentMethod {
    cash = 'cash',
    online = 'online',
    cheque = 'cheque',
}

export const PaymentMethodLabel: Record<PaymentMethod, string> = {
    [PaymentMethod.cash]: 'Cash',
    [PaymentMethod.online]: 'Online',
    [PaymentMethod.cheque]: 'Cheque',
};

export type Payment = {
    uuid: string;
    type: PaymentType;
    invoiceNumber: number;
    status: string;
    amount: string;
    paymentMethod: PaymentMethod;
    isFirstHalf?: boolean;
    transactionNo?: string | null;
    chequeNo?: string | null;
    customerId?: number;
    installmentNumber?: number;
    createdAt: string;
    updatedAt: string;
    plot?: {
        uuid: string;
        plotNo: number;
    };
    customer?: {
        uuid: string;
        firstName: string;
        lastName: string;
    };
};

export type PaymentPagination = {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
};

export type PaymentListResponse = {
    list: Payment[];
    pagination: PaymentPagination;
};

export const GetPayments = async (
    { page = 1, perPage = constants.PER_PAGE },
    projectUuid: string,
    filters: { startDate?: string; endDate?: string; customerUuid?: string } = {},
): Promise<PaymentListResponse> => {
    const response: any = await GET(apiUrl.payments, {
        projectUuid,
        page,
        perPage,
        ...filters,
    });

    return response?.status && response.data
        ? response.data
        : {
            list: [],
            pagination: { page, perPage, total: 0, totalPages: 0 },
        };
};

export const GetPayment = async (uuid: string, projectUuid: string): Promise<Payment> => {
    const response: any = await GET(`${apiUrl.payments}/${encodeURIComponent(uuid)}`, { projectUuid });
    return response?.status && response.data ? response.data : ({} as Payment);
};

export type PayInstallmentPayload = {
    projectUuid: string;
    installmentUuid: string;
    payFull?: boolean;
    amount?: string;
    paymentMethod: PaymentMethod;
    transactionNo?: string;
    chequeNo?: string;
    isFirstHalf?: boolean;
};
export const PayInstallment = async (data: PayInstallmentPayload) => {
    const response: any = await POST(`${apiUrl.installments}/pay`, data);
    return response || { status: false, message: 'Unable to process payment.' };
};

export type SearchInvoicePayload = {
    projectUuid: string;
    search: string;
};

export const SearchInvoice = async (data: SearchInvoicePayload) => {
    const response: any = await GET(`${apiUrl.search}`, data);
    return response || { status: false, message: 'Unable to fetch invoice.' };
};
