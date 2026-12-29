import { useNavigate } from 'react-router';
import { Logout, EmptyLocalStorage } from '../services/auth/auth.service';
import { AdminContext } from '../hooks/AdminContext';
import MuiAppBar from '@mui/material/AppBar';
import {
    Paper,
    Divider,
    Toolbar,
    IconButton,
    ListItemIcon,
    Typography,
    Box,
    Menu,
    Tooltip,
    Avatar,
    MenuItem,
    Select,
    FormControl,
    InputLabel,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { useContext, useEffect, useMemo, useState } from 'react';
import PowerSettingsNewOutlinedIcon from '@mui/icons-material/PowerSettingsNewOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { styled } from '@mui/material/styles';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import { constants, ROUTES } from '../utils/constants';
import { DRAWER_WIDTH } from './Sidebar';
import { GlobalSearch } from './GlobalSearch';
import { hasPermission } from '../utils/permissions';
import { PERMISSIONS } from '../utils/constants';
import { Roles, RolesLabel } from '../common/enums'

interface AppBarProps {
    open?: boolean;
}

const AppBar = styled(MuiAppBar, {
    shouldForwardProp: (prop) => prop !== 'open' && prop !== 'isMobile',
})<AppBarProps & { isMobile?: boolean }>(({ theme, open, isMobile }) => ({
    zIndex: theme.zIndex.drawer + 1,
    transition: theme.transitions.create(['width', 'margin'], {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.leavingScreen,
    }),
    ...(isMobile
        ? {
              marginLeft: 0,
              width: '100%',
          }
        : open
          ? {
                marginLeft: DRAWER_WIDTH,
                width: `calc(100% - ${DRAWER_WIDTH}px)`,
                transition: theme.transitions.create(['width', 'margin'], {
                    easing: theme.transitions.easing.sharp,
                    duration: theme.transitions.duration.enteringScreen,
                }),
            }
          : {
                marginLeft: `calc(${theme.spacing(8)} + 1px)`,
                width: `calc(100% - calc(${theme.spacing(8)} + 1px))`,
            }),
}));

type HeaderProps = {
    open: boolean;
    drawerWidth: number;
    handleDrawerOpen: () => void;
    isDarkMode: boolean;
    handleThemeChange: () => void;
    isMobile?: boolean;
};

const hasActiveSubscription = (project: any) =>
    Array.isArray(project?.subscription) &&
    project.subscription.some((sub: any) => String(sub?.status || '').toUpperCase() === 'ACTIVE');

function Header({
    open,
    handleDrawerOpen,
    isDarkMode,
    handleThemeChange,
    isMobile = false,
}: HeaderProps) {
    const adminContext = useContext(AdminContext) as any;
    const navigate = useNavigate();
    const [anchorElUser, setAnchorElUser] = useState<null | HTMLElement>(null);
    const projects = adminContext.projects || [];
    const activeProjects = useMemo(
        () => projects.filter(hasActiveSubscription),
        [projects],
    );
    const hasAnyActiveProject = activeProjects.length > 0;

    const initialProjectUuid =
        adminContext.projectUuid || adminContext.admin?.defaultProjectUuid || '';
    const [selectedProjectUuid, setSelectedProjectUuid] = useState<string>(initialProjectUuid);

    useEffect(() => {
        if (!hasAnyActiveProject) {
            if (selectedProjectUuid) setSelectedProjectUuid('');
            return;
        }
        const isCurrentActive = activeProjects.some((p: any) => p.uuid === selectedProjectUuid);
        if (!isCurrentActive) {
            setSelectedProjectUuid(activeProjects[0].uuid);
        }
    }, [activeProjects, hasAnyActiveProject, selectedProjectUuid]);

    const selectValue = useMemo(() => {
        const isValid = projects.some(
            (p: any) => p.uuid === selectedProjectUuid && hasActiveSubscription(p),
        );
        return isValid ? selectedProjectUuid : '';
    }, [projects, selectedProjectUuid]);

    const handleProjectChange = (uuid: string) => {
        setSelectedProjectUuid(uuid);
        localStorage.setItem(constants.PROJECT_UUID, uuid);
        adminContext.setProjectUuid(uuid);
        handleCloseUserMenu();
        window.location.reload();
    };

    const handleCloseUserMenu = () => {
        setAnchorElUser(null);
    };

    const handleOpenUserMenu = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorElUser(event.currentTarget);
    };

    const handleSubscriptionClick = () => {
        handleCloseUserMenu();
        navigate(hasAnyActiveProject ? ROUTES.SUBSCRIPTION.VIEW : ROUTES.SUBSCRIPTION.BILLING);
    };

    async function handleLogout() {
        await Logout()
            .then(async (data) => {
                if (data.status) {
                    await EmptyLocalStorage();
                    navigate('/');
                }
            })
            .catch((error) => {
                console.error(error.response?.data?.message || 'Logout failed');
            });
    }

    const canViewSubscription = hasPermission(PERMISSIONS.SUBSCRIPTION.VIEW);

    return (
        <AppBar position="fixed" open={open} isMobile={isMobile} elevation={0} variant="outlined">
            <Toolbar>
                {isMobile ? (
                    // Logo removed
                    null
                ) : (
                    <IconButton aria-label="Toggle sidebar" onClick={handleDrawerOpen} edge="start">
                        <MenuIcon />
                    </IconButton>
                )}
                <Box sx={{ flexGrow: 1 }} />
                <Box sx={{ flexGrow: 0, ml: 'auto', display: 'flex', alignItems: 'center' }}>
                    <Box>
                        <GlobalSearch />
                    </Box>
                    <Tooltip title="Toggle theme">
                        <IconButton onClick={handleThemeChange} aria-label="change-mode">
                            {isDarkMode ? (
                                <LightModeOutlinedIcon color="warning" />
                            ) : (
                                <DarkModeIcon color="primary" />
                            )}
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Your profile and settings">
                        <IconButton onClick={handleOpenUserMenu}>
                            <Avatar
                                sx={{
                                    bgcolor: isDarkMode ? 'grey' : 'black',
                                    width: 35,
                                    height: 35,
                                    fontSize: 15,
                                }}
                            >
                                {adminContext.admin.firstName.charAt(0)}
                            </Avatar>
                        </IconButton>
                    </Tooltip>
                    <Menu
                        sx={{ mt: '45px' }}
                        id="menu-appbar"
                        anchorEl={anchorElUser}
                        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
                        keepMounted
                        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                        open={Boolean(anchorElUser)}
                        onClose={handleCloseUserMenu}
                    >
                        <Paper sx={{ minWidth: '230px' }} elevation={0}>
                            <Box sx={{ py: 1, px: 2 }}>
                                <Typography variant="subtitle2" gutterBottom>
                                    Account
                                </Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                    <Avatar
                                        sx={{
                                            bgcolor: isDarkMode ? 'grey' : 'black',
                                            width: 45,
                                            height: 45,
                                            fontSize: 20,
                                        }}
                                    >
                                        {adminContext.admin.firstName.charAt(0)}
                                    </Avatar>
                                    <Box sx={{ ml: 1, textAlign: 'left', pr: 1 }}>
                                        <Typography variant="body1">
                                            {adminContext.admin.firstName}
                                        </Typography>
                                        <Typography variant="body2" textTransform="capitalize">
                                            {RolesLabel[adminContext.admin.role.name as Roles]}
                                        </Typography>
                                    </Box>
                                </Box>
                            </Box>
                            {projects.length > 0 && (
                                <>
                                    <Divider sx={{ mb: 1 }} />
                                    <Box sx={{ px: 2, pb: 1 }}>
                                        <Typography variant="subtitle2" gutterBottom>
                                            Project
                                        </Typography>
                                        <FormControl fullWidth size="small">
                                            <InputLabel id="project-select-label">
                                                Select project
                                            </InputLabel>
                                            <Select
                                                labelId="project-select-label"
                                                value={selectValue}
                                                label="Select project"
                                                onChange={(e) => handleProjectChange(e.target.value)}
                                            >
                                                {projects.map((project: any) => {
                                                    const isActive = hasActiveSubscription(project);
                                                    return (
                                                        <MenuItem
                                                            key={project.uuid}
                                                            value={project.uuid}
                                                            disabled={!isActive}
                                                        >
                                                            {project.name}
                                                        </MenuItem>
                                                    );
                                                })}
                                            </Select>
                                        </FormControl>
                                    </Box>
                                    <Divider sx={{ mb: 1 }} />
                                </>
                            )}
                            <Typography sx={{ px: 2 }} variant="subtitle2" gutterBottom>
                                Manage account
                            </Typography>
                            {canViewSubscription ? (
                                <MenuItem onClick={() => {
                                        handleCloseUserMenu();
                                        navigate(ROUTES.SUBSCRIPTION.VIEW);
                                    }}>
                                    <ListItemIcon>
                                        <SettingsOutlinedIcon fontSize="small" />
                                    </ListItemIcon>
                                    <Typography sx={{ textAlign: 'center' }}>
                                        Subscription
                                    </Typography>
                                </MenuItem>
                            ) : (
                                <></>
                            )}
                            {hasPermission(PERMISSIONS.SETTINGS.LIST) ? (
                                <MenuItem
                                    onClick={() => {
                                        handleCloseUserMenu();
                                        navigate(ROUTES.SETTINGS);
                                    }}
                                >
                                    <ListItemIcon>
                                        <SettingsOutlinedIcon fontSize="small" />
                                    </ListItemIcon>
                                    <Typography sx={{ textAlign: 'center' }}>Settings</Typography>
                                </MenuItem>
                            ) : (
                                <></>
                            )}
                            <MenuItem key="logout" onClick={handleLogout}>
                                <ListItemIcon>
                                    <PowerSettingsNewOutlinedIcon fontSize="small" />
                                </ListItemIcon>
                                <Typography sx={{ textAlign: 'center' }}>Logout</Typography>
                            </MenuItem>
                        </Paper>
                    </Menu>
                </Box>
            </Toolbar>
        </AppBar>
    );
}

export default Header;