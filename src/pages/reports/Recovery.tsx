import { Fragment, useContext, useEffect, useMemo, useState } from 'react';
import { AdminContext } from '../../hooks/AdminContext';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Collapse,
    Divider,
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
    Tooltip,
    Typography,
    useMediaQuery,
    useTheme,
} from '@mui/material';
import {
    Download as DownloadIcon,
    KeyboardArrowDown,
    KeyboardArrowUp,
} from '@mui/icons-material';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateRangePicker } from '@mui/x-date-pickers-pro/DateRangePicker';
import { SingleInputDateRangeField } from '@mui/x-date-pickers-pro/SingleInputDateRangeField';
import type { DateRange } from '@mui/x-date-pickers-pro/models';
import ListingCard from '../../components/ListingCard';
import dayjs, { Dayjs } from 'dayjs';
import { RecoveryService, RecoveryPayload } from '../../services/reports.service';
import { InstallmentStatus } from '../../services/booking.service';
import { displayAmount } from '../../utils/format';
import Grid from '@mui/material/Grid2';
import PageTitle from '../../components/PageTitle';
import { SelectClearIcon } from '../../components/SelectClearIcon';
import { ROUTES } from '../../utils/constants';

interface RecoveryItem {
    uuid?: string;
    booking: {
        netAmount: number;
        plotName: string;
        customer: {
            uuid: string;
            firstName: string | null;
            lastName?: string | null;
            phoneCode: string | null;
            phoneNumber: string | null;
        } | null;
        plotPrice?: string | number | null;
        firstHalfPerc?: string | number | null;
        firstHalfAmount?: string | number | null;
        createdAt?: string | null;
    };
    amount: string | number;
    dueDate?: string | null;
    ledgerAmount?: string | number | null;
    status: InstallmentStatus;
}

interface RecoveryTableProps {
    rowsPerPage?: number;
    onCustomerClick?: (customerUuid: string) => void;
}

function toNum(val: string | number | null | undefined): number {
    if (val === null || val === undefined || val === '') return 0;
    const n = Number(val);
    return Number.isFinite(n) ? n : 0;
}

