import { useCallback, useContext, useEffect, useState } from 'react';
import {
    Box,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    FormControl,
    IconButton,
    InputLabel,
    MenuItem,
    Select,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
    useMediaQuery,
    useTheme,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import { NavLink, useSearchParams } from 'react-router-dom';
import { AdminContext } from '../../hooks/AdminContext';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import PageTitle from '../../components/PageTitle';
import TableSpinner from '../../components/TableSpinner';
import NoRowsFound from '../../components/NoRowsFound';
import ListingCard from '../../components/ListingCard';
import { SelectClearIcon } from '../../components/SelectClearIcon';
import { displayPhone } from '../../utils/format';
import { constants, PERMISSIONS, ROUTES, USER_STATUS } from '../../utils/constants';
import { hasPermission } from '../../utils/permissions';
import { GetUsers } from '../../services/user.service';

const clearableSelectControlSx = {
    '&:hover .clear-select-btn': {
        opacity: 1,
    },
};

const USER_STATUS_COLOR: Record<string, 'success' | 'default'> = {
    [USER_STATUS.ACTIVE]: 'success',
    [USER_STATUS.INACTIVE]: 'default',
};

const parseStatusParam = (raw: string | null): string | null => {
    if (!raw) return null;
    const upper = raw.toUpperCase();
    return upper === USER_STATUS.ACTIVE || upper === USER_STATUS.INACTIVE ? upper : null;
};

export default function Users() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const [searchParams, setSearchParams] = useSearchParams();
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const adminContext: any = useContext(AdminContext);
    const projectUuid: string = adminContext?.projectUuid || '';
    const setBreadcrumb = breadcrumbContext?.setBreadcrumb;

    const [status, setStatus] = useState<string>(() => {
        return parseStatusParam(searchParams.get('status')) ?? USER_STATUS.ACTIVE;
    });
    const [page, setPage] = useState(0);
    const [paging, setPaging] = useState({
        page: 1,
        perPage: constants.PER_PAGE,
        total: 0,
        totalPages: 0,
    });
    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState<any[]>([]);

    const canViewUser = hasPermission(PERMISSIONS.USER.LIST);
    const canEditUser = hasPermission(PERMISSIONS.USER.UPSERT);
    const hasActions = canViewUser || canEditUser;

    const btn = {
        to: ROUTES.USER.CREATE,
        label: 'Create User',
        show: hasPermission(PERMISSIONS.USER.UPSERT),
    };

    const columns = [
        { id: 'name', label: 'Name', minWidth: 160 },
        { id: 'phone', label: 'Phone', minWidth: 160 },
        { id: 'email', label: 'Email', minWidth: 200 },
        { id: 'role', label: 'Role', minWidth: 120 },
        { id: 'status', label: 'Status', minWidth: 120 },
        ...(hasActions ? [{ id: 'actions', label: 'Actions', minWidth: 100 }] : []),
    ];

    const handleChangePage = (_event: unknown, newPage: number) => setPage(newPage);

    const handleStatusChange = (value: string) => {
        setStatus(value);
        setPage(0);
        setSearchParams((params) => {
            if (value) {
                params.set('status', value.toLowerCase());
            } else {
                params.delete('status');
            }
            return params;
        });
    };

    const fetchRows = useCallback(
        (isCancelled?: () => boolean) => {
            setLoading(true);
            const params: any = { projectUuid };
            if (status) params.status = status;

            GetUsers({ page: page + 1 }, params)
                .then((response: any) => {
                    if (isCancelled?.()) return;

                    const list = Array.isArray(response)
                        ? response
                        : Array.isArray(response?.list)
                          ? response.list
                          : [];

                    setRows(
                        list.map((u: any) => {
                            const fullName =
                                `${u.firstName || ''} ${u.lastName || ''}`.trim() ||
                                u.name ||
                                '—';
                            const viewTo =
                                typeof ROUTES.USER.VIEW === 'function'
                                    ? ROUTES.USER.VIEW(u.uuid)
                                    : `${u.uuid}`;
                            const editTo =
                                typeof ROUTES.USER.EDIT === 'function'
                                    ? ROUTES.USER.EDIT(u.uuid)
                                    : `${u.uuid}/edit`;

                            return {
                                id: u.uuid,
                                uuid: u.uuid,
                                name: fullName,
                                phone: displayPhone(u.phoneCode, u.phoneNumber),
                                email: u.email || '—',
                                role: u.role?.displayName || '—',
                                status: u.status ? (
                                    <Chip
                                        label={u.status}
                                        color={USER_STATUS_COLOR[u.status] || 'default'}
                                        size="small"
                                    />
                                ) : (
                                    '—'
                                ),
                                actions: hasActions ? (
                                    <Box sx={{ display: 'flex' }}>
                                        {canViewUser && (
                                            <IconButton
                                                component={NavLink}
                                                to={viewTo}
                                                color="primary"
                                                size="small"
                                                aria-label="View user"
                                            >
                                                <VisibilityIcon fontSize="small" />
                                            </IconButton>
                                        )}
                                        {canEditUser && (
                                            <IconButton
                                                component={NavLink}
                                                to={editTo}
                                                color="warning"
                                                size="small"
                                                aria-label="Edit user"
                                            >
                                                <EditIcon fontSize="small" />
                                            </IconButton>
                                        )}
                                    </Box>
                                ) : null,
                            };
                        })
                    );

                    setPaging(
                        response?.pagination || {
                            page: page + 1,
                            perPage: constants.PER_PAGE,
                            total: list.length,
                            totalPages: list.length ? 1 : 0,
                        }
                    );
                    setLoading(false);
                })
                .catch((e) => {
                    if (isCancelled?.()) return;
                    console.error(e);
                    setRows([]);
                    setLoading(false);
                });
        },
        [page, projectUuid, status, canViewUser, canEditUser, hasActions]
    );

    useEffect(() => {
        setBreadcrumb?.([{ name: 'Users' }]);
    }, [setBreadcrumb]);

    useEffect(() => {
        const parsed = parseStatusParam(searchParams.get('status'));
        if (parsed !== null) {
            setStatus(parsed);
            setPage(0);
        }
    }, [searchParams]);

    useEffect(() => {
        setPage(0);
    }, [projectUuid]);

    useEffect(() => {
        let cancelled = false;
        fetchRows(() => cancelled);
        return () => {
            cancelled = true;
        };
    }, [fetchRows]);

    return (
        <>
            <PageTitle title="Users" btn={btn} />
            <Card sx={{ mb: 3 }}>
                <CardContent sx={{ p: 3 }}>
                    <Grid container spacing={2}>
                        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <FormControl variant="standard" fullWidth sx={clearableSelectControlSx}>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={status}
                                    onChange={(e) => handleStatusChange(e.target.value)}
                                    label="Status"
                                    sx={{ pr: status ? 3 : 0 }}
                                    endAdornment={
                                        <SelectClearIcon
                                            visible={Boolean(status)}
                                            ariaLabel="Clear status filter"
                                            onClear={() => handleStatusChange('')}
                                        />
                                    }
                                >
                                    <MenuItem value="">All</MenuItem>
                                    {[USER_STATUS.ACTIVE, USER_STATUS.INACTIVE].map((s) => (
                                        <MenuItem key={s} value={s}>
                                            <Chip
                                                label={s}
                                                color={USER_STATUS_COLOR[s] || 'default'}
                                                size="small"
                                            />
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                    </Grid>
                </CardContent>
            </Card>
            <Card>
                <CardContent sx={{ p: 3 }}>
                    <Box>
                        {isMobile ? (
                            <>
                                <Stack spacing={2} sx={{ opacity: loading && rows.length ? 0.5 : 1 }}>
                                    {rows.map((row) => (
                                        <ListingCard key={row.id} row={row} columns={columns} />
                                    ))}
                                </Stack>
                                {loading && !rows.length ? (
                                    <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
                                        <CircularProgress />
                                    </Box>
                                ) : null}
                                {!loading && !rows.length ? (
                                    <Box sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}>
                                        No users found
                                    </Box>
                                ) : null}
                            </>
                        ) : (
                            <TableContainer sx={{ overflowX: 'auto' }}>
                                <Table stickyHeader aria-label="users table" sx={{ minWidth: 550 }}>
                                    <TableHead>
                                        <TableRow>
                                            {columns.map((col) => (
                                                <TableCell key={col.id} style={{ minWidth: col.minWidth }}>
                                                    {col.label}
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {rows.map((row) => (
                                            <TableRow hover key={row.id} sx={{ opacity: loading ? 0.2 : 1 }}>
                                                {columns.map((col) => (
                                                    <TableCell key={col.id}>{row[col.id]}</TableCell>
                                                ))}
                                            </TableRow>
                                        ))}
                                        <TableSpinner loading={loading} colSpan={columns.length} rowCount={rows.length} />
                                        <NoRowsFound loading={loading} colSpan={columns.length} rowCount={rows.length} />
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        )}
                        <TablePagination
                            component="div"
                            count={paging.total}
                            rowsPerPage={constants.PER_PAGE}
                            page={page}
                            onPageChange={handleChangePage}
                            rowsPerPageOptions={[]}
                        />
                    </Box>
                </CardContent>
            </Card>
        </>
    );
}