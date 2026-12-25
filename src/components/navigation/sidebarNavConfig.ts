import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import TrendingDownOutlinedIcon from '@mui/icons-material/TrendingDownOutlined';
import GridOnOutlinedIcon from '@mui/icons-material/GridOnOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import BookmarkOutlinedIcon from '@mui/icons-material/BookmarkOutlined';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import MenuIcon from '@mui/icons-material/Menu';
import { ROUTES, PERMISSIONS } from '../../utils/constants';
import type { SvgIconComponent } from '@mui/icons-material';
import InsightsIcon from '@mui/icons-material/Insights';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';

export const DRAWER_WIDTH = 240;

export type SidebarNavItem = {
    key: string;
    label: string;
    route: string;
    permission?: string | string[];
    Icon: SvgIconComponent;
    bottomNav?: boolean;
};

export const sidebarNavItems: SidebarNavItem[] = [
    { key: 'dashboard', label: 'Dashboard', route: ROUTES.DASHBOARD, Icon: GridViewOutlinedIcon, bottomNav: true },
    { key: 'expenses', label: 'Expenses', route: ROUTES.EXPENSE.LIST, permission: PERMISSIONS.EXPENSE.LIST, Icon: TrendingDownOutlinedIcon, bottomNav: true },
    { key: 'plots', label: 'Plots', route: ROUTES.PLOT.LIST, permission: PERMISSIONS.PLOT.LIST, Icon: GridOnOutlinedIcon, bottomNav: true },
    { key: 'plc', label: 'PLC', route: ROUTES.PLC.LIST, permission: PERMISSIONS.PLC.LIST, Icon: WorkspacePremiumIcon },
    { key: 'customers', label: 'Customers', route: ROUTES.CUSTOMER.LIST, permission: PERMISSIONS.CUSTOMER.LIST, Icon: BadgeOutlinedIcon, bottomNav: true },
    { key: 'tokens', label: 'Tokens', route: ROUTES.TOKEN.LIST, permission: PERMISSIONS.TOKEN.LIST, Icon: ConfirmationNumberOutlinedIcon, bottomNav: true },
    { key: 'bookings', label: 'Bookings', route: ROUTES.BOOKING.LIST, permission: PERMISSIONS.BOOKING.LIST, Icon: BookmarkOutlinedIcon, bottomNav: true },
    { key: 'reports', label: 'Reports', route: ROUTES.REPORTS.REPORT, Icon: InsightsIcon, bottomNav: false, permission: [PERMISSIONS.REPORT.RECOVERY, PERMISSIONS.REPORT.COLLECTION] },
    { key: 'users', label: 'Users', route: ROUTES.USER.LIST, Icon: AccountCircleIcon, bottomNav: false, permission: PERMISSIONS.USER.LIST },
];

export const bottomNavMenuItem = {
    key: 'menu',
    label: 'Menu',
    Icon: MenuIcon,
};

export function getVisibleNavItems(items: SidebarNavItem[] = sidebarNavItems, hasPermission: (p?: string) => boolean) {
    return items.filter((item) => !item.permission || hasPermission(item.permission));
}

export function getBottomNavItems(hasPermission: (p?: string) => boolean) {
    const visible = getVisibleNavItems(sidebarNavItems, hasPermission);
    return visible.filter((item) => item.bottomNav);
}
