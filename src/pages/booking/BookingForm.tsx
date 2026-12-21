import { useContext, useEffect, useState } from 'react';
import {
    Box, Card, CardContent, Typography,
    FormControl, InputLabel, Select, MenuItem, FormHelperText,
    InputAdornment, Divider,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Chip, Alert, Switch, FormControlLabel, FormLabel, Radio, RadioGroup, alpha, Checkbox
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import LoadingButton from '@mui/lab/LoadingButton';
import { useForm, Controller, useWatch } from 'react-hook-form';
import FormInput from '../../components/FormInput';
import ProgressBar from '../../components/ProgressBar';
import { GetPlots } from '../../services/plot.service';
import { GetCategories } from '../../services/category.service';
import { PaymentMethod } from '../../services/payment.service';
import { AdminContext } from '../../hooks/AdminContext';
import { TENURE_OPTIONS, INSTALLMENT_TYPE, type TypeColor } from '../../utils/constants';
import dayjs from 'dayjs';
import {
    PreviewInstallmentPlan,
    CreateBooking,
    type InstallmentPlanItem,
} from '../../services/booking.service';

type Props = {
    data?: any;
    tokenLocked?: boolean;
    callback: (data: any, customerUuid: string | null) => void;
    btnLabel: string;
    loading: boolean;
    formLoader?: boolean;
    loadError?: string;
};

type CategoryOption = { id?: string; uuid?: string; name: string };

function n(val: any) {
    const v = parseFloat(val);
    return isNaN(v) ? 0 : v;
}

const DUE_DAY_OPTIONS = Array.from({ length: 28 }, (_, i) => i + 1);

const PAY_FLAGS = [
    { name: 'payAllocation', label: 'Allocation Paid' },
    { name: 'payConfirmation', label: 'Confirmation Paid' },
    { name: 'payStartOfWork', label: 'Start of Work Paid' },
] as const;

const POSSESSION_OPTIONS = [
    { value: false, label: 'Installments' },
    { value: true, label: 'After Installments' },
];

const getTypeMeta = (type: string) => {
    const key = String(type || '');
    return INSTALLMENT_TYPE[key] || { label: String(type || 'Monthly'), color: 'default' as TypeColor };
};

function BookingForm({
    data = {},
    tokenLocked = false,
    callback,
    btnLabel,
    loading,
    formLoader = false,
    loadError = '',
}: Props) {
    const adminContext: any = useContext(AdminContext);
    const projectUuid = adminContext.projectUuid;
    const currencyCode = adminContext.projects?.find(
        (p: any) => p.uuid === projectUuid
    )?.currencyCode || '';

    const [categories, setCategories] = useState<CategoryOption[]>([]);
    const [categoriesLoading, setCategoriesLoading] = useState(false);
    const [categoryId, setCategoryId] = useState('');
    const blockId = data.plot?.block?.uuid || data.plot?.block?.id || '';
    const [plots, setPlots] = useState<any[]>([]);
    const [plotsLoading, setPlotsLoading] = useState(false);
    const [plotPrice, setPlotPrice] = useState<number>(0);
    const [installments, setInstallments] = useState<InstallmentPlanItem[]>([]);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState('');
    const [submitLoading, setSubmitLoading] = useState(false);
    const [submitError, setSubmitError] = useState('');

    const defaultValues = {
        plotId: '',
        tokenAmount: '',
        bookingAmount: '',
        allocationAmount: '',
        confirmationAmount: '',
        startOfWorkAmount: '',
        onPossessionAmount: '',
        quarterlyAmount: '',
        discountAmount: '',
        tenure: '',
        dueDayOfMonth: 1,
        payAllocation: false,
        payConfirmation: false,
        payStartOfWork: false,
        payPossession: false,
        isFirstHalf: true,
        paymentMethod: '',
        transactionNo: '',
        chequeNo: '',
    };

    const { control, handleSubmit, reset, setValue } = useForm({
        mode: 'onChange',
        defaultValues: Object.keys(data).length === 0 ? defaultValues : {
            plotId: data.plot?.uuid || data.plot?.id || '',
            tokenAmount: data.tokenAmount || '',
            bookingAmount: data.bookingAmount || '',
            allocationAmount: data.allocationAmount || '',
            confirmationAmount: data.confirmationAmount || '',
            startOfWorkAmount: data.startOfWorkAmount || '',
            onPossessionAmount: data.onPossessionAmount || '',
            quarterlyAmount: data.quarterlyAmount || '',
            discountAmount: data.discountAmount || '',
            tenure: data.tenure || '',
            dueDayOfMonth: data.dueDayOfMonth || 1,
            payAllocation: data.payAllocation || false,
            payConfirmation: data.payConfirmation || false,
            payStartOfWork: data.payStartOfWork || false,
            payPossession: data.payPossession || false,
            isFirstHalf: data.plot?.firstHalfPerc != null ? (data.isFirstHalf ?? true) : false,
            paymentMethod: data.paymentMethod || '',
            transactionNo: data.transactionNo || '',
            chequeNo: data.chequeNo || '',
        },
    });

    const watched = useWatch({ control });
    const possessionAfterInstallments = Boolean(watched.payPossession);
    const paymentMethod = watched.paymentMethod;

    const selectedPlot =
        plots.find((p) => (p.uuid || p.id) === watched.plotId) ||
        ((data.plot?.uuid || data.plot?.id) === watched.plotId ? data.plot : null);
    const hasFirstHalfPerc = selectedPlot?.firstHalfPerc != null;

    useEffect(() => {
        if (!watched.plotId) return;
        setValue('isFirstHalf', hasFirstHalfPerc);
    }, [watched.plotId, hasFirstHalfPerc, setValue]);

    useEffect(() => {
        let active = true;

        if (tokenLocked) {
            setCategories([]);
            setCategoriesLoading(false);
            return () => { active = false; };
        }

        setCategories([]);
        setCategoryId('');
        setValue('plotId', '');
        setPlotPrice(0);

        if (!projectUuid) {
            setCategoriesLoading(false);
            return () => { active = false; };
        }

        setCategoriesLoading(true);
        GetCategories({ projectUuid })
            .then((items) => { if (active) setCategories(items); })
            .catch(() => { if (active) setCategories([]); })
            .finally(() => { if (active) setCategoriesLoading(false); });

        return () => { active = false; };
    }, [projectUuid, setValue, tokenLocked]);

    useEffect(() => {
        let active = true;

        if (tokenLocked || !projectUuid || !categoryId) {
            setPlots([]);
            setPlotsLoading(false);
            return () => { active = false; };
        }

        setPlotsLoading(true);
        GetPlots({ page: 1, limit: 200 }, {
            projectUuid,
            categoryUuid: categoryId,
            status: 'ACTIVE',
        }).then((res) => {
            if (active) setPlots(res.list || []);
        }).catch(() => {
            if (active) setPlots([]);
        }).finally(() => {
            if (active) setPlotsLoading(false);
        });

        return () => { active = false; };
    }, [categoryId, projectUuid, tokenLocked]);

    useEffect(() => {
        if (Object.keys(data).length) {
            if (data.plot) {
                setPlotPrice(Number(data.plot.price || 0));
                const editCategoryId = data.plot.category?.uuid || data.plot.category?.id;
                if (editCategoryId) setCategoryId(editCategoryId);
            }
            const plotHasFirstHalfPerc = data.plot?.firstHalfPerc != null;
            reset({
                plotId: data.plot?.uuid || data.plot?.id || '',
                tokenAmount: data.tokenAmount || '',
                bookingAmount: data.bookingAmount || '',
                allocationAmount: data.allocationAmount || '',
                confirmationAmount: data.confirmationAmount || '',
                startOfWorkAmount: data.startOfWorkAmount || '',
                onPossessionAmount: data.onPossessionAmount || '',
                quarterlyAmount: data.quarterlyAmount || '',
                discountAmount: data.discountAmount || '',
                tenure: data.tenure || '',
                dueDayOfMonth: data.dueDayOfMonth || 1,
                payAllocation: data.payAllocation || false,
                payConfirmation: data.payConfirmation || false,
                payStartOfWork: data.payStartOfWork || false,
                payPossession: data.payPossession || false,
                isFirstHalf: plotHasFirstHalfPerc ? (data.isFirstHalf ?? true) : false,
            });
        }
    }, [data, reset]);

    const handlePlotChange = (plotId: string) => {
        const plot = plots.find((p) => (p.uuid || p.id) === plotId);
        setPlotPrice(plot?.price || 0);
        setValue('plotId', plotId);
    };

    const isPreviewReady = Boolean(
        projectUuid
        && categoryId
        && watched.plotId
        && watched.tokenAmount !== ''
        && watched.bookingAmount !== ''
        && watched.allocationAmount !== ''
        && watched.confirmationAmount !== ''
        && watched.startOfWorkAmount !== ''
        && (!possessionAfterInstallments || watched.onPossessionAmount !== '')
        && watched.quarterlyAmount !== ''
        && n(watched.tenure) > 0,
    );

    useEffect(() => {
        setInstallments([]);
        setPreviewError('');
    }, [
        categoryId,
        watched.plotId,
        watched.tokenAmount,
        watched.bookingAmount,
        watched.allocationAmount,
        watched.confirmationAmount,
        watched.startOfWorkAmount,
        watched.onPossessionAmount,
        watched.payAllocation,
        watched.payConfirmation,
        watched.payStartOfWork,
        watched.payPossession,
        watched.quarterlyAmount,
        watched.discountAmount,
        watched.tenure,
    ]);

    const discountAmount = n(watched.discountAmount);
    const effectivePlotPrice = Math.max(0, plotPrice - discountAmount);

    const totalUpfront = n(watched.tokenAmount)
        + n(watched.bookingAmount)
        + n(Boolean(watched.payAllocation) ? watched.allocationAmount : 0)
        + n(Boolean(watched.payConfirmation) ? watched.confirmationAmount : 0)
        + n(Boolean(watched.payStartOfWork) ? watched.startOfWorkAmount : 0);

    const fixedTotal = totalUpfront
        + n(possessionAfterInstallments ? watched.onPossessionAmount : 0);

    const installmentTotal = installments.reduce((s, r) => s + r.amount, 0);
    const grandTotal = fixedTotal + installmentTotal;

    const fmt = (val: number) => `${currencyCode} ${Number(val).toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;

    const hasTokenUuid = Boolean(data.tokenUuid);

    const previewInstallments = () => {
        if (!isPreviewReady) return;
        setPreviewLoading(true);
        setPreviewError('');
        PreviewInstallmentPlan({
            projectUuid,
            categoryUuid: categoryId,
            plotUuid: watched.plotId as string,
            tokenAmount: n(watched.tokenAmount),
            bookingAmount: n(watched.bookingAmount),
            allocationAmount: n(watched.allocationAmount),
            confirmationAmount: n(watched.confirmationAmount),
            startOfWorkAmount: n(watched.startOfWorkAmount),
            onPossessionAmount: possessionAfterInstallments ? n(watched.onPossessionAmount) : 0,
            quarterlyAmount: n(watched.quarterlyAmount),
            discountAmount: n(watched.discountAmount),
            tenure: n(watched.tenure),
            dueDayOfMonth: n(watched.dueDayOfMonth),
            payAllocation: Boolean(watched.payAllocation),
            payConfirmation: Boolean(watched.payConfirmation),
            payStartOfWork: Boolean(watched.payStartOfWork),
            payPossession: possessionAfterInstallments,
        }).then((response) => {
            if (!response.status) {
                setInstallments([]);
                setPreviewError(response.message || 'Unable to generate installment plan.');
                return;
            }
            setInstallments(response.data || []);
        }).catch(() => {
            setInstallments([]);
            setPreviewError('Unable to generate installment plan. Please try again.');
        }).finally(() => setPreviewLoading(false));
    };

    const onSubmit = async (formData: any) => {
        if (!hasTokenUuid) return;
        setSubmitError('');
        setSubmitLoading(true);
        const payPossession = Boolean(formData.payPossession);
        try {
            const payload: any = {
                ...(projectUuid ? { projectUuid } : {}),
                ...(data.customer?.uuid ? { customerUuid: data.customer.uuid } : {}),
                tokenUuid: data.tokenUuid,
                categoryUuid: categoryId,
                plotUuid: formData.plotId,
                tokenAmount: n(formData.tokenAmount),
                bookingAmount: n(formData.bookingAmount),
                allocationAmount: n(formData.allocationAmount),
                confirmationAmount: n(formData.confirmationAmount),
                startOfWorkAmount: n(formData.startOfWorkAmount),
                onPossessionAmount: payPossession ? n(formData.onPossessionAmount) : 0,
                quarterlyAmount: n(formData.quarterlyAmount),
                discountAmount: n(formData.discountAmount),
                tenure: n(formData.tenure),
                dueDayOfMonth: n(formData.dueDayOfMonth),
                payAllocation: Boolean(formData.payAllocation),
                payConfirmation: Boolean(formData.payConfirmation),
                payStartOfWork: Boolean(formData.payStartOfWork),
                isFirstHalf: hasFirstHalfPerc ? Boolean(formData.isFirstHalf) : false,
                payPossession,
            };

            if (formData.paymentMethod) {
                payload.paymentMethod = formData.paymentMethod;
                if (formData.paymentMethod === PaymentMethod.online && formData.transactionNo) {
                    payload.transactionNo = formData.transactionNo;
                }
                if (formData.paymentMethod === PaymentMethod.cheque && formData.chequeNo) {
                    payload.chequeNo = formData.chequeNo;
                }
            }

            const response = await CreateBooking(payload);
            if (!response.status) {
                setSubmitError(response.message || 'Failed to create booking.');
                return;
            }
            callback(response, data.customer?.uuid);
        } catch {
            setSubmitError('Failed to create booking. Please try again.');
        } finally {
            setSubmitLoading(false);
        }
    };

    const amountField = (name: string, label: string, required = true) => (
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <Controller
                name={name as any}
                control={control}
                rules={{
                    ...(required ? { required: { value: true, message: `${label} is required` } } : {}),
                    min: { value: 0, message: 'Must be 0 or more' },
                }}
                render={({ field, fieldState: { error } }) => (
                    <FormInput
                        fullWidth
                        type="number"
                        error={error}
                        field={field}
                        value={field.value}
                        label={label}
                        disabled={tokenLocked && name === 'tokenAmount'}
                        inputProps={{ step: '1', min: '0' }}
                        InputProps={currencyCode ? {
                            startAdornment: <InputAdornment position="start">{currencyCode}</InputAdornment>,
                        } : undefined}
                    />
                )}
            />
        </Grid>
    );

    const isExactMatch =
        Math.round(Number(grandTotal) * 100) === Math.round(Number(effectivePlotPrice) * 100);

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            {loadError ? (
                <Alert severity="error" sx={{ mb: 3 }}>{loadError}</Alert>
            ) : null}
            {submitError ? (
                <Alert severity="error" sx={{ mb: 3 }}>{submitError}</Alert>
            ) : null}

            {tokenLocked && data.customer ? (
                <Card sx={{ mb: 3 }}>
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                        <Typography variant="caption" color="text.secondary">Customer</Typography>
                        <Typography variant="h6">
                            {`${data.customer.firstName || ''} ${data.customer.lastName || ''}`.trim() || 'Customer'}
                        </Typography>
                        {data.customer.phoneCode || data.customer.phoneNumber ? (
                            <Typography variant="body2" color="text.secondary">
                                {data.customer.phoneCode || ''} {data.customer.phoneNumber || ''}
                            </Typography>
                        ) : null}
                    </CardContent>
                </Card>
            ) : null}

            {/* ── Category & Plot selection ── */}
            <Card sx={{ mb: 3 }}>
                <ProgressBar formLoader={loading || formLoader} />
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Typography variant="h6" sx={{ mb: 3 }}>Plot</Typography>
                    <Grid container spacing={3} alignItems="flex-end">
                        {tokenLocked ? (
                            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                <FormControl variant="standard" fullWidth disabled>
                                    <InputLabel>Block</InputLabel>
                                    <Select value={blockId} label="Block">
                                        <MenuItem value={blockId}>
                                            {data.plot?.block?.name || 'Selected block'}
                                        </MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                        ) : null}

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <FormControl variant="standard" fullWidth>
                                <InputLabel>Category</InputLabel>
                                <Select
                                    value={categoryId}
                                    label="Category"
                                    disabled={tokenLocked || categoriesLoading}
                                    onChange={(e) => {
                                        setCategoryId(e.target.value);
                                        setValue('plotId', '');
                                        setPlotPrice(0);
                                    }}
                                >
                                    <MenuItem value="">
                                        <em>{categoriesLoading ? 'Loading...' : 'Select category'}</em>
                                    </MenuItem>
                                    {tokenLocked ? (
                                        <MenuItem value={categoryId}>
                                            {data.plot?.category?.name || 'Selected category'}
                                        </MenuItem>
                                    ) : categories.map((c) => (
                                        <MenuItem key={c.uuid || c.id} value={c.uuid || c.id}>
                                            {c.name}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="plotId"
                                control={control}
                                rules={{ required: { value: true, message: 'Plot is required' } }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormControl variant="standard" fullWidth error={!!error}>
                                        <InputLabel>Plot</InputLabel>
                                        <Select
                                            {...field}
                                            label="Plot"
                                            disabled={tokenLocked || !categoryId || plotsLoading}
                                            onChange={(e) => {
                                                field.onChange(e.target.value);
                                                handlePlotChange(e.target.value);
                                            }}
                                        >
                                            <MenuItem value="">
                                                <em>
                                                    {plotsLoading ? 'Loading...'
                                                        : !categoryId ? 'Select category first'
                                                        : 'Select plot'}
                                                </em>
                                            </MenuItem>
                                            {!tokenLocked ? plots.map((p) => (
                                                <MenuItem key={p.uuid || p.id} value={p.uuid || p.id}>
                                                    {p.block?.name}-{p.plotNo}
                                                </MenuItem>
                                            )) : (
                                                <MenuItem value={data.plot?.uuid || data.plot?.id}>
                                                    {data.plot?.block?.name}-{data.plot?.plotNo}
                                                </MenuItem>
                                            )}
                                        </Select>
                                        {error && <FormHelperText sx={{ ml: 0 }}>{error.message}</FormHelperText>}
                                    </FormControl>
                                )}
                            />
                        </Grid>

                        {plotPrice > 0 && (
                            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                <Typography variant="body2" color="text.secondary">Plot Price</Typography>
                                <Typography variant="h6" color="primary" fontWeight={700}>
                                    {fmt(plotPrice)}
                                </Typography>
                            </Grid>
                        )}
                    </Grid>
                </CardContent>
            </Card>

            {/* ── Payment Breakdown ── */}
            <Card sx={{ mb: 3 }}>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Typography variant="h6" sx={{ mb: 3 }}>Payment Breakdown</Typography>
                    <Grid container spacing={3} sx={{ mb: 3 }}>
                        {amountField('tokenAmount', 'Token Amount')}
                        {amountField('bookingAmount', 'Booking Amount')}
                        {amountField('allocationAmount', 'Allocation Amount')}
                        {amountField('confirmationAmount', 'Confirmation Amount')}
                        {amountField('startOfWorkAmount', 'Start of Work Amount')}

                        {/* Possession: radios, then amount only when "After Installments" */}
                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="payPossession"
                                control={control}
                                render={({ field }) => (
                                    <FormControl>
                                        <FormLabel>On Possession</FormLabel>
                                        <RadioGroup
                                            row
                                            value={String(Boolean(field.value))}
                                            onChange={(e) => {
                                                const next = e.target.value === 'true';
                                                field.onChange(next);
                                                if (!next) setValue('onPossessionAmount', '');
                                            }}
                                        >
                                            {POSSESSION_OPTIONS.map((opt) => (
                                                <FormControlLabel
                                                    key={String(opt.value)}
                                                    value={String(opt.value)}
                                                    control={<Radio size="small" />}
                                                    label={opt.label}
                                                />
                                            ))}
                                        </RadioGroup>
                                    </FormControl>
                                )}
                            />
                        </Grid>
                        {possessionAfterInstallments && amountField('onPossessionAmount', 'On Possession Amount')}

                        {amountField('quarterlyAmount', 'Quarterly Amount')}
                        {amountField('discountAmount', 'Discount Amount', false)}

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="tenure"
                                control={control}
                                rules={{ required: { value: true, message: 'Tenure is required' } }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormControl variant="standard" fullWidth error={!!error}>
                                        <InputLabel>Tenure</InputLabel>
                                        <Select {...field} label="Tenure">
                                            <MenuItem value=""><em>Select tenure</em></MenuItem>
                                            {TENURE_OPTIONS.map((opt) => (
                                                <MenuItem key={opt.value} value={opt.value}>
                                                    {opt.label}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                        {error && <FormHelperText sx={{ ml: 0 }}>{error.message}</FormHelperText>}
                                    </FormControl>
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="dueDayOfMonth"
                                control={control}
                                rules={{
                                    required: { value: true, message: 'Due day is required' },
                                    min: { value: 1, message: 'Must be between 1 and 28' },
                                    max: { value: 28, message: 'Must be between 1 and 28' },
                                }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormControl variant="standard" fullWidth error={!!error}>
                                        <InputLabel>Installment Due Day</InputLabel>
                                        <Select {...field} label="Installment Due Day">
                                            {DUE_DAY_OPTIONS.map((day) => (
                                                <MenuItem key={day} value={day}>{day}</MenuItem>
                                            ))}
                                        </Select>
                                        {error && <FormHelperText sx={{ ml: 0 }}>{error.message}</FormHelperText>}
                                    </FormControl>
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="paymentMethod"
                                control={control}
                                render={({ field, fieldState: { error } }) => (
                                    <FormControl variant="standard" fullWidth error={!!error}>
                                        <InputLabel>Payment Method</InputLabel>
                                        <Select {...field} label="Payment Method">
                                            <MenuItem value=""><em>None</em></MenuItem>
                                            <MenuItem value={PaymentMethod.cash}>Cash</MenuItem>
                                            <MenuItem value={PaymentMethod.online}>Online</MenuItem>
                                            <MenuItem value={PaymentMethod.cheque}>Cheque</MenuItem>
                                        </Select>
                                    </FormControl>
                                )}
                            />
                        </Grid>

                        {paymentMethod === PaymentMethod.online && (
                            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                <Controller
                                    name="transactionNo"
                                    control={control}
                                    rules={{
                                        required: { value: true, message: 'Transaction no. is required' },
                                    }}
                                    render={({ field, fieldState: { error } }) => (
                                        <FormInput
                                            fullWidth
                                            error={error}
                                            field={field}
                                            value={field.value}
                                            label="Transaction no."
                                        />
                                    )}
                                />
                            </Grid>
                        )}

                        {paymentMethod === PaymentMethod.cheque && (
                            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                <Controller
                                    name="chequeNo"
                                    rules={{
                                        required: { value: true, message: 'Cheque no. is required' },
                                    }}
                                    control={control}
                                    render={({ field, fieldState: { error } }) => (
                                        <FormInput
                                            fullWidth
                                            error={error}
                                            field={field}
                                            value={field.value}
                                            label="Cheque no."
                                        />
                                    )}
                                />
                            </Grid>
                        )}

                        {hasFirstHalfPerc && (
                            <Grid size={{ xs: 12, sm: 6, md: 4 }} sx={{ display: 'flex', alignItems: 'center' }}>
                                <Controller
                                    name="isFirstHalf"
                                    control={control}
                                    render={({ field }) => (
                                        <FormControlLabel
                                            control={
                                                <Checkbox
                                                    checked={Boolean(field.value)}
                                                    onChange={(event) => field.onChange(event.target.checked)}
                                                />
                                            }
                                            label="First Half"
                                        />
                                    )}
                                />
                            </Grid>
                        )}
                    </Grid>

                    {/* ── Payment Status Switches (bottom of form) ── */}
                    <Grid container spacing={2}>
                        {PAY_FLAGS.map(({ name, label }) => (
                            <Grid key={name} size={{ xs: 12, sm: 6, md: 3 }}>
                                <Controller
                                    name={name}
                                    control={control}
                                    render={({ field }) => (
                                        <FormControlLabel
                                            control={
                                                <Switch
                                                    checked={Boolean(field.value)}
                                                    onChange={(e) => field.onChange(e.target.checked)}
                                                />
                                            }
                                            label={label}
                                        />
                                    )}
                                />
                            </Grid>
                        ))}
                    </Grid>

                    {previewError ? <Alert severity="error" sx={{ mt: 3 }}>{previewError}</Alert> : null}
                    <Box sx={{ mt: 3, textAlign: { xs: 'center', sm: 'right' } }}>
                        <LoadingButton
                            type="button"
                            variant="outlined"
                            loading={previewLoading}
                            disabled={!isPreviewReady || previewLoading || Boolean(loadError)}
                            onClick={previewInstallments}
                            sx={{ width: { xs: '100%', sm: 'auto' } }}
                        >
                            Preview Installment Plan
                        </LoadingButton>
                    </Box>

                    {plotPrice > 0 && fixedTotal > 0 && (
                        <Box sx={{ mt: 3, p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
                            <Grid container spacing={2}>
                                <Grid size={{ xs: 6, sm: 2.4 }}>
                                    <Typography variant="caption" color="text.secondary">Plot Price</Typography>
                                    <Typography variant="body2" fontWeight={600}>{fmt(effectivePlotPrice)}</Typography>
                                </Grid>
                                <Grid size={{ xs: 6, sm: 2.4 }}>
                                    <Typography variant="caption" color="text.secondary">Fixed Payments</Typography>
                                    <Typography variant="body2" fontWeight={600}>{fmt(fixedTotal)}</Typography>
                                </Grid>
                                <Grid size={{ xs: 6, sm: 2.4 }}>
                                    <Typography variant="caption" color="text.secondary">Total Upfront</Typography>
                                    <Typography variant="body2" fontWeight={600}>{fmt(totalUpfront)}</Typography>
                                </Grid>
                                <Grid size={{ xs: 6, sm: 2.4 }}>
                                    <Typography variant="caption" color="text.secondary">Installments Total</Typography>
                                    <Typography variant="body2" fontWeight={600}>{fmt(installmentTotal)}</Typography>
                                </Grid>
                                <Grid size={{ xs: 6, sm: 2.4 }}>
                                    <Typography variant="caption" color="text.secondary">Grand Total</Typography>
                                    <Typography
                                        variant="body2"
                                        fontWeight={700}
                                        color={isExactMatch ? 'success.main' : 'error.main'}
                                    >
                                        {fmt(grandTotal)}
                                    </Typography>
                                </Grid>
                            </Grid>
                        </Box>
                    )}
                </CardContent>
            </Card>

            {/* ── Installment Schedule ── */}
            {installments.length > 0 && (
                <Card sx={{ mb: 3 }}>
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                        <Typography variant="h6" sx={{ mb: 2 }}>
                            Monthly Installment Schedule
                            <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                                ({installments.length} installments)
                            </Typography>
                        </Typography>
                        <Divider sx={{ mb: 2 }} />
                        <TableContainer>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell sx={{ fontWeight: 700 }}>Month</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Amount</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {installments.map((row) => {
                                        const meta = getTypeMeta(row.type);
                                        const highlighted = meta.color !== 'default';
                                        return (
                                            <TableRow
                                                key={`${row.dueDate}-${row.type}`}
                                                sx={highlighted ? {
                                                    bgcolor: (theme) => alpha(theme.palette[meta.color as 'warning'].main, 0.08),
                                                } : undefined}
                                            >
                                                <TableCell sx={{ fontWeight: 500 }}>{dayjs(row.dueDate).format('D MMM YYYY')}</TableCell>
                                                <TableCell sx={{ fontWeight: highlighted ? 700 : 400 }}>
                                                    {fmt(row.amount)}
                                                </TableCell>
                                                <TableCell>
                                                    <Chip label={meta.label} color={meta.color} size="small" />
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                    <TableRow sx={{ bgcolor: 'action.selected' }}>
                                        <TableCell sx={{ fontWeight: 700 }}>Total</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>{fmt(installmentTotal)}</TableCell>
                                        <TableCell />
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </CardContent>
                </Card>
            )}
            <Box sx={{ mt: 1, textAlign: { xs: 'center', md: 'right' } }}>
                <LoadingButton
                    variant="contained"
                    type="submit"
                    loading={submitLoading}
                    disabled={submitLoading || formLoader || Boolean(loadError) || !hasTokenUuid}
                    sx={{ width: { xs: '100%', sm: 'auto' } }}
                >
                    {btnLabel}
                </LoadingButton>
            </Box>
        </form>
    );
}

export default BookingForm;