const getStatusColor = (status: InstallmentStatus) => {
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

function escapeCsvCell(value: unknown): string {
    const str = String(value ?? '');
    if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function downloadCsvRows(rows: Array<Array<unknown>>, filename: string) {
    const csvContent = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function triggerBlobDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function extractRecoveryList(response: any): RecoveryItem[] {
    if (!response) return [];
    if (Array.isArray(response)) return response;
    const payload = response?.data ?? response;
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.list)) return payload.list;
    if (Array.isArray(response?.list)) return response.list;
    return [];
}

export default function RecoveryReport({
    rowsPerPage = 20,
    onCustomerClick,
}: RecoveryTableProps) {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const adminContext: any = useContext(AdminContext);
    const projectUuid = adminContext?.projectUuid || '';
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const currencyCode =
        adminContext?.projects?.find((p: any) => p.uuid === projectUuid)?.currencyCode || '';

    const [dateRange, setDateRange] = useState<DateRange<Dayjs>>([
        dayjs().startOf('month'),
        dayjs().endOf('month'),
    ]);
    const [status, setStatus] = useState<InstallmentStatus | ''>('');
    const [items, setItems] = useState<RecoveryItem[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(0);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState('');
    const [expandedKey, setExpandedKey] = useState<string | null>(null);

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{ name: 'Reports', to: ROUTES.REPORTS.REPORT },{ name: 'Recovery Sheet' }]);
    }, []);

    useEffect(() => {
        setPage(0);
    }, [projectUuid]);

    useEffect(() => {
        let active = true;

        const params: RecoveryPayload = {
            page: page + 1,
            projectUuid,
            startDate: dateRange?.[0]?.format('YYYY-MM-DD') || '',
            endDate: dateRange?.[1]?.format('YYYY-MM-DD') || '',
            status: status || null,
        };

        setLoading(true);
        setError('');
        setExpandedKey(null);

        RecoveryService(params)
            .then((response: any) => {
                if (!active) return;

                if (response?.status === false) {
                    setItems([]);
                    setTotal(0);
                    setError(response?.message || 'Unable to fetch recovery sheet.');
                    return;
                }

                const payload = response?.data ?? response;
                const list = extractRecoveryList(response);

                const totalCount =
                    response?.pagination?.total ??
                    payload?.pagination?.total ??
                    response?.total ??
                    list.length;

                setItems(list);
                setTotal(totalCount);
            })
            .catch(() => {
                if (active) {
                    setItems([]);
                    setTotal(0);
                    setError('Unable to fetch recovery sheet. Please try again.');
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [projectUuid, dateRange, status, page, rowsPerPage]);

    const handleDateRangeChange = (values: DateRange<Dayjs>) => {
        setDateRange(values);
        setPage(0);
    };

    const handleStatusChange = (value: InstallmentStatus | '') => {
        setStatus(value);
        setPage(0);
    };

    const handleExport = async () => {
        if (!projectUuid || exporting) return;

        const startStr = dateRange?.[0]?.format('YYYY-MM-DD') || '';
        const endStr = dateRange?.[1]?.format('YYYY-MM-DD') || '';
        const filename = `recovery-report-${startStr || 'all'}-to-${endStr || 'all'}.csv`;

        const params: RecoveryPayload = {
            projectUuid,
            startDate: startStr,
            endDate: endStr,
            status: status || null,
            export: true,
        };

        setExporting(true);
        setError('');

        try {
            const response: any = await RecoveryService(params);

            if (response instanceof Blob) {
                triggerBlobDownload(response, filename);
                return;
            }

            if (typeof response === 'string' && response.trim()) {
                const csvBlob = new Blob([response], { type: 'text/csv;charset=utf-8;' });
                triggerBlobDownload(csvBlob, filename);
                return;
            }

            if (response?.status === false) {
                setError(response?.message || 'Unable to export recovery sheet.');
                return;
            }

            const exportList = extractRecoveryList(response);
            const rowsToExport = exportList.length ? exportList : items;

            const headers = [
                'Customer',
                'Customer Phone',
                'Plot',
                'First Half Actual %',
                'First Half Target %',
                'First Half Amount',
                'Net Amount',
                'Booking Date',
                'Due Date',
                'Amount',
                'Ledger Amount',
                'Total Due',
                'Status',
            ];

            const csvRows = rowsToExport.map((item) => {
                const customer = item.booking?.customer;
                const customerName =
                    `${customer?.firstName || ''} ${customer?.lastName || ''}`.trim() || '';
                const customerPhone =
                    [customer?.phoneCode, customer?.phoneNumber].filter(Boolean).join(' ') || '';

                const netAmount = toNum(item.booking?.netAmount);
                const firstHalfAmount = toNum(item.booking?.firstHalfAmount);
                const targetPerc =
                    item.booking?.firstHalfPerc != null && item.booking.firstHalfPerc !== ''
                        ? toNum(item.booking.firstHalfPerc)
                        : '';
                const actualPerc =
                    netAmount > 0 ? ((firstHalfAmount / netAmount) * 100).toFixed(2) : '0.00';

                const amountNum = toNum(item.amount);
                const ledgerNum = toNum(item.ledgerAmount);
                const totalDueNum = amountNum + ledgerNum;

                return [
                    customerName,
                    customerPhone,
                    item.booking?.plotName || '',
                    actualPerc,
                    targetPerc,
                    firstHalfAmount,
                    netAmount,
                    item.booking?.createdAt
                        ? dayjs(item.booking.createdAt).format('YYYY-MM-DD HH:mm')
                        : '',
                    item.dueDate ? dayjs(item.dueDate).format('YYYY-MM-DD') : '',
                    amountNum,
                    ledgerNum,
                    item.ledgerAmount != null ? totalDueNum : amountNum,
                    item.status,
                ];
            });

            downloadCsvRows([headers, ...csvRows], filename);
        } catch {
            setError('Unable to export recovery sheet. Please try again.');
        } finally {
            setExporting(false);
        }
    };

    const columns = [
        { id: 'customer', label: 'Customer', minWidth: 150 },
        { id: 'plotName', label: 'Plot', minWidth: 95 },
        { id: 'firstHalfPerc', label: 'First Half %', minWidth: 145 },
        { id: 'dueDate', label: 'Due Date', minWidth: 120 },
        { id: 'amount', label: 'Amount', minWidth: 130 },
        { id: 'ledgerAmount', label: 'Ledger Amount', minWidth: 135 },
        { id: 'totalDue', label: 'Total Due', minWidth: 135 },
        { id: 'status', label: 'Status', minWidth: 105 },
    ];

    const enriched = useMemo(
        () =>
            items.map((item, idx) => {
                const key =
                    item.uuid ??
                    `${item.booking?.customer?.uuid ?? 'c'}-${item.dueDate ?? idx}`;

                const netAmount = toNum(item.booking?.netAmount);
                const firstHalfAmount = toNum(item.booking?.firstHalfAmount);
                const targetPerc =
                    item.booking?.firstHalfPerc != null && item.booking.firstHalfPerc !== ''
                        ? toNum(item.booking.firstHalfPerc)
                        : null;

                const actualPerc = netAmount > 0 ? (firstHalfAmount / netAmount) * 100 : 0;
                const exceedsTarget = targetPerc !== null && actualPerc > targetPerc;

                const amountNum = toNum(item.amount);
                const ledgerNum = toNum(item.ledgerAmount);
                const totalDueNum = amountNum + ledgerNum;

                const customer = item.booking?.customer;
                const customerName =
                    `${customer?.firstName || ''} ${customer?.lastName || ''}`.trim() || '—';
                const customerPhone =
                    [customer?.phoneCode, customer?.phoneNumber].filter(Boolean).join(' ') || '—';

                const firstHalfCell = (
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                        <Typography variant="body2" component="span">
                            {actualPerc.toFixed(1)}%
                        </Typography>
                        {targetPerc !== null ? (
                            <Typography variant="caption" color="text.secondary">
                                / {targetPerc}%
                            </Typography>
                        ) : null}
                        {exceedsTarget ? (
                            <Tooltip title={`Exceeds target (${targetPerc}%)`}>
                                <WarningAmberRoundedIcon color="warning" fontSize="small" />
                            </Tooltip>
                        ) : null}
                    </Stack>
                );

                const customerCell =
                    onCustomerClick && customer?.uuid ? (
                        <Button
                            size="small"
                            variant="text"
                            sx={{ p: 0, minWidth: 0, textTransform: 'none', justifyContent: 'flex-start' }}
                            onClick={(e) => {
                                e.stopPropagation();
                                onCustomerClick(customer.uuid!);
                            }}
                        >
                            {customerName}
                        </Button>
                    ) : (
                        customerName
                    );

                const row = {
                    id: key,
                    plotName: item.booking.plotName,
                    customer: customerCell,
                    firstHalfPerc: firstHalfCell,
                    dueDate: item.dueDate ? dayjs(item.dueDate).format('MMM DD, YYYY') : '—',
                    amount: displayAmount(currencyCode, amountNum),
                    ledgerAmount:
                        item.ledgerAmount != null ? displayAmount(currencyCode, ledgerNum) : '—',
                    totalDue: displayAmount(currencyCode, totalDueNum),
                    status: (
                        <Chip
                            label={item.status.toUpperCase()}
                            color={getStatusColor(item.status)}
                            size="small"
                        />
                    ),
                };

                return {
                    key,
                    item,
                    row,
                    customerName,
                    customerPhone,
                    firstHalfAmount,
                    netAmount,
                    targetPerc,
                    actualPerc,
                    exceedsTarget,
                };
            }),
        [items, currencyCode, onCustomerClick],
    );

    const toggleExpand = (key: string) => {
        setExpandedKey((prev) => (prev === key ? null : key));
    };

    const renderDetails = (entry: (typeof enriched)[number]) => {
        const {
            item,
            customerPhone,
            firstHalfAmount,
            netAmount,
            targetPerc,
            actualPerc,
            exceedsTarget,
        } = entry;

        return (
            <Box
                sx={{
                    m: 1.5,
                    p: 2,
                    borderRadius: 1,
                    bgcolor: 'action.hover',
                }}
            >
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <DetailItem label="Customer Phone" value={customerPhone} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <DetailItem
                            label="Booking Date"
                            value={
                                item.booking?.createdAt
                                    ? dayjs(item.booking.createdAt).format('MMM DD, YYYY HH:mm')
                                    : '—'
                            }
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <DetailItem
                            label="First Half Amount"
                            value={displayAmount(currencyCode, firstHalfAmount)}
                        />
                    </Grid>
                </Grid>

                <Divider sx={{ my: 1.5 }} />

                <Grid container spacing={2}>
                    <Grid size={{ xs: 6, md: 4 }}>
                        <DetailItem label="Net Amount" value={displayAmount(currencyCode, netAmount)} />
                    </Grid>
                    <Grid size={{ xs: 6, md: 4 }}>
                        <DetailItem
                            label="Target First Half"
                            value={targetPerc !== null ? `${targetPerc}%` : '—'}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, md: 4 }}>
                        <DetailItem
                            label="Calculated First Half"
                            value={
                                <Stack direction="row" alignItems="center" spacing={0.5}>
                                    <span>{actualPerc.toFixed(2)}%</span>
                                    {exceedsTarget ? (
                                        <Chip label="Exceeded" size="small" color="warning" />
                                    ) : null}
                                </Stack>
                            }
                        />
                    </Grid>
                </Grid>
            </Box>
        );
    };

    return (
        <>
            <PageTitle title="Recovery Sheet" />
            <Card>
                <CardContent sx={{ p: { xs: 2, sm: 3 }, overflow: 'hidden' }}>
                    <Grid container spacing={2} alignItems="flex-end" sx={{ mb: 3 }}>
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
                                                {
                                                    label: 'Last 7 Days',
                                                    getValue: () => [dayjs().subtract(7, 'day'), dayjs()],
                                                },
                                                {
                                                    label: 'This Month',
                                                    getValue: () => [dayjs().startOf('month'), dayjs()],
                                                },
                                                { label: 'Reset', getValue: () => [null, null] },
                                            ],
                                        },
                                    }}
                                />
                            </LocalizationProvider>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <FormControl
                                fullWidth
                                size="small"
                                variant="standard"
                            >
                                <InputLabel id="recovery-status-label">Status</InputLabel>
                                <Select
                                    labelId="recovery-status-label"
                                    value={status}
                                    label="Status"
                                    sx={{ pr: status ? 3 : 0 }}
                                    onChange={(e) =>
                                        handleStatusChange(e.target.value as InstallmentStatus | '')
                                    }
                                    endAdornment={
                                        <SelectClearIcon
                                            visible={Boolean(status)}
                                            ariaLabel="Clear status filter"
                                            onClear={() => handleStatusChange('')}
                                        />
                                    }
                                >
                                    <MenuItem value="">All</MenuItem>
                                    {Object.values(InstallmentStatus).map((itemStatus) => (
                                        <MenuItem key={itemStatus} value={itemStatus}>
                                            {itemStatus.charAt(0).toUpperCase() + itemStatus.slice(1).toLowerCase()}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6, md: 4 }}
                            sx={{
                                display: 'flex',
                                justifyContent: 'flex-end',
                            }}
                        >
                            <Button
                                size="small"
                                startIcon={
                                    exporting ? <CircularProgress size={16} /> : <DownloadIcon />
                                }
                                onClick={handleExport}
                                disabled={exporting || loading || !projectUuid}
                            >
                                {exporting ? 'Exporting...' : 'Export'}
                            </Button>
                        </Grid>
                    </Grid>

                    {error ? (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {error}
                        </Alert>
                    ) : null}

                    {loading ? (
                        <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
                            <CircularProgress size={28} />
                        </Box>
                    ) : !enriched.length && !error ? (
                        <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                            No recovery records found for the selected filters.
                        </Typography>
                    ) : isMobile ? (
                        <Stack spacing={2}>
                            {enriched.map((entry) => {
                                const open = expandedKey === entry.key;
                                return (
                                    <Box key={entry.key}>
                                        <ListingCard row={entry.row} columns={columns} />
                                        <Button
                                            size="small"
                                            fullWidth
                                            onClick={() => toggleExpand(entry.key)}
                                            endIcon={open ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
                                        >
                                            {open ? 'Hide Details' : 'View Details'}
                                        </Button>
                                        <Collapse in={open} timeout="auto" unmountOnExit>
                                            {renderDetails(entry)}
                                        </Collapse>
                                    </Box>
                                );
                            })}
                        </Stack>
                    ) : (
                        <TableContainer sx={{ maxWidth: '100%', overflowX: 'auto' }}>
                            <Table stickyHeader size="small" sx={{ minWidth: 820 }}>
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
                                    {enriched.map((entry) => {
                                        const open = expandedKey === entry.key;
                                        return (
                                            <Fragment key={entry.key}>
                                                <TableRow
                                                    hover
                                                    onClick={() => toggleExpand(entry.key)}
                                                    sx={{
                                                        cursor: 'pointer',
                                                        '& > td': { borderBottom: open ? 0 : undefined },
                                                    }}
                                                >
                                                    <TableCell padding="checkbox">
                                                        <IconButton size="small" aria-label="expand row">
                                                            {open ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
                                                        </IconButton>
                                                    </TableCell>
                                                    {columns.map((column) => (
                                                        <TableCell key={column.id}>
                                                            {(entry.row as any)[column.id]}
                                                        </TableCell>
                                                    ))}
                                                </TableRow>
                                                <TableRow>
                                                    <TableCell
                                                        colSpan={columns.length + 1}
                                                        sx={{ py: 0, border: open ? undefined : 0 }}
                                                    >
                                                        <Collapse in={open} timeout="auto" unmountOnExit>
                                                            {renderDetails(entry)}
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
                        rowsPerPage={rowsPerPage}
                        page={page}
                        onPageChange={(_event, nextPage) => setPage(nextPage)}
                        rowsPerPageOptions={[]}
                    />
                </CardContent>
            </Card>
        </>
    );
}