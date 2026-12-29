export enum Roles {
    SUPER_ADMIN = 'SUPER_ADMIN',
    ADMIN = 'ADMIN',
    RECOVERY_OFFICER = 'RECOVERY_OFFICER',
    MANAGER = 'MANAGER',
    SALES = 'SALES',
    ACCOUNTANT = 'ACCOUNTANT',
}

export const RolesLabel: Record<Roles, string> = {
    [Roles.SUPER_ADMIN]: 'Super Admin',
    [Roles.ADMIN]: 'Admin',
    [Roles.RECOVERY_OFFICER]: 'Recovery Officer',
    [Roles.MANAGER]: 'Manager',
    [Roles.SALES]: 'Sales',
    [Roles.ACCOUNTANT]: 'Accountant',
};

export enum SubscriptionStatus {
    PENDING = 'PENDING',
    TRIAL = 'TRIAL',
    ACTIVE = 'ACTIVE',
    PAST_DUE = 'PAST_DUE',
    EXPIRED = 'EXPIRED',
    CANCELLED = 'CANCELLED',
}