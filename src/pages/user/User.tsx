import { useContext, useEffect, useState } from 'react';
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
import { AdminContext } from '../../hooks/AdminContext';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { NavLink } from 'react-router-dom';
import PageTitle from '../../components/PageTitle';
import TableSpinner from '../../components/TableSpinner';
import { displayPhone } from "../../utils/format";
import NoRowsFound from '../../components/NoRowsFound';
import ListingCard from '../../components/ListingCard';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { constants, PERMISSIONS, ROUTES } from '../../utils/constants';
import { hasPermission } from '../../utils/permissions';
import { GetUsers } from '../../services/user.service';

export default function Report() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const adminContext: any = useContext(AdminContext);
    const projectUuid: string = adminContext.projectUuid || '';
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
        ...(canViewUser ? [{ id: 'actions', label: 'Actions', minWidth: 100 }] : []),
    ];

    const handleChangePage = (_event: unknown, newPage: number) => setPage(newPage);

    const fetchRows = () => {
        if (!loading) setLoading(true);

        GetUsers({ page: page + 1 }, { projectUuid })
            .then((response) => {
                const list = Array.isArray(response) ? response : [];
                setRows(
                    list.map((u: any) => {
                        const fullName =
                            `${u.firstName || ''} ${u.lastName || ''}`.trim() ||
                            u.name ||
                            '—';

                        return {
                            uuid: u.uuid,
                            name: fullName,
                            phone: displayPhone(u.phoneCode, u.phoneNumber),
                            email: u.email || '—',
                            status: u.role.displayName,
                            role: u.role.displayName,
                            actions: canViewUser ? (
                                <Box sx={{ display: 'flex' }}>
                                    <IconButton
                                        component={NavLink}
                                        to={ROUTES.USER.VIEW ? ROUTES.USER.VIEW(u.uuid) : `${u.uuid}`}
                                        color="primary"
                                        size="small"
                                        aria-label="View user"
                                    >
                                        <VisibilityIcon fontSize="small" />
                                    </IconButton>
                                </Box>
                            ) : null,
                        };
                    })
                );

                setPaging({
                    page: 1,
                    perPage: list.length || constants.PER_PAGE,
                    total: list.length,
                    totalPages: 1,
                });
                setLoading(false);
            }).catch((e) => {
                console.log(e)
                setLoading(false)
            });
    };

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{ name: 'Users' }]);
    }, []);

    useEffect(() => {
        fetchRows();
    }, [page]);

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
                            rowsPerPage={paging.perPage}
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