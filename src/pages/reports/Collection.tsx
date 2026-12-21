import { useContext, useEffect, useMemo, useState } from 'react';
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
    Divider,
    FormControl,
    FormControlLabel,
    FormLabel,
    LinearProgress,
    Radio,
    RadioGroup,
    Stack,
    Typography,
    alpha,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import PendingActionsRoundedIcon from '@mui/icons-material/PendingActionsRounded';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import DownloadIcon from '@mui/icons-material/Download';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateRangePicker } from '@mui/x-date-pickers-pro/DateRangePicker';
import { SingleInputDateRangeField } from '@mui/x-date-pickers-pro/SingleInputDateRangeField';
import type { DateRange } from '@mui/x-date-pickers-pro/models';
import dayjs, { Dayjs } from 'dayjs';
import PageTitle from '../../components/PageTitle';
import { ROUTES } from '../../utils/constants';
import { displayAmount } from '../../utils/format';
import { CollectionService, CollectionPayload } from '../../services/reports.service';

interface CollectionBlock {
    uuid: string;
    name: string;
    receivable: number;
    received: number;
    balance: number;
}

interface CollectionCategory {
    uuid: string;
    name: string;
    receivable: number;
    received: number;
    balance: number;
    blocks: CollectionBlock[];
}

interface CollectionTotals {
    receivable: number;
    received: number;
    balance: number;
}

interface CollectionData {
    categories: CollectionCategory[];
    totals: CollectionTotals;
}

type CollectionMode = 'combined' | 'firstHalf' | 'secondHalf';

const MODE_OPTIONS: Array<{ value: CollectionMode; label: string }> = [
    { value: 'combined', label: 'Combined' },
    { value: 'firstHalf', label: 'First Half' },
    { value: 'secondHalf', label: 'Second Half' },
];

function getCurrentQuarterRange(now: Dayjs = dayjs()): DateRange<Dayjs> {
    const qStartMonth = Math.floor(now.month() / 3) * 3;
    return [
        now.month(qStartMonth).startOf('month'),
        now.month(qStartMonth + 2).endOf('month'),
    ];
}

function toNum(val: string | number | null | undefined): number {
    if (val === null || val === undefined || val === '') return 0;
    const n = Number(val);
    return Number.isFinite(n) ? n : 0;
}

function calcRate(received: number, receivable: number): number {
    if (receivable <= 0) return 0;
    return Math.min(100, Math.max(0, (received / receivable) * 100));
}

function csvCell(value: string | number): string {
    const str = String(value);
    return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function buildCsv(data: CollectionData): string {
    const rows: Array<Array<string | number>> = [
        ['Category', 'Block', 'Receivable', 'Received', 'Balance'],
    ];

    data.categories.forEach((category) => {
        category.blocks.forEach((block) => {
            rows.push([category.name, block.name, block.receivable, block.received, block.balance]);
        });
        rows.push([
            category.name,
            'Total',
            category.receivable,
            category.received,
            category.balance,
        ]);
    });

    rows.push([
        'Grand Total',
        '',
        data.totals.receivable,
        data.totals.received,
        data.totals.balance,
    ]);

    return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

const SummaryCard = ({
    label,
    value,
    subtitle,
    color,
    icon,
}: {
    label: string;
    value: string;
    subtitle?: string;
    color: 'primary' | 'success' | 'warning';
    icon: React.ReactNode;
}) => (
    <Card
        variant="outlined"
        sx={{
            height: '100%',
            borderRadius: 2.5,
            transition: 'box-shadow 0.2s ease, border-color 0.2s ease',
            '&:hover': {
                boxShadow: 2,
                borderColor: `${color}.main`,
            },
        }}
    >
        <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'flex-start', gap: 2 }}>
            <Box
                sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: (theme) => alpha(theme.palette[color].main, 0.1),
                    color: `${color}.main`,
                }}
            >
                {icon}
            </Box>
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                    {label}
                </Typography>
                <Typography
                    variant="h6"
                    fontWeight={700}
                    sx={{ wordBreak: 'break-word', lineHeight: 1.25 }}
                >
                    {value}
                </Typography>
                {subtitle ? (
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                        {subtitle}
                    </Typography>
                ) : null}
            </Box>
        </CardContent>
    </Card>
);

const MetricStat = ({
    label,
    value,
    color = 'text.primary',
}: {
    label: string;
    value: string;
    color?: string;
}) => (
    <Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            {label}
        </Typography>
        <Typography variant="body2" fontWeight={600} color={color}>
            {value}
        </Typography>
    </Box>
);

