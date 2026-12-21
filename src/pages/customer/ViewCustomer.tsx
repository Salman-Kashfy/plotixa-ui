import { useContext, useEffect, useState, type SyntheticEvent, Fragment, useRef } from 'react';
import {
    Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, Card,
    CardContent, Chip, CircularProgress, Divider, IconButton, Stack, Tab, Tabs,
    Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, Typography,
    Dialog, DialogActions, DialogContent, DialogTitle,
    useMediaQuery, useTheme, Tooltip, Collapse, TextField
} from '@mui/material';
import PossessionPaymentDialog, { type PossessionPaymentFormData } from '../../components/PossessionPaymentDialog';
import Grid from '@mui/material/Grid2';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateRangePicker } from '@mui/x-date-pickers-pro/DateRangePicker';
import { SingleInputDateRangeField } from '@mui/x-date-pickers-pro/SingleInputDateRangeField';
import { DateRange } from '@mui/x-date-pickers-pro/models';
import LoadingButton from '@mui/lab/LoadingButton';
import dayjs, { Dayjs } from 'dayjs';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import KeyboardArrowUp from '@mui/icons-material/KeyboardArrowUp';
import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown';
import UndoIcon from '@mui/icons-material/Undo';
import BookingIcon from '@mui/icons-material/EventAvailable';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { NavLink, useParams, useSearchParams } from 'react-router-dom';
import { AdminContext } from '../../hooks/AdminContext';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { ToastContext } from '../../hooks/ToastContext';
import PageTitle from '../../components/PageTitle';
import AppDialog from '../../components/AppDialog';
import ListingCard from '../../components/ListingCard';
import InstallmentPaymentDialog from '../../components/InstallmentPaymentDialog';
import { GetCustomer, type Customer } from '../../services/customer.service';
import { GetBookings, GetInstallments, InstallmentStatus, BookingStatusLabel, BookingStatus, CompleteBooking } from '../../services/booking.service';
import { GetTokens, UpsertToken, RefundToken, getTokenExpiresInDays } from '../../services/token.service';
import {
    GetPayments, PayInstallment, type Payment, PossessionStatus, PossessionStatusLabel,
    PaymentTypeLabel, PaymentMethod, GetPayment, PaymentMethodLabel,
} from '../../services/payment.service';
import { hasPermission } from '../../utils/permissions';
import TokenForm from '../token/TokenForm';
import { PERMISSIONS, ROUTES, TOKEN_STATUS, TOKEN_STATUS_COLOR, INSTALLMENT_TYPE } from '../../utils/constants';
import { displayAmount } from '../../utils/format';
import { SelectClearIcon } from '../../components/SelectClearIcon';

type TabPanelProps = {
    active: boolean;
    children: React.ReactNode;
};

function TabPanel({ active, children }: TabPanelProps) {
    if (!active) return null;
    return <Box sx={{ pt: 3 }}>{children}</Box>;
}

function CustomerDetails({ customer }: { customer: Customer }) {
    const details = [
        { label: 'First Name', value: customer.firstName },
        { label: 'Last Name', value: customer.lastName },
        { label: 'Phone', value: `${customer.phoneCode} ${customer.phoneNumber}` },
    ];

    return (
        <Card>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Typography variant="h6" sx={{ mb: 3 }}>Customer Details</Typography>
                <Grid container spacing={3}>
                    {details.map((detail) => (
                        <Grid key={detail.label} size={{ xs: 12, sm: 6, md: 4 }}>
                            <Typography variant="caption" color="text.secondary">{detail.label}</Typography>
                            <Typography variant="body1" fontWeight={500}>{detail.value || '—'}</Typography>
                        </Grid>
                    ))}
                </Grid>
            </CardContent>
        </Card>
    );
}

function CustomerTokens({ customer }: { customer: Customer }) {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const adminContext: any = useContext(AdminContext);
    const toastContext: any = useContext(ToastContext);
    const projectUuid = adminContext.projectUuid || '';
    const currencyCode = adminContext.projects?.find(
        (project: any) => project.uuid === projectUuid,
    )?.currencyCode || '';
    const [tokens, setTokens] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingToken, setEditingToken] = useState<any | null>(null);
    const [saving, setSaving] = useState(false);
    const [refundTarget, setRefundTarget] = useState<any | null>(null);
    const [refunding, setRefunding] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let active = true;

        const loadTokens = async () => {
            setLoading(true);
            setError('');
            const matchingTokens: any[] = [];

            try {
                let page = 1;
                let totalPages = 1;
                do {
                    const response: any = await GetTokens({ page, perPage: 100 }, projectUuid);
                    const list = response.data?.list || [];
                    matchingTokens.push(...list.filter((token: any) =>
                        (token.customer?.uuid || token.customer?.id) === customer.uuid,
                    ));
                    totalPages = response.data?.pagination?.totalPages || 1;
                    page += 1;
                } while (page <= totalPages);

                if (active) setTokens(matchingTokens);
            } catch {
                if (active) setError('Unable to load customer tokens. Please try again.');
            } finally {
                if (active) setLoading(false);
            }
        };

        loadTokens();
        return () => { active = false; };
    }, [customer.uuid, projectUuid, refreshKey]);

    const openCreateDialog = () => {
        setEditingToken(null);
        setDialogOpen(true);
    };

    const closeDialog = () => {
        if (saving) return;
        setDialogOpen(false);
        setEditingToken(null);
    };

    const saveToken = (data: any) => {
        setSaving(true);
        UpsertToken(data)
            .then((response) => {
                if (!response.status) {
                    toastContext.setToastSeverity('error');
                    toastContext.setToastMessage(
                        response.message || response.errorMessage || 'Unable to save token.',
                    );
                    toastContext.setToast(true);
                    return;
                }

                toastContext.setToastSeverity('success');
                toastContext.setToastMessage(
                    response.message || (editingToken ? 'Token updated successfully.' : 'Token created successfully.'),
                );
                toastContext.setToast(true);
                setDialogOpen(false);
                setEditingToken(null);
                setRefreshKey((key) => key + 1);
            })
            .catch(() => {
                toastContext.setToastSeverity('error');
                toastContext.setToastMessage('Unable to save token. Please try again.');
                toastContext.setToast(true);
            })
            .finally(() => setSaving(false));
    };

    const refundToken = () => {
        if (!refundTarget) return;
        setRefunding(true);
        RefundToken(refundTarget.uuid || refundTarget.id, projectUuid)
            .then((response) => {
                if (!response.status) {
                    toastContext.setToastSeverity('error');
                    toastContext.setToastMessage(
                        response.message || response.errorMessage || 'Unable to refund token.',
                    );
                    toastContext.setToast(true);
                    return;
                }
                toastContext.setToastSeverity('success');
                toastContext.setToastMessage(response.message || 'Token refunded successfully.');
                toastContext.setToast(true);
                setRefundTarget(null);
                setRefreshKey((key) => key + 1);
            })
            .catch(() => {
                toastContext.setToastSeverity('error');
                toastContext.setToastMessage('Unable to refund token. Please try again.');
                toastContext.setToast(true);
            })
            .finally(() => setRefunding(false));
    };

    const tokenColumns = [
        { id: 'invoiceNumber', label: 'Token No.', minWidth: 100 },
        { id: 'plot', label: 'Plot', minWidth: 120 },
        { id: 'amount', label: 'Amount', minWidth: 120 },
        { id: 'status', label: 'Status', minWidth: 110 },
        { id: 'expiresIn', label: 'Expires In', minWidth: 100 },
        { id: 'actions', label: 'Actions', minWidth: 80 },
    ];

    const tokenRows: Array<Record<string, any> & { id: string }> = tokens.map((token) => ({
        id: token.uuid || token.id,
        invoiceNumber: token.invoiceNumber ?? '—',
        plot: token.plotName || (token.plot?.block?.name
            ? `${token.plot.block.name} - ${token.plot.plotNo}`
            : `Plot ${token.plot?.plotNo || '—'}`),
        amount: `${currencyCode} ${Number(token.amount || 0).toLocaleString()}`,
        status: (
            <Chip
                label={token.status}
                color={TOKEN_STATUS_COLOR[token.status as TOKEN_STATUS] || 'default'}
                size="small"
            />
        ),
        expiresIn: `${getTokenExpiresInDays(token.status, token.expiredAt)} days`,
        actions: (
            <Box sx={{ display: 'flex' }}>
                {token.status === TOKEN_STATUS.ACTIVE && hasPermission(PERMISSIONS.BOOKING.CREATE) ? (
                    <IconButton
                        component={NavLink}
                        to={`${ROUTES.BOOKING.CREATE}?tokenUuid=${encodeURIComponent(token.uuid || token.id)}`}
                        color="primary"
                        size="small"
                        aria-label="Create booking"
                    >
                        <BookingIcon fontSize="small" />
                    </IconButton>
                ) : null}
                {(token.status === TOKEN_STATUS.ACTIVE || token.status === TOKEN_STATUS.EXPIRED)
                    && hasPermission(PERMISSIONS.TOKEN.UPDATE) ? (
                    <Tooltip title="Refund token">
                        <IconButton
                            onClick={() => setRefundTarget(token)}
                            color="warning"
                            size="small"
                            aria-label="Refund token"
                        >
                            <UndoIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                ) : null}
            </Box>
        ),
    }));

    return (
        <Card>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6">Tokens</Typography>
                    {hasPermission(PERMISSIONS.TOKEN.CREATE) ? (
                        <Button onClick={openCreateDialog} variant="contained" size="small">
                            Create Token
                        </Button>
                    ) : null}
                </Box>
                {error ? <Alert severity="error">{error}</Alert> : null}
                {loading ? (
                    <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
                        <CircularProgress size={28} />
                    </Box>
                ) : !tokens.length && !error ? (
                    <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                        No tokens found for this customer.
                    </Typography>
                ) : (
                    isMobile ? (
                        <Stack spacing={2}>
                            {tokenRows.map((row) => (
                                <ListingCard key={row.id} row={row} columns={tokenColumns} />
                            ))}
                        </Stack>
                    ) : (
                        <TableContainer sx={{ maxWidth: '100%', overflowX: 'auto' }}>
                            <Table stickyHeader sx={{ minWidth: 680 }}>
                                <TableHead>
                                    <TableRow>
                                        {tokenColumns.map((column) => (
                                            <TableCell key={column.id} sx={{ minWidth: column.minWidth }}>
                                                {column.label}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {tokenRows.map((row) => (
                                        <TableRow hover key={row.id}>
                                            {tokenColumns.map((column) => (
                                                <TableCell key={column.id}>{row[column.id]}</TableCell>
                                            ))}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )
                )}
            </CardContent>
            <Dialog open={dialogOpen} onClose={closeDialog} fullWidth maxWidth="md">
                <DialogTitle>{editingToken ? 'Edit Token' : 'Create Token'}</DialogTitle>
                <DialogContent dividers>
                    <TokenForm
                        key={editingToken?.uuid || editingToken?.id || 'create'}
                        data={editingToken || {}}
                        customer={customer}
                        callback={saveToken}
                        formId="customer-token-form"
                        loading={saving}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={closeDialog} disabled={saving}>Cancel</Button>
                    <LoadingButton
                        type="submit"
                        form="customer-token-form"
                        variant="contained"
                        loading={saving}
                        disabled={saving}
                    >
                        {editingToken ? 'Update Token' : 'Create Token'}
                    </LoadingButton>
                </DialogActions>
            </Dialog>
            <AppDialog
                open={Boolean(refundTarget)}
                handleDialogClose={() => !refunding && setRefundTarget(null)}
                title="Refund Token"
                body={`Refund ${currencyCode} ${Number(refundTarget?.amount || 0).toLocaleString()} for this token?`}
                dialogBtnLoading={refunding}
                dialogBtnLabel="Refund"
                onSubmit={refundToken}
            />
        </Card>
    );
}

const formatPerc = (val: number) =>
    Number(val.toFixed(2)).toLocaleString(undefined, { maximumFractionDigits: 2 });

function CustomerBookings({
    customer,
    targetBookingUuid,
}: {
    customer: Customer;
    targetBookingUuid?: string;
}) {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const adminContext: any = useContext(AdminContext);
    const projectUuid = adminContext.projectUuid || '';
    const currencyCode = adminContext.projects?.find(
        (project: any) => project.uuid === projectUuid,
    )?.currencyCode || '';
    const [bookings, setBookings] = useState<any[]>([]);
    const [page, setPage] = useState(0);
    const [paging, setPaging] = useState({ page: 1, perPage: 10, total: 0, totalPages: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const [bookingDetails, setBookingDetails] = useState<Record<string, any>>({});
    const [detailLoading, setDetailLoading] = useState<Record<string, boolean>>({});
    const [detailErrors, setDetailErrors] = useState<Record<string, string>>({});
    const [paymentTarget, setPaymentTarget] = useState<{ booking: any; installment: any } | null>(null);
    const [possessionTarget, setPossessionTarget] = useState<any | null>(null);
    const [possessionDialogLoading, setPossessionDialogLoading] = useState(false);
    const [paymentDialogLoading, setPaymentDialogLoading] = useState(false);
    const toastContext: any = useContext(ToastContext);

    const getColor = (status: InstallmentStatus) => {
        switch (status) {
            case InstallmentStatus.PAID:
            case InstallmentStatus.LEDGER:
                return 'success';
            case InstallmentStatus.OVERDUE:
                return 'error';
            default:
                return 'default';
        }
    };

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');

        const loadBookings = async () => {
            try {
                if (targetBookingUuid) {
                    let targetPage = 1;
                    let targetList: any[] = [];
                    let pagination: any = null;

                    while (targetPage <= 100) {
                        const response: any = await GetBookings(
                            { page: targetPage, perPage: 10 },
                            { projectUuid, customerUuid: customer.uuid },
                        );
                        if (!active) return;

                        const list = response.data?.list || [];
                        pagination = response.data?.pagination;
                        if (list.some((booking: any) => (booking.uuid || booking.id) === targetBookingUuid)) {
                            targetList = list;
                            setPage(targetPage - 1);
                            break;
                        }

                        if (!pagination?.totalPages || targetPage >= pagination.totalPages) {
                            targetList = list;
                            break;
                        }
                        targetPage += 1;
                    }

                    setBookings(targetList);
                    setPaging(pagination || paging);
                } else {
                    const response: any = await GetBookings(
                        { page: page + 1, perPage: 10 },
                        { projectUuid, customerUuid: customer.uuid },
                    );
                    if (!active) return;
                    setBookings(response.data?.list || []);
                    setPaging(response.data?.pagination || paging);
                }
            } catch {
                if (active) setError('Unable to load customer bookings. Please try again.');
            } finally {
                if (active) setLoading(false);
            }
        };

        loadBookings();

        return () => { active = false; };
    }, [customer.uuid, page, projectUuid, targetBookingUuid]);

    const toggleBooking = (bookingId: string) => async (_event: SyntheticEvent, open: boolean) => {
        setExpanded((current) => ({ ...current, [bookingId]: open }));
        if (!open || bookingDetails[bookingId]) return;

        setDetailLoading((current) => ({ ...current, [bookingId]: true }));
        setDetailErrors((current) => ({ ...current, [bookingId]: '' }));
        try {
            const response = await GetInstallments(projectUuid, bookingId);
            if (!response.status) {
                throw new Error(response.message || 'Unable to load the installment plan.');
            }
            setBookingDetails((current) => ({ ...current, [bookingId]: response.data }));
        } catch (error: any) {
            setDetailErrors((current) => ({
                ...current,
                [bookingId]: error?.message || 'Unable to load the installment plan.',
            }));
        } finally {
            setDetailLoading((current) => ({ ...current, [bookingId]: false }));
        }
    };

    const refreshBookingAndInstallments = async (bookingId: string) => {
        setDetailLoading((current) => ({ ...current, [bookingId]: true }));
        setDetailErrors((current) => ({ ...current, [bookingId]: '' }));

        try {
            const [bookingsRes, installmentsRes] = await Promise.all([
                GetBookings(
                    { page: page + 1, perPage: 10 },
                    { projectUuid, customerUuid: customer.uuid },
                ),
                GetInstallments(projectUuid, bookingId),
            ]);

            const updatedBooking = (bookingsRes.data?.list || []).find(
                (b: any) => (b.uuid || b.id) === bookingId,
            );
            if (updatedBooking) {
                setBookings((current) =>
                    current.map((b) =>
                        (b.uuid || b.id) === bookingId ? updatedBooking : b,
                    ),
                );
            }

            if (installmentsRes.status) {
                setBookingDetails((current) => ({
                    ...current,
                    [bookingId]: installmentsRes.data,
                }));
            } else {
                setDetailErrors((current) => ({
                    ...current,
                    [bookingId]: installmentsRes.message || 'Unable to refresh the installment plan.',
                }));
            }
        } catch (err: any) {
            setDetailErrors((current) => ({
                ...current,
                [bookingId]: err?.message || 'Unable to refresh booking details.',
            }));
        } finally {
            setDetailLoading((current) => ({ ...current, [bookingId]: false }));
        }
    };

    useEffect(() => {
        if (!targetBookingUuid || !bookings.length) return;
        if (!bookings.some((booking) => (booking.uuid || booking.id) === targetBookingUuid)) return;
        if (bookingDetails[targetBookingUuid]) {
            setExpanded((current) => ({ ...current, [targetBookingUuid]: true }));
            return;
        }

        setExpanded((current) => ({ ...current, [targetBookingUuid]: true }));
        setDetailLoading((current) => ({ ...current, [targetBookingUuid]: true }));
        setDetailErrors((current) => ({ ...current, [targetBookingUuid]: '' }));
        GetInstallments(projectUuid, targetBookingUuid)
            .then((response) => {
                if (!response.status) {
                    throw new Error(response.message || 'Unable to load the installment plan.');
                }
                setBookingDetails((current) => ({ ...current, [targetBookingUuid]: response.data }));
            })
            .catch((error: any) => {
                setDetailErrors((current) => ({
                    ...current,
                    [targetBookingUuid]: error?.message || 'Unable to load the installment plan.',
                }));
            })
            .finally(() => {
                setDetailLoading((current) => ({ ...current, [targetBookingUuid]: false }));
            });
    }, [targetBookingUuid, bookings, projectUuid]);

    const payInstallment = async (formData: any) => {
        if (!paymentTarget) return;
        setPaymentDialogLoading(true);
        try {
            const payload: any = {
                projectUuid,
                installmentUuid: paymentTarget.installment.uuid,
                paymentMethod: formData.paymentMethod,
                payFull: formData.payFull,
                isFirstHalf: formData.isFirstHalf,
            };

            if (!formData.payFull && formData.amount) {
                payload.amount = formData.amount;
            }

            if (formData.paymentMethod === PaymentMethod.online && formData.transactionNo) {
                payload.transactionNo = formData.transactionNo;
            }

            if (formData.paymentMethod === PaymentMethod.cheque && formData.chequeNo) {
                payload.chequeNo = formData.chequeNo;
            }

            const response = await PayInstallment(payload);
            if (!response.status) {
                throw new Error(response.message || 'Unable to pay installment.');
            }

            const bookingId = paymentTarget.booking.uuid || paymentTarget.booking.id;

            toastContext.setToastSeverity('success');
            toastContext.setToastMessage(response.message || 'Installment paid successfully.');
            toastContext.setToast(true);
            setPaymentTarget(null);

            await refreshBookingAndInstallments(bookingId);
        } catch (error: any) {
            throw new Error(error?.message || 'Unable to pay installment. Please try again.');
        } finally {
            setPaymentDialogLoading(false);
        }
    };

    const payPossession = async (formData: PossessionPaymentFormData) => {
        if (!possessionTarget) return;
        setPossessionDialogLoading(true);
        try {
            const bookingId = possessionTarget.uuid || possessionTarget.id;
            const payload: any = {
                projectUuid,
                bookingUuid: bookingId,
                paymentMethod: formData.paymentMethod,
                isFirstHalf: formData.isFirstHalf,
            };

            if (formData.paymentMethod === PaymentMethod.online && formData.transactionNo) {
                payload.transactionNo = formData.transactionNo;
            }

            if (formData.paymentMethod === PaymentMethod.cheque && formData.chequeNo) {
                payload.chequeNo = formData.chequeNo;
            }

            const response = await CompleteBooking(payload);
            if (!response.status) {
                throw new Error(response.message || 'Unable to pay possession.');
            }

            toastContext.setToastSeverity('success');
            toastContext.setToastMessage(response.message || 'Possession paid successfully.');
            toastContext.setToast(true);
            setPossessionTarget(null);

            await refreshBookingAndInstallments(bookingId);
        } catch (error: any) {
            throw new Error(error?.message || 'Unable to pay possession. Please try again.');
        } finally {
            setPossessionDialogLoading(false);
        }
    };

    const formatDate = (value?: string | null) =>
        value ? dayjs(value).format('D MMM YYYY') : '—';

    const installmentType = (installment: any) =>
        installment.type
        || (installment.installmentNumber % 4 === 0 ? 'monthly+quaterlly' : 'monthly');

    const activeBookingId = paymentTarget?.booking?.uuid || paymentTarget?.booking?.id;
    const activeBookingInstallments = activeBookingId
        ? (bookingDetails[activeBookingId] || [])
        : [];

    if (loading) {
        return (
            <Card>
                <CardContent sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
                    <CircularProgress size={28} />
                </CardContent>
            </Card>
        );
    }

    return (
        <Stack spacing={1.5}>
            {error ? <Alert severity="error">{error}</Alert> : null}
            {!bookings.length && !error ? (
                <Card>
                    <CardContent>
                        <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                            No bookings found for this customer.
                        </Typography>
                    </CardContent>
                </Card>
            ) : null}
            {bookings.map((booking) => {
                const id = booking.uuid || booking.id;
                const installments = bookingDetails[id] || [];

                const hasFirstHalfPerc = booking.firstHalfPerc != null && booking.firstHalfPerc !== '';
                const targetPerc = Number(booking.firstHalfPerc);
                const netAmount = Number(booking.netAmount);
                const firstHalfAmountNum = Number(booking.firstHalfAmount);
                const actualPerc = netAmount > 0 ? (firstHalfAmountNum / netAmount) * 100 : 0;
                const exceedsFirstHalfPerc =
                    hasFirstHalfPerc && Number.isFinite(targetPerc) && actualPerc > targetPerc;

                const firstHalfPercValue = hasFirstHalfPerc ? (
                    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                        {exceedsFirstHalfPerc ? (
                            <WarningAmberIcon color="warning" fontSize="small" />
                        ) : null}
                        <span>
                            {`${formatPerc(actualPerc)}/${formatPerc(targetPerc)}`}
                        </span>
                    </Box>
                ) : null;

                return (
                    <Accordion
                        key={id}
                        expanded={Boolean(expanded[id])}
                        onChange={toggleBooking(id)}
                        disableGutters
                    >
                        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', width: '100%' }}>
                                <Typography fontWeight={600}>
                                    {booking.plotName || '—'}
                                </Typography>
                                <Typography color="text.secondary">
                                    {booking.tenureMonths || 0} months
                                </Typography>
                                <Typography color="primary.main" fontWeight={600}>
                                    {currencyCode} {Number(booking.netAmount || 0).toLocaleString()}
                                </Typography>
                                <Chip
                                    label={BookingStatusLabel[booking.status as BookingStatus]}
                                    color={booking.status === BookingStatus.ACTIVE
                                        ? 'success'
                                        : booking.status === BookingStatus.COMPLETED || booking.status === BookingStatus.POSSESSION_READY
                                            ? 'primary'
                                            : 'default'}
                                    size="small"
                                />
                            </Box>
                        </AccordionSummary>
                        <AccordionDetails>
                            <Divider sx={{ mb: 2 }} />
                            {booking.status === BookingStatus.POSSESSION_READY && (
                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
                                    <Button
                                        variant="contained"
                                        size="small"
                                        onClick={() => setPossessionTarget(booking)}
                                    >
                                        Pay Possession
                                    </Button>
                                </Box>
                            )}
                            <Grid container spacing={2} sx={{ mb: 3 }}>
                                {[
                                    ['Plot', booking.plotName],
                                    ['Customer', `${booking.customer?.firstName || ''} ${booking.customer?.lastName || ''}`.trim() || '—'],
                                    ['Due Day of Month', booking.dueDayOfMonth ?? '—'],
                                    ['Plot Price', displayAmount(currencyCode, booking.plotPrice)],
                                    ['Discount Amount', displayAmount(currencyCode, booking.discountAmount)],
                                    ['Net Amount', displayAmount(currencyCode, booking.netAmount)],
                                    ...(hasFirstHalfPerc ? [['First Half (%)', firstHalfPercValue]] : []),
                                    ...(hasFirstHalfPerc ? [['First Half Amount', displayAmount(currencyCode, booking.firstHalfAmount)]] : []),
                                    ['Token Amount', displayAmount(currencyCode, booking.tokenAmount)],
                                    ['Booking Amount', displayAmount(currencyCode, booking.bookingAmount)],
                                    ['Allocation Amount', displayAmount(currencyCode, booking.allocationAmount)],
                                    ['Confirmation Amount', displayAmount(currencyCode, booking.confirmationAmount)],
                                    ['Start of Work Amount', displayAmount(currencyCode, booking.startOfWorkAmount)],
                                    ['Possession Payment', PossessionStatusLabel[booking.possessionAmountStatus as keyof typeof PossessionStatus]],
                                    ['Possession Amount', booking.possessionAmountStatus === PossessionStatus.installments ? '-' : displayAmount(currencyCode, booking.onPossessionAmount)],
                                    ['Quarterly Amount', displayAmount(currencyCode, booking.quarterlyAmount)],
                                    ['Total Upfront', displayAmount(currencyCode, booking.totalUpfront)],
                                    ['Tenure', `${booking.tenureMonths || 0} months`],
                                    ['Monthly Installment', displayAmount(currencyCode, booking.monthlyInstallment)],
                                    ['Status', BookingStatusLabel[booking.status as BookingStatus]], // <-- added ]
                                    ['Created At', formatDate(booking.createdAt)],
                                ].map(([label, value]) => (
                                    <Grid key={String(label)} size={{ xs: 12, sm: 6, md: 3 }}>
                                        <Typography variant="caption" color="text.secondary">{label}</Typography>
                                        <Typography variant="body2" fontWeight={600} component="div">{value}</Typography>
                                    </Grid>
                                ))} {/* <-- added } */}
                            </Grid>
                            {detailLoading[id] ? (
                                <Box sx={{ py: 3, display: 'flex', justifyContent: 'center' }}>
                                    <CircularProgress size={24} />
                                </Box>
                            ) : detailErrors[id] ? (
                                <Alert severity="error">{detailErrors[id]}</Alert>
                            ) : installments.length ? (
                                isMobile ? (
                                    <Stack spacing={1.5}>
                                        {installments.map((installment: any) => (
                                            <ListingCard
                                                key={installment.uuid || installment.installmentNumber}
                                                row={{
                                                    id: installment.uuid || String(installment.installmentNumber),
                                                    installment: `Installment ${installment.installmentNumber}`,
                                                    dueDate: formatDate(installment.dueDate),
                                                    paidDate: formatDate(installment.paidDate),
                                                    type: INSTALLMENT_TYPE[installment.type].label,
                                                    amount: displayAmount(currencyCode, installment.amount),
                                                    ledgerAmount: displayAmount(currencyCode, installment.ledgerAmount ?? 0),
                                                    status: (
                                                        <Chip
                                                            label={installment.status}
                                                            color={getColor(installment.status)}
                                                            size="small"
                                                        />
                                                    ),
                                                    actions: ![InstallmentStatus.PAID, InstallmentStatus.LEDGER].includes(installment.status) && installment.uuid ? (
                                                        <Button
                                                            onClick={() => setPaymentTarget({ booking, installment })}
                                                            color="primary"
                                                            size="small"
                                                            variant="text"
                                                            sx={{ minWidth: 'auto', px: 1 }}
                                                        >
                                                            PAY
                                                        </Button>
                                                    ) : null,
                                                }}
                                                columns={[
                                                    { id: 'installment', label: 'Installment', minWidth: 120 },
                                                    { id: 'dueDate', label: 'Due Date', minWidth: 140 },
                                                    { id: 'paidDate', label: 'Paid Date', minWidth: 140 },
                                                    { id: 'type', label: 'Type', minWidth: 160 },
                                                    { id: 'amount', label: 'Amount', minWidth: 120 },
                                                    { id: 'ledgerAmount', label: 'Ledger Amount', minWidth: 120 },
                                                    { id: 'status', label: 'Status', minWidth: 100 },
                                                    { id: 'actions', label: 'Actions', minWidth: 80 },
                                                ]}
                                            />
                                        ))}
                                    </Stack>
                                ) : (
                                    <TableContainer sx={{ maxWidth: '100%', overflowX: 'auto' }}>
                                        <Table size="small" sx={{ minWidth: 880 }}>
                                            <TableHead>
                                                <TableRow>
                                                    <TableCell>#</TableCell>
                                                    <TableCell>Due Date</TableCell>
                                                    <TableCell>Paid Date</TableCell>
                                                    <TableCell>Type</TableCell>
                                                    <TableCell align="right">Amount</TableCell>
                                                    <TableCell align="right">Ledger Amount</TableCell>
                                                    <TableCell align="right">Status</TableCell>
                                                    <TableCell align="right"></TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {installments.map((installment: any) => (
                                                    <TableRow key={installment.installmentNumber}>
                                                        <TableCell>{installment.installmentNumber}</TableCell>
                                                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(installment.dueDate)}</TableCell>
                                                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(installment.paidDate)}</TableCell>
                                                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{INSTALLMENT_TYPE[installment.type].label}</TableCell>
                                                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                                            {displayAmount(currencyCode, installment.amount)}
                                                        </TableCell>
                                                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                                            {displayAmount(currencyCode, installment.ledgerAmount ?? 0)}
                                                        </TableCell>
                                                        <TableCell align="right">
                                                            <Chip
                                                                label={installment.status.charAt(0).toUpperCase() + installment.status.slice(1).toLowerCase()}
                                                                color={getColor(installment.status)}
                                                                size="small"
                                                            />
                                                        </TableCell>
                                                        <TableCell align="right">
                                                            {![InstallmentStatus.PAID, InstallmentStatus.LEDGER].includes(installment.status) && installment.uuid ? (
                                                                <Button
                                                                    onClick={() => setPaymentTarget({ booking, installment })}
                                                                    color="primary"
                                                                    size="small"
                                                                    variant="text"
                                                                    sx={{ minWidth: 'auto', px: 1 }}
                                                                >
                                                                    PAY
                                                                </Button>
                                                            ) : null}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                )
                            ) : (
                                <Typography color="text.secondary">No installments found.</Typography>
                            )}
                        </AccordionDetails>
                    </Accordion>
                );
            })}
            {paging.total > 0 ? (
                <TablePagination
                    component="div"
                    count={paging.total}
                    rowsPerPage={paging.perPage}
                    page={page}
                    onPageChange={(_event, nextPage) => setPage(nextPage)}
                    rowsPerPageOptions={[]}
                />
            ) : null}
            <InstallmentPaymentDialog
                open={Boolean(paymentTarget)}
                installment={paymentTarget?.installment || null}
                booking={paymentTarget?.booking || null}
                totalInstallments={activeBookingInstallments.length || undefined}
                currencyCode={currencyCode}
                loading={paymentDialogLoading}
                onClose={() => setPaymentTarget(null)}
                onSubmit={payInstallment}
            />
            <PossessionPaymentDialog
                open={Boolean(possessionTarget)}
                booking={possessionTarget}
                currencyCode={currencyCode}
                loading={possessionDialogLoading}
                onClose={() => setPossessionTarget(null)}
                onSubmit={payPossession}
            />
        </Stack>
    );
}

const DetailItem = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            {label}
        </Typography>
        <Typography variant="body2" fontWeight={500}>
            {value || '—'}
        </Typography>
    </Box>
);

function sanitizeInvoiceNo(value: string): string {
    return value.replace(/\D+/g, '');
}

function CustomerPayments({ customer }: { customer: Customer }) {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const adminContext: any = useContext(AdminContext);
    const projectUuid = adminContext.projectUuid || '';
    const currencyCode = adminContext.projects?.find(
        (project: any) => project.uuid === projectUuid,
    )?.currencyCode || '';

    const [searchParams, setSearchParams] = useSearchParams();
    const initialInvoiceNo = sanitizeInvoiceNo(searchParams.get('invoiceNo') || '');

    const [page, setPage] = useState(0);
    const [dateRange, setDateRange] = useState<DateRange<Dayjs>>([null, null]);
    const [invoiceNo, setInvoiceNo] = useState<string>(initialInvoiceNo);
    const [debouncedInvoiceNo, setDebouncedInvoiceNo] = useState<string>(initialInvoiceNo);
    const [payments, setPayments] = useState<Payment[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState(false);
    const [detailData, setDetailData] = useState<Payment | null>(null);
    const detailCacheRef = useRef(new Map<string, Payment>());
    const expandedIdRef = useRef<string | null>(null);

    useEffect(() => {
        const paramInvoiceNo = sanitizeInvoiceNo(searchParams.get('invoiceNo') || '');
        if (!paramInvoiceNo) return;

        setInvoiceNo(paramInvoiceNo);
        setDebouncedInvoiceNo(paramInvoiceNo);
        setPage(0);

        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('invoiceNo');
        setSearchParams(nextParams, { replace: true });
    }, [searchParams, setSearchParams]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedInvoiceNo(invoiceNo);
        }, 300);
        return () => window.clearTimeout(timer);
    }, [invoiceNo]);

    useEffect(() => {
        let active = true;
        const filters: {
            customerUuid: string;
            startDate?: string;
            endDate?: string;
            invoiceNo?: number;
        } = {
            customerUuid: customer.uuid,
        };
        if (dateRange[0]) filters.startDate = dateRange[0].format('YYYY-MM-DD');
        if (dateRange[1]) filters.endDate = dateRange[1].format('YYYY-MM-DD');
        if (debouncedInvoiceNo) filters.invoiceNo = Number(debouncedInvoiceNo);

        setLoading(true);
        setError('');
        setExpandedId(null);
        expandedIdRef.current = null;
        detailCacheRef.current.clear();
        GetPayments({ page: page + 1, perPage: 20 }, projectUuid, filters)
            .then((response: any) => {
                if (!active) return;
                setPayments(response.list);
                setTotal(response.pagination.total);
            })
            .catch(() => {
                if (active) setError('Unable to load customer payments. Please try again.');
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => { active = false; };
    }, [customer.uuid, dateRange, debouncedInvoiceNo, page, projectUuid]);

    const handleDateRangeChange = (values: DateRange<Dayjs>) => {
        setDateRange(values);
        setPage(0);
    };

    const handleInvoiceNoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const digitsOnly = sanitizeInvoiceNo(event.target.value);
        setInvoiceNo(digitsOnly);
        setPage(0);
    };

    const handleExpandRow = (paymentId: string) => {
        if (expandedId === paymentId) {
            setExpandedId(null);
            expandedIdRef.current = null;
            return;
        }

        setExpandedId(paymentId);
        expandedIdRef.current = paymentId;
        setDetailError(false);

        const cached = detailCacheRef.current.get(paymentId);
        if (cached) {
            setDetailData(cached);
            setDetailLoading(false);
            return;
        }

        setDetailData(null);
        setDetailLoading(true);
        GetPayment(paymentId, projectUuid)
            .then((data) => {
                detailCacheRef.current.set(paymentId, data);
                if (expandedIdRef.current === paymentId) setDetailData(data);
            })
            .catch(() => {
                if (expandedIdRef.current === paymentId) setDetailError(true);
            })
            .finally(() => {
                if (expandedIdRef.current === paymentId) setDetailLoading(false);
            });
    };

    const columns = [
        { id: 'invoiceNumber', label: 'Invoice No.', minWidth: 100 },
        { id: 'type', label: 'Type', minWidth: 110 },
        { id: 'plotName', label: 'Plot', minWidth: 120 },
        { id: 'amount', label: 'Amount', minWidth: 120 },
        { id: 'paymentMethod', label: 'Payment Method', minWidth: 120 },
        { id: 'status', label: 'Status', minWidth: 100 },
        { id: 'date', label: 'Payment Date', minWidth: 140 },
    ];

    const rows = payments.map((payment) => ({
        id: payment.uuid,
        invoiceNumber: payment.invoiceNumber,
        type: PaymentTypeLabel[payment.type],
        paymentMethod: PaymentMethodLabel[payment.paymentMethod],
        plotName: payment.plotName,
        amount: displayAmount(currencyCode, payment.amount),
        status: (
            <Chip
                label={payment.status}
                color={payment.status === 'PAID' ? 'success' : 'default'}
                size="small"
            />
        ),
        date: payment.createdAt ? dayjs(payment.createdAt).format('MMM DD, YYYY') : '—',
    }));

    const renderDetails = (payment: Payment | null) => {
        const container = {
            m: 1.5,
            p: 2,
            borderRadius: 1,
            bgcolor: 'action.hover',
        };

        if (detailLoading) {
            return (
                <Box sx={{ ...container, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 96 }}>
                    <CircularProgress size={28} />
                </Box>
            );
        }

        if (detailError) {
            return (
                <Box sx={container}>
                    <Typography variant="body2" color="error">
                        Unable to load payment details
                    </Typography>
                </Box>
            );
        }

        if (!payment) return null;
        const customerName =
            `${payment.customer?.firstName || ''} ${payment.customer?.lastName || ''}`.trim() || '—';

        return (
            <Box sx={container}>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 6, md: 3 }}>
                        <DetailItem label="Customer" value={customerName} />
                    </Grid>
                    <Grid size={{ xs: 6, md: 3 }}>
                        <DetailItem label="Plot" value={`Plot ${payment.plot?.plotNo || '—'}`} />
                    </Grid>
                    <Grid size={{ xs: 6, md: 3 }}>
                        <DetailItem
                            label="Amount"
                            value={displayAmount(currencyCode, payment.amount)}
                        />
                    </Grid>
                    <Grid size={{ xs: 6, md: 3 }}>
                        <DetailItem label="Status" value={payment.status} />
                    </Grid>
                </Grid>

                <Divider sx={{ my: 2 }} />

                <Grid container spacing={2}>
                    <Grid size={{ xs: 6, md: 3 }}>
                        <DetailItem label="Type" value={PaymentTypeLabel[payment.type]} />
                    </Grid>
                    {payment.paymentMethod === PaymentMethod.online ? (
                        <Grid size={{ xs: 6, md: 3 }}>
                            <DetailItem label="Transaction No" value={payment.transactionNo} />
                        </Grid>
                    ) : null}
                    {payment.paymentMethod === PaymentMethod.cheque ? (
                        <Grid size={{ xs: 6, md: 3 }}>
                            <DetailItem label="Cheque No" value={payment.chequeNo} />
                        </Grid>
                    ) : null}
                    {payment.installmentNumber ? (
                        <Grid size={{ xs: 6, md: 3 }}>
                            <DetailItem label="Monthly Installment" value={payment.installmentNumber} />
                        </Grid>
                    ) : null}
                    <Grid size={{ xs: 6, md: 3 }}>
                        <DetailItem
                            label="First Half"
                            value={payment.isFirstHalf
                                ? <Chip label="Yes" size="small" color="success" />
                                : <Chip label="No" size="small" color="muted" />}
                        />
                    </Grid>
                    <Grid size={{ xs: 6, md: 3 }}>
                        <DetailItem
                            label="Created"
                            value={payment.createdAt ? dayjs(payment.createdAt).format('MMM DD, YYYY HH:mm') : '—'}
                        />
                    </Grid>
                </Grid>
            </Box>
        );
    };

    return (
        <Card>
            <CardContent sx={{ p: { xs: 2, sm: 3 }, overflow: 'hidden' }}>
                <Typography variant="h6" sx={{ mb: 2 }}>Payments</Typography>
                <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                            <DateRangePicker
                                slots={{ field: SingleInputDateRangeField }}
                                value={dateRange}
                                onChange={handleDateRangeChange}
                                format="MMM DD, YYYY"
                                label="Date Range"
                                slotProps={{
                                    textField: {
                                        fullWidth: true,
                                        size: 'small',
                                        variant: 'standard',
                                    },
                                    shortcuts: {
                                        items: [
                                            { label: 'Today', getValue: () => [dayjs(), dayjs()] },
                                            { label: 'Last 7 Days', getValue: () => [dayjs().subtract(7, 'day'), dayjs()] },
                                            { label: 'This Month', getValue: () => [dayjs().startOf('month'), dayjs()] },
                                            { label: 'Reset', getValue: () => [null, null] },
                                        ],
                                    },
                                }}
                            />
                        </LocalizationProvider>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <TextField
                            type="text"
                            label="Invoice No."
                            variant="standard"
                            size="small"
                            fullWidth
                            value={invoiceNo}
                            onChange={handleInvoiceNoChange}
                            sx={{
                                '& .MuiInputAdornment-positionEnd': {
                                    right: 0,
                                },
                            }}
                            slotProps={{
                                htmlInput: {
                                    inputMode: 'numeric',
                                    pattern: '[0-9]*',
                                },
                                input: {
                                    endAdornment: (
                                        <SelectClearIcon
                                            visible={Boolean(invoiceNo)}
                                            ariaLabel="Clear invoice number search"
                                            onClear={() =>
                                                handleInvoiceNoChange({
                                                    target: { value: '' },
                                                } as React.ChangeEvent<HTMLInputElement>)
                                            }
                                        />
                                    ),
                                },
                            }}
                        />
                    </Grid>
                </Grid>
                {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
                {loading ? (
                    <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
                        <CircularProgress size={28} />
                    </Box>
                ) : !rows.length && !error ? (
                    <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                        No payments found for this customer.
                    </Typography>
                ) : isMobile ? (
                    <Stack spacing={2}>
                        {rows.map((row) => {
                            const open = expandedId === row.id;
                            return (
                                <Box key={row.id}>
                                    <ListingCard row={row} columns={columns} />
                                    <Button
                                        size="small"
                                        fullWidth
                                        onClick={() => handleExpandRow(row.id)}
                                        endIcon={open ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
                                    >
                                        {open ? 'Hide Details' : 'View Details'}
                                    </Button>
                                    <Collapse in={open} timeout="auto" unmountOnExit>
                                        {renderDetails(detailData)}
                                    </Collapse>
                                </Box>
                            );
                        })}
                    </Stack>
                ) : (
                    <TableContainer sx={{ maxWidth: '100%', overflowX: 'auto' }}>
                        <Table stickyHeader size="small" sx={{ minWidth: 620 }}>
                            <TableHead>
                                <TableRow>
                                    <TableCell padding="checkbox" />
                                    {columns.map((column) => (
                                        <TableCell key={column.id} sx={{ minWidth: column.minWidth }}>
                                            {column.label}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {rows.map((row) => {
                                    const open = expandedId === row.id;
                                    return (
                                        <Fragment key={row.id}>
                                            <TableRow
                                                hover
                                                onClick={() => handleExpandRow(row.id)}
                                                sx={{ cursor: 'pointer', '& > td': { borderBottom: open ? 0 : undefined } }}
                                            >
                                                <TableCell padding="checkbox">
                                                    <IconButton size="small">
                                                        {open ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
                                                    </IconButton>
                                                </TableCell>
                                                {columns.map((column) => (
                                                    <TableCell key={column.id}>{(row as any)[column.id]}</TableCell>
                                                ))}
                                            </TableRow>
                                            <TableRow>
                                                <TableCell
                                                    colSpan={columns.length + 1}
                                                    sx={{ py: 0, border: open ? undefined : 0 }}
                                                >
                                                    <Collapse in={open} timeout="auto" unmountOnExit>
                                                        {renderDetails(detailData)}
                                                    </Collapse>
                                                </TableCell>
                                            </TableRow>
                                        </Fragment>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
                <TablePagination
                    component="div"
                    count={total}
                    rowsPerPage={20}
                    page={page}
                    onPageChange={(_event, nextPage) => setPage(nextPage)}
                    rowsPerPageOptions={[]}
                />
            </CardContent>
        </Card>
    );
}

function ViewCustomer() {
    const { uuid } = useParams<{ uuid: string }>();
    const [searchParams, setSearchParams] = useSearchParams();
    const adminContext: any = useContext(AdminContext);
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const projectUuid = adminContext.projectUuid || '';
    const tabNames = ['details', 'tokens', 'bookings', 'payments'];
    const bookingUuid = searchParams.get('bookingUuid') || '';
    const tabParam = searchParams.get('tab');
    const initialTab = bookingUuid
        ? 2
        : tabNames.includes(tabParam || '') ? tabNames.indexOf(tabParam || '') : 0;
    const [tab, setTab] = useState(initialTab);
    const [customer, setCustomer] = useState<Customer | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([
            { name: 'Customers', path: ROUTES.CUSTOMER.LIST },
            { name: customer ? `${customer.firstName} ${customer.lastName}`.trim() : 'Customer' },
        ]);
    }, [customer]);

    useEffect(() => {
        if (bookingUuid) setTab(2);
        else if (tabNames.includes(tabParam || '')) setTab(tabNames.indexOf(tabParam || ''));
        else setTab(0);
    }, [bookingUuid, tabParam]);

    useEffect(() => {
        if (!uuid || !projectUuid) {
            setError('Select a project and a valid customer to view this profile.');
            setLoading(false);
            return;
        }

        setLoading(true);
        setError('');
        GetCustomer(uuid, projectUuid)
            .then((response) => {
                if (!response.status || !response.data) {
                    setError(response.errorMessage || response.message || 'Customer not found.');
                    return;
                }
                setCustomer(response.data);
            })
            .catch(() => setError('Unable to load customer details. Please try again.'))
            .finally(() => setLoading(false));
    }, [uuid, projectUuid]);

    return (
        <>
            <PageTitle
                title={customer ? `${customer.firstName} ${customer.lastName}`.trim() : 'Customer'}
                backTo={ROUTES.CUSTOMER.LIST}
                btn={customer && hasPermission(PERMISSIONS.CUSTOMER.UPDATE) ? {
                    label: 'Edit Customer',
                    to: ROUTES.CUSTOMER.EDIT(customer.uuid),
                    show: true,
                } : undefined}
            />
            {loading ? (
                <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
                    <CircularProgress />
                </Box>
            ) : error ? (
                <Alert severity="error">{error}</Alert>
            ) : customer ? (
                <>
                    <Card>
                        <Tabs
                            value={tab}
                            onChange={(_event: SyntheticEvent, value: number) => {
                                setTab(value);
                                const nextParams = new URLSearchParams(searchParams);
                                nextParams.set('tab', tabNames[value]);
                                if (value !== 2) nextParams.delete('bookingUuid');
                                setSearchParams(nextParams);
                            }}
                            variant="scrollable"
                            scrollButtons="auto"
                            aria-label="Customer profile sections"
                        >
                            <Tab label="Details" />
                            <Tab label="Tokens" />
                            <Tab label="Bookings" />
                            <Tab label="Payments" />
                        </Tabs>
                    </Card>
                    <TabPanel active={tab === 0}><CustomerDetails customer={customer} /></TabPanel>
                    <TabPanel active={tab === 1}><CustomerTokens customer={customer} /></TabPanel>
                    <TabPanel active={tab === 2}>
                        <CustomerBookings customer={customer} targetBookingUuid={bookingUuid} />
                    </TabPanel>
                    <TabPanel active={tab === 3}>
                        <CustomerPayments customer={customer} />
                    </TabPanel>
                </>
            ) : null}
        </>
    );
}

export default ViewCustomer;