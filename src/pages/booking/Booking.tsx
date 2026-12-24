import { useEffect, useState, useContext } from 'react';
import {
    Card, CardContent, Box, Stack, CircularProgress,
    Table, TableBody, TableCell, TableContainer,
    TableFooter, TableHead, TablePagination, TableRow,
    IconButton, Chip, FormControl,
    useTheme, useMediaQuery, Select, InputLabel, MenuItem
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import { NavLink, useSearchParams } from 'react-router-dom';
import ModeEditIcon from '@mui/icons-material/ModeEdit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { AdminContext } from '../../hooks/AdminContext';
import { ROUTES, constants, PERMISSIONS } from '../../utils/constants';
import { hasPermission } from '../../utils/permissions';
import { BookingStatusLabel, GetBookings, BookingStatus } from '../../services/booking.service';
import PageTitle from '../../components/PageTitle';
import TableSpinner from '../../components/TableSpinner';
import NoRowsFound from '../../components/NoRowsFound';
import ListingCard from '../../components/ListingCard';
import {SelectClearIcon} from '../../components/SelectClearIcon';

function Booking() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const [searchParams, setSearchParams] = useSearchParams();
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const adminContext: any = useContext(AdminContext);
    const currencyCode = adminContext.projects?.find(
        (p: any) => p.uuid === adminContext.projectUuid
    )?.currencyCode || '';
    const statusParam = (searchParams.get('status') || '');
    const validStatusParam = Object.values(BookingStatus).includes(statusParam as BookingStatus)
            ? statusParam : ''
    const [status, setStatus] = useState(validStatusParam);
    const [page, setPage] = useState(0);
    const [paging, setPaging] = useState({ page: 1, perPage: constants.PER_PAGE, total: 0, totalPages: 0 });
    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState<any[]>([]);

    const btn = {
        to: ROUTES.BOOKING.CREATE,
        label: 'Add Booking',
        show: hasPermission(PERMISSIONS.BOOKING.CREATE),
    };

    const columns = [
        { id: 'plot', label: 'Plot', minWidth: 120 },
        { id: 'customer', label: 'Customer', minWidth: 160 },
        { id: 'plotPrice', label: 'Plot Price', minWidth: 130 },
        { id: 'tenure', label: 'Tenure', minWidth: 110 },
        { id: 'monthly', label: 'Monthly', minWidth: 130 },
        { id: 'status', label: 'Status', minWidth: 110 },
        { id: 'actions', label: 'Actions', minWidth: 100 },
    ];

    const fmt = (val: string | number) => `${currencyCode} ${Number(val || 0).toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;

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

    const fetchRows = () => {
        if (!loading) setLoading(true);
        if (!adminContext.projectUuid) {
            setRows([]);
            setPaging({ page: 1, perPage: constants.PER_PAGE, total: 0, totalPages: 0 });
            setLoading(false);
            return;
        }
        GetBookings(
            { page: page + 1, perPage: constants.PER_PAGE },
            { projectUuid: adminContext.projectUuid, status: status || undefined },
        ).then((response) => {
            const list = response.data?.list || [];
            setRows(list.map((e: any) => ({
                id: e.uuid,
                plot: e.plotName,
                customer: `${e.customer?.firstName || ''} ${e.customer?.lastName || ''}`.trim() || '—',
                plotPrice: fmt(e.plotPrice),
                tenure: `${e.tenureMonths} months`,
                monthly: fmt(e.monthlyInstallment),
                status: (
                    <Chip
                        label={BookingStatusLabel[e.status as BookingStatus]}
                        color={e.status === BookingStatus.ACTIVE
                                        ? 'success'
                                        : e.status === BookingStatus.COMPLETED || e.status === BookingStatus.POSSESSION_READY
                                            ? 'primary'
                                            : 'default'}
                        size="small"
                    />
                ),
                actions: (
                    <Box sx={{ display: 'flex' }}>
                        {e.customer?.uuid ? (
                            <IconButton
                                component={NavLink}
                                to={`${ROUTES.BOOKING.VIEW(e.uuid, e.customer.uuid)}`}
                                color="primary"
                                size="small"
                                aria-label="View customer booking"
                            >
                                <VisibilityIcon fontSize="small" />
                            </IconButton>
                        ) : null}
                        {hasPermission(PERMISSIONS.BOOKING.UPSERT) && (
                            <IconButton component={NavLink} to={ROUTES.BOOKING.EDIT(e.uuid)} color="warning" size="small">
                                <ModeEditIcon fontSize="small" />
                            </IconButton>
                        )}
                    </Box>
                ),
            })));
            setPaging(response.data?.pagination || {
                page: page + 1,
                perPage: constants.PER_PAGE,
                total: 0,
                totalPages: 0,
            });
            setLoading(false);
        }).catch(() => setLoading(false));
    };

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{ name: 'Bookings' }]);
    }, []);

    useEffect(() => {
        setStatus(validStatusParam);
        setPage(0);
    }, [searchParams]);

    useEffect(() => { fetchRows(); }, [page, adminContext.projectUuid, status]);

    return (
        <>
            <PageTitle title="Bookings" btn={btn} />
            <Card sx={{ mb: 3 }}>
                <CardContent sx={{ p: 3 }}>
                    <Grid container spacing={2}>
                        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <FormControl variant="standard" fullWidth>
                                <InputLabel>Status</InputLabel>
                                <Select value={status} onChange={(e) => handleStatusChange(e.target.value)} label="Status"
                                    sx={{ pr: status ? 3 : 0 }}
                                    endAdornment={
                                        <SelectClearIcon
                                            visible={Boolean(status)}
                                            ariaLabel="Clear status filter"
                                            onClear={() => handleStatusChange('')}
                                        />
                                    }>
                                    <MenuItem value="">All</MenuItem>
                                    {Object.values(BookingStatus).map((s) => (
                                        <MenuItem key={s} value={s}>{BookingStatusLabel[s]}</MenuItem>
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
                                        No bookings found
                                    </Box>
                                ) : null}
                            </>
                        ) : (
                            <TableContainer sx={{ overflowX: 'auto' }}>
                                <Table stickyHeader aria-label="bookings table" sx={{ minWidth: 650 }}>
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
                                    <TableFooter>
                                        {loading ? (
                                            <TableSpinner loading colSpan={columns.length} rowCount={rows.length} />
                                        ) : null}
                                    </TableFooter>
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

export default Booking;