export default function CollectionReport() {
    const adminContext: any = useContext(AdminContext);
    const projectUuid = adminContext?.projectUuid || '';
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const currencyCode =
        adminContext?.projects?.find((p: any) => p.uuid === projectUuid)?.currencyCode || '';

    const [dateRange, setDateRange] = useState<DateRange<Dayjs>>(() => getCurrentQuarterRange());
    const [mode, setMode] = useState<CollectionMode>('combined');
    const [data, setData] = useState<CollectionData>({
        categories: [],
        totals: { receivable: 0, received: 0, balance: 0 },
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([
            { name: 'Reports', to: ROUTES.REPORTS.REPORT },
            { name: 'Collection Sheet' },
        ]);
    }, []);

    useEffect(() => {
        if (!projectUuid) {
            setLoading(false);
            setData({ categories: [], totals: { receivable: 0, received: 0, balance: 0 } });
            return;
        }

        let active = true;
        const params: CollectionPayload = {
            projectUuid,
            startDate: dateRange?.[0]?.format('YYYY-MM-DD') || '',
            endDate: dateRange?.[1]?.format('YYYY-MM-DD') || '',
            mode: mode as any,
        };

        setLoading(true);
        setError('');

        CollectionService(params)
            .then((response: any) => {
                if (!active) return;

                if (response?.status === false) {
                    setData({ categories: [], totals: { receivable: 0, received: 0, balance: 0 } });
                    setError(response?.message || 'Unable to fetch collection sheet.');
                    return;
                }

                const payload = response?.data ?? response;
                setData({
                    categories: Array.isArray(payload?.categories) ? payload.categories : [],
                    totals: {
                        receivable: toNum(payload?.totals?.receivable),
                        received: toNum(payload?.totals?.received),
                        balance: toNum(payload?.totals?.balance),
                    },
                });
            })
            .catch(() => {
                if (active) {
                    setData({ categories: [], totals: { receivable: 0, received: 0, balance: 0 } });
                    setError('Unable to fetch collection sheet. Please try again.');
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [projectUuid, dateRange, mode]);

    const overallRate = useMemo(
        () => calcRate(data.totals.received, data.totals.receivable),
        [data.totals.received, data.totals.receivable],
    );

    const handleExport = () => {
        if (!data.categories.length) return;

        const csv = buildCsv(data);
        // BOM so Excel opens UTF-8 correctly
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const start = dateRange?.[0]?.format('YYYY-MM-DD') || 'start';
        const end = dateRange?.[1]?.format('YYYY-MM-DD') || 'end';

        const link = document.createElement('a');
        link.href = url;
        link.download = `collection-sheet_${start}_to_${end}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const pickerShortcuts = useMemo(() => {
        const now = dayjs();
        const prevMonth = now.subtract(1, 'month');

        return [
            {
                label: 'First Quarter',
                getValue: () => [now.month(0).startOf('month'), now.month(2).endOf('month')] as DateRange<Dayjs>,
            },
            {
                label: 'Second Quarter',
                getValue: () => [now.month(3).startOf('month'), now.month(5).endOf('month')] as DateRange<Dayjs>,
            },
            {
                label: 'Third Quarter',
                getValue: () => [now.month(6).startOf('month'), now.month(8).endOf('month')] as DateRange<Dayjs>,
            },
            {
                label: 'Fourth Quarter',
                getValue: () => [now.month(9).startOf('month'), now.month(11).endOf('month')] as DateRange<Dayjs>,
            },
            {
                label: 'Current Quarter',
                getValue: () => getCurrentQuarterRange(now),
            },
            {
                label: 'This Month',
                getValue: () => [now.startOf('month'), now.endOf('month')] as DateRange<Dayjs>,
            },
            {
                label: 'Last Month',
                getValue: () => [prevMonth.startOf('month'), prevMonth.endOf('month')] as DateRange<Dayjs>,
            },
            {
                label: 'Annual',
                getValue: () => [now.startOf('year'), now.endOf('year')] as DateRange<Dayjs>,
            },
        ];
    }, []);

    return (
        <>
            <PageTitle title="Collection Sheet" />

            <Card sx={{ mb: 3 }}>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Grid container spacing={3} alignItems="center">
                        <Grid size={{ xs: 12, sm: 6, md: 5 }}>
                            <LocalizationProvider dateAdapter={AdapterDayjs}>
                                <DateRangePicker
                                    slots={{ field: SingleInputDateRangeField }}
                                    value={dateRange}
                                    onChange={(values) => setDateRange(values)}
                                    format="MMM DD, YYYY"
                                    label="Date Range"
                                    slotProps={{
                                        textField: {
                                            fullWidth: true,
                                            size: 'small',
                                            variant: 'standard',
                                        },
                                        shortcuts: {
                                            items: pickerShortcuts,
                                        },
                                    }}
                                />
                            </LocalizationProvider>
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 5 }}>
                            <FormControl>
                                <FormLabel id="collection-mode-label">Mode</FormLabel>
                                <RadioGroup
                                    row
                                    aria-labelledby="collection-mode-label"
                                    name="mode"
                                    value={mode}
                                    onChange={(event) => setMode(event.target.value as CollectionMode)}
                                >
                                    {MODE_OPTIONS.map((opt) => (
                                        <FormControlLabel
                                            key={opt.value}
                                            value={opt.value}
                                            control={<Radio size="small" />}
                                            label={opt.label}
                                        />
                                    ))}
                                </RadioGroup>
                            </FormControl>
                        </Grid>

                        <Grid size={{ xs: 12, md: 2 }} sx={{ textAlign: { xs: 'left', md: 'right' } }}>
                            <Button
                                size="small"
                                startIcon={<DownloadIcon />}
                                onClick={handleExport}
                                disabled={loading || !data.categories.length}
                            >
                                Export
                            </Button>
                        </Grid>
                    </Grid>
                </CardContent>
            </Card>

            {error ? (
                <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                </Alert>
            ) : null}

            {loading ? (
                <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
                    <CircularProgress size={32} />
                </Box>
            ) : (
                <>
                    {/* ── Totals Summary Cards ── */}
                    <Grid container spacing={2.5} sx={{ mb: 3 }}>
                        <Grid size={{ xs: 12, sm: 4 }}>
                            <SummaryCard
                                label="Total Receivable"
                                value={displayAmount(currencyCode, data.totals.receivable)}
                                subtitle={`${data.categories.length} ${data.categories.length === 1 ? 'category' : 'categories'}`}
                                color="primary"
                                icon={<AccountBalanceWalletOutlinedIcon />}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 4 }}>
                            <SummaryCard
                                label="Total Received"
                                value={displayAmount(currencyCode, data.totals.received)}
                                subtitle={`${overallRate.toFixed(1)}% collected`}
                                color="success"
                                icon={<CheckCircleOutlineRoundedIcon />}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 4 }}>
                            <SummaryCard
                                label="Total Balance"
                                value={displayAmount(currencyCode, data.totals.balance)}
                                subtitle={`${(100 - overallRate).toFixed(1)}% remaining`}
                                color="warning"
                                icon={<PendingActionsRoundedIcon />}
                            />
                        </Grid>
                    </Grid>

                    {/* ── Category & Block Breakdown Cards ── */}
                    {!data.categories.length && !error ? (
                        <Card variant="outlined">
                            <CardContent sx={{ py: 5, textAlign: 'center' }}>
                                <Typography color="text.secondary">
                                    No collection records found for the selected date range.
                                </Typography>
                            </CardContent>
                        </Card>
                    ) : (
                        <Grid container spacing={2.5}>
                            {data.categories.map((category) => {
                                const catRate = calcRate(category.received, category.receivable);
                                return (
                                    <Grid key={category.uuid} size={{ xs: 12, lg: 6 }}>
                                        <Card
                                            variant="outlined"
                                            sx={{
                                                height: '100%',
                                                borderRadius: 2.5,
                                                transition: 'box-shadow 0.2s ease',
                                                '&:hover': { boxShadow: 3 },
                                            }}
                                        >
                                            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                                                {/* Category Header */}
                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    justifyContent="space-between"
                                                    spacing={2}
                                                    sx={{ mb: 2 }}
                                                >
                                                    <Stack direction="row" alignItems="center" spacing={1.5}>
                                                        <Box
                                                            sx={{
                                                                width: 38,
                                                                height: 38,
                                                                borderRadius: 1.5,
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
                                                                color: 'primary.main',
                                                            }}
                                                        >
                                                            <CategoryOutlinedIcon fontSize="small" />
                                                        </Box>
                                                        <Box>
                                                            <Typography variant="h6" fontWeight={600} lineHeight={1.2}>
                                                                {category.name}
                                                            </Typography>
                                                            <Typography variant="caption" color="text.secondary">
                                                                {category.blocks?.length || 0}{' '}
                                                                {category.blocks?.length === 1 ? 'block' : 'blocks'}
                                                            </Typography>
                                                        </Box>
                                                    </Stack>

                                                    <Chip
                                                        label={`${catRate.toFixed(1)}% Collected`}
                                                        size="small"
                                                        color={
                                                            catRate >= 100
                                                                ? 'success'
                                                                : catRate > 0
                                                                  ? 'primary'
                                                                  : 'default'
                                                        }
                                                    />
                                                </Stack>

                                                {/* Category Totals */}
                                                <Grid container spacing={2} sx={{ mb: 1.5 }}>
                                                    <Grid size={{ xs: 4 }}>
                                                        <MetricStat
                                                            label="Receivable"
                                                            value={displayAmount(currencyCode, category.receivable)}
                                                        />
                                                    </Grid>
                                                    <Grid size={{ xs: 4 }}>
                                                        <MetricStat
                                                            label="Received"
                                                            value={displayAmount(currencyCode, category.received)}
                                                            color="success.main"
                                                        />
                                                    </Grid>
                                                    <Grid size={{ xs: 4 }}>
                                                        <MetricStat
                                                            label="Balance"
                                                            value={displayAmount(currencyCode, category.balance)}
                                                            color={category.balance > 0 ? 'warning.main' : 'text.primary'}
                                                        />
                                                    </Grid>
                                                </Grid>

                                                <LinearProgress
                                                    variant="determinate"
                                                    value={catRate}
                                                    color={catRate >= 100 ? 'success' : 'primary'}
                                                    sx={{ height: 6, borderRadius: 3, mb: 2.5 }}
                                                />

                                                {/* Blocks Breakdown */}
                                                {category.blocks?.length > 0 && (
                                                    <>
                                                        <Divider sx={{ mb: 2 }} />
                                                        <Stack
                                                            direction="row"
                                                            alignItems="center"
                                                            spacing={0.75}
                                                            sx={{ mb: 1.5 }}
                                                        >
                                                            <Typography
                                                                variant="caption"
                                                                fontWeight={600}
                                                                color="text.secondary"
                                                                sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}
                                                            >
                                                                Blocks Breakdown
                                                            </Typography>
                                                        </Stack>

                                                        <Stack spacing={1.25}>
                                                            {category.blocks.map((block) => {
                                                                const blockRate = calcRate(block.received, block.receivable);
                                                                return (
                                                                    <Box
                                                                        key={block.uuid}
                                                                        sx={{
                                                                            p: 1.5,
                                                                            borderRadius: 1.5,
                                                                            bgcolor: 'action.hover',
                                                                        }}
                                                                    >
                                                                        <Stack
                                                                            direction="row"
                                                                            alignItems="center"
                                                                            justifyContent="space-between"
                                                                            sx={{ mb: 1 }}
                                                                        >
                                                                            <Typography variant="body2" fontWeight={600}>
                                                                                {block.name}
                                                                            </Typography>
                                                                            <Typography variant="caption" color="text.secondary">
                                                                                {blockRate.toFixed(1)}%
                                                                            </Typography>
                                                                        </Stack>
                                                                        <Grid container spacing={1}>
                                                                            <Grid size={{ xs: 4 }}>
                                                                                <MetricStat
                                                                                    label="Receivable"
                                                                                    value={displayAmount(currencyCode, block.receivable)}
                                                                                />
                                                                            </Grid>
                                                                            <Grid size={{ xs: 4 }}>
                                                                                <MetricStat
                                                                                    label="Received"
                                                                                    value={displayAmount(currencyCode, block.received)}
                                                                                    color="success.main"
                                                                                />
                                                                            </Grid>
                                                                            <Grid size={{ xs: 4 }}>
                                                                                <MetricStat
                                                                                    label="Balance"
                                                                                    value={displayAmount(currencyCode, block.balance)}
                                                                                    color={block.balance > 0 ? 'warning.main' : 'text.primary'}
                                                                                />
                                                                            </Grid>
                                                                        </Grid>
                                                                    </Box>
                                                                );
                                                            })}
                                                        </Stack>
                                                    </>
                                                )}
                                            </CardContent>
                                        </Card>
                                    </Grid>
                                );
                            })}
                        </Grid>
                    )}
                </>
            )}
        </>
    );
}