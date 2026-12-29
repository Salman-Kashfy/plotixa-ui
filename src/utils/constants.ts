export enum ERROR_CODES {
    NOT_ALLOWED = 'NOT_ALLOWED',
    UNAUTHENTICATED = 'UNAUTHENTICATED',
}

export enum OTP_CHANNEL {
    EMAIL = 'EMAIL',
    PHONE = 'PHONE'
}

export const constants = {
    PER_PAGE: 10,
    LOCAL_STORAGE_TOKEN: 'AUTH_ACCESS_TOKEN',
    LOCAL_STORAGE_ADMIN: 'ADMIN_DATA',
    LOCAL_STORAGE_PERMISSIONS: 'USER_PERMISSIONS',
    DARK_MODE: 'DARK_MODE',
    DOC_SIDEBAR: 'DOC_SIDEBAR',
    APP_URL: import.meta.env.VITE_APP_URL,
    BASE_URL: import.meta.env.VITE_BASE_URL,
    API_URL: import.meta.env.VITE_BASE_URL,
    GRAPHQL_SERVER: import.meta.env.VITE_BASE_URL + '/graphql',
    FAKE_RESPONSE: import.meta.env.VITE_FAKE_RESPONSE === 'true',
    PROJECT_UUID: 'PROJECT_UUID',
};

export const apiUrl = {
    adminLogin: '/auth/login',
    refreshToken: '/auth/refresh-token',
    logout: '/auth/logout',
    userPermissions: '/auth/user-permissions',
    projects: '/projects',
    uploadImage: '/upload-image',
    deleteFile: '/delete-file',
    createOtp: '/create-otp',
    verifyOtp: '/verify-otp',
    resetPassword: '/reset-password',
    invite: '/invite',
    validateInvite: '/validate-invite',
    dashboardStats: '/dashboardStats',
    expenses: '/expenses',
    expenseTypes: '/expense-types',
    plc: '/plc',
    subscriptions: '/subscriptions',
    settings: '/settings',
    plots: '/plots',
    blocks: '/blocks',
    plotBlocks: '/plot-blocks',
    categories: '/categories',
    customers: '/customers',
    users: '/users',
    roles: '/roles',
    tokens: '/tokens',
    bookings: '/bookings',
    installments: '/installments',
    payments: '/payments',
    search: '/payments/search',
    recovery: '/reports/recovery',
    collection: '/reports/collection',
}

export const ROUTES = {
    DASHBOARD: '/dashboard',
    SETTINGS: '/settings',
    FORBIDDEN: '/access-forbidden',
    AUTH: {
        LOGIN: '/',
        FORGOT_PASSWORD: '/forgot-password',
        INVITATION: '/invitation/:inviteLink',
    },
    EXPENSE: {
        LIST: '/expenses',
        CREATE: '/expense/create',
        EDIT: ((id = null) => '/expense/'+(id || ':id')+'/edit'),
        VIEW: ((id = null) => '/expense/'+(id || ':id')),
    },
    EXPENSE_TYPE: {
        LIST: '/expense-types',
    },
    PLC: {
        LIST: '/plc',
    },
    PLOT: {
        LIST: '/plots',
        CREATE: '/plot/create',
        EDIT: ((id = null) => '/plot/' + (id || ':id') + '/edit'),
    },
    BLOCK: {
        LIST: '/plot-blocks',
    },
    CATEGORY: {
        LIST: '/plot-categories',
    },
    CUSTOMER: {
        LIST: '/customers',
        CREATE: '/customer/create',
        EDIT: ((uuid: string | null = null) => '/customer/' + (uuid || ':uuid') + '/edit'),
        VIEW: ((uuid: string | null = null) => '/customer/' + (uuid || ':uuid')),
    },
    TOKEN: {
        LIST: '/tokens',
    },
    BOOKING: {
        LIST: '/bookings',
        CREATE: '/booking/create',
        EDIT: ((id = null) => '/booking/' + (id || ':id') + '/edit'),
        VIEW: ((uuid: string | null = null, customerUuid: string | null = null) => '/customer/' + (customerUuid || ':customerUuid')+ '?tab=bookings&bookingUuid=' + (uuid || ':uuid')),
    },
    REPORTS: {
        REPORT: '/reports',
        RECOVERY: '/reports/recovery',
        COLLECTION: '/reports/collection'
    },
    PAYMENT: {
        VIEW: ((invoiceNo: string | null = null, customerUuid: string | null = null) => '/customer/' + (customerUuid || ':customerUuid')+ '?tab=payments&invoiceNo=' + (invoiceNo || ':invoiceNo')),
    },
    SUBSCRIPTION: {
        VIEW: '/subscription',
        BILLING: '/billing',
        PENDING_PAYMENTS: '/pending-payments',
    },
    USER: {
        LIST: '/users',
        CREATE: '/users/create',
        EDIT: ((id = null) => '/user/' + (id || ':id') + '/edit'),
        VIEW: ((id = null) => '/user/' + (id || ':id')),
    }
}

export const PERMISSIONS = {
    DEVELOPER: {
        LIST: 'developer:view',
        UPSERT: 'developer:upsert',
    },
    PROJECT: {
        LIST: 'project:view',
        UPSERT: 'project:upsert',
    },
    BLOCK: {
        LIST: 'block:view',
        UPSERT: 'block:upsert',
        DELETE: 'block:delete',
    },
    CATEGORY: {
        LIST: 'category:view',
        UPSERT: 'category:upsert',
        DELETE: 'category:delete',
    },
    PLC: {
        LIST: 'plc:view',
        UPSERT: 'plc:upsert',
        DELETE: 'plc:delete',
    },
    PLOT: {
        LIST: 'plot:view',
        CREATE: 'plot:create',
        UPDATE: 'plot:update',
        DELETE: 'plot:delete',
    },
    CUSTOMER: {
        LIST: 'customer:view',
        CREATE: 'customer:upsert',
        UPDATE: 'customer:upsert',
        DELETE: 'customer:delete',
    },
    TOKEN: {
        LIST: 'token:view',
        UPSERT: 'token:upsert',
    },
    BOOKING: {
        LIST: 'booking:view',
        UPSERT: 'booking:upsert',
        DELETE: 'booking:delete',
    },
    INSTALLMENT: {
        PAY: 'installment:pay',
    },
    PAYMENT: {
        LIST: 'payment:view',
    },
    EXPENSE_TYPE: {
        LIST: 'expense_type:view',
        UPSERT: 'expense_type:upsert',
        DELETE: 'expense_type:delete',
    },
    EXPENSE: {
        LIST: 'expense:view',
        UPSERT: 'expense:upsert',
        DELETE: 'expense:delete',
    },
    USER: {
        LIST: 'user:view',
        UPSERT: 'user:upsert',
    },
    REPORT: {
        RECOVERY: 'reports:recovery',
        COLLECTION: 'reports:collection',
    },
    SETTINGS: {
        LIST: 'settings:view',
        UPSERT: 'settings:upsert',
    },
    SUBSCRIPTION: {
        VIEW: 'subscription:view',
        PAY: 'subscription:pay',
        PENDING_PAYMENT: 'subscription:pending_payment'
    }
};

export const emptyMutationResponse = {
    data: null,
    status: false,
    message: null
}

export enum PLOT_STATUS {
    ACTIVE = 'ACTIVE',
    RESERVED = 'RESERVED',
    BOOKED = 'BOOKED',
    SOLD = 'SOLD',
}

export enum USER_STATUS {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
}

export const TENURE_OPTIONS = [
    { label: '6 Months',  value: 6  },
    { label: '1 Year',    value: 12 },
    { label: '2 Years',   value: 24 },
    { label: '3 Years',   value: 36 },
    { label: '4 Years',   value: 48 },
    { label: '5 Years',   value: 60 },
];

export const PLOT_STATUS_COLOR: Record<PLOT_STATUS, 'success' | 'warning' | 'info' | 'error'> = {
    [PLOT_STATUS.ACTIVE]: 'success',
    [PLOT_STATUS.RESERVED]: 'warning',
    [PLOT_STATUS.BOOKED]: 'info',
    [PLOT_STATUS.SOLD]: 'error',
};

export enum TOKEN_STATUS {
    ACTIVE = 'ACTIVE',
    EXPIRED = 'EXPIRED',
    CONVERTED = 'CONVERTED',
    REFUNDED = 'REFUNDED',
}

export const TOKEN_STATUS_COLOR: Record<TOKEN_STATUS, 'success' | 'error' | 'warning'> = {
    [TOKEN_STATUS.ACTIVE]: 'success',
    [TOKEN_STATUS.EXPIRED]: 'error',
    [TOKEN_STATUS.CONVERTED]: 'warning',
    [TOKEN_STATUS.REFUNDED]: 'warning',
};

export type TypeColor = 'default' | 'warning' | 'info' | 'secondary' | 'success';

export const INSTALLMENT_TYPE: Record<string, { label: string; color: TypeColor }> = {
    'monthly': { label: 'Monthly', color: 'default' },
    'monthly+quarterly': { label: 'Monthly + Quarterly', color: 'warning' },
    'monthly+allocation': { label: 'Monthly + Allocation', color: 'info' },
    'monthly+confirmation': { label: 'Monthly + Confirmation', color: 'secondary' },
    'monthly+startOfWork': { label: 'Monthly + Start of Work', color: 'success' },
};

export enum BillingCycle {
    MONTHLY = 'MONTHLY',
    QUARTERLY = 'QUARTERLY',
    ANNUALLY = 'ANNUALLY',
}

export const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
    [BillingCycle.MONTHLY]: 'Monthly',
    [BillingCycle.QUARTERLY]: 'Quarterly',
    [BillingCycle.ANNUALLY]: 'Annually',
};

export const CYCLE_ORDER: Record<string, number> = {
    [BillingCycle.MONTHLY]: 1,
    [BillingCycle.QUARTERLY]: 2,
    [BillingCycle.ANNUALLY]: 3,
};