import { useCallback, useContext, useEffect, useState } from 'react';
import {
    Box,
    Card,
    CardContent,
    CircularProgress,
    IconButton,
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
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import { NavLink } from 'react-router-dom';
import { AdminContext } from '../../hooks/AdminContext';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import PageTitle from '../../components/PageTitle';
import TableSpinner from '../../components/TableSpinner';
import NoRowsFound from '../../components/NoRowsFound';
import ListingCard from '../../components/ListingCard';
import { displayPhone } from '../../utils/format';
import { constants, PERMISSIONS, ROUTES } from '../../utils/constants';
import { hasPermission } from '../../utils/permissions';
import { GetUsers } from '../../services/user.service';

export default function Users() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const adminContext: any = useContext(AdminContext);
    const projectUuid: string = adminContext?.projectUuid || '';
    const setBreadcrumb = breadcrumbContext?.setBreadcrumb;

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
        ...(hasActions ? [{ id: 'actions', label: 'Actions', minWidth: 100 }] : []),
    ];

    const handleChangePage = (_event: unknown, newPage: number) => setPage(newPage);

    const fetchRows = useCallback(
        (isCancelled?: () => boolean) => {
            setLoading(true);

            GetUsers({ page: page + 1 }, { projectUuid })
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
        [page, projectUuid, canViewUser, canEditUser, hasActions]
    );

    useEffect(() => {
        setBreadcrumb?.([{ name: 'Users' }]);
    }, [setBreadcrumb]);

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