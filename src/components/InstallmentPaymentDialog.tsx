import { useEffect, useState } from 'react';
import {
    Alert, Box, Button, Checkbox, CircularProgress, Dialog, DialogActions,
    DialogContent, DialogTitle, Divider, FormControl, FormControlLabel,
    FormHelperText, IconButton, InputAdornment, InputLabel, MenuItem, Select,
    Stack, Switch, Typography, alpha,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import LoadingButton from '@mui/lab/LoadingButton';
import { Controller, useForm } from 'react-hook-form';
import { PaymentMethod, PaymentMethodLabel } from '../services/payment.service';
import FormInput from './FormInput';
import { displayAmount } from '../utils/format';

type PaymentFormData = {
    paymentMethod: PaymentMethod | '';
    transactionNo: string;
    chequeNo: string;
    payFull: boolean;
    amount: string;
    isFirstHalf: boolean;
};

type Props = {
    open: boolean;
    installment: any | null;
    booking: any | null;
    totalInstallments?: number;
    currencyCode: string;
    loading: boolean;
    onClose: () => void;
    onSubmit: (data: PaymentFormData) => Promise<void>;
};

export default function InstallmentPaymentDialog({
    open,
    installment,
    booking,
    totalInstallments,
    currencyCode,
    loading,
    onClose,
    onSubmit,
}: Props) {
    const [submitError, setSubmitError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const installmentAmount = Number(installment?.amount || 0);
    const hasLedgerAmount =
        installment?.ledgerAmount != null && Number(installment.ledgerAmount) > 0;
    const ledgerAmount = hasLedgerAmount ? Number(installment.ledgerAmount) : 0;
    const totalDue = installment ? (installmentAmount + ledgerAmount).toString() : '0';

    const expectedTotalInstallments =
        typeof totalInstallments === 'number' && totalInstallments > 0
            ? totalInstallments
            : Number(booking?.tenureMonths || 0);

    const isLastInstallment = Boolean(
        installment &&
        expectedTotalInstallments > 0 &&
        Number(installment.installmentNumber) === expectedTotalInstallments,
    );

    const hasFirstHalfPerc =
        booking?.firstHalfPerc != null && Number(booking.firstHalfPerc) > 0;

    const defaultValues: PaymentFormData = {
        paymentMethod: '',
        transactionNo: '',
        chequeNo: '',
        payFull: true,
        amount: '',
        isFirstHalf: hasFirstHalfPerc,
    };

    const { control, handleSubmit, watch, reset, setValue } = useForm<PaymentFormData>({
        mode: 'onChange',
        defaultValues,
    });

    const paymentMethod = watch('paymentMethod');
    const payFull = isLastInstallment ? true : watch('payFull');
    const amount = watch('amount');

    useEffect(() => {
        if (open) {
            reset({
                ...defaultValues,
                payFull: true,
                amount: '',
                isFirstHalf: hasFirstHalfPerc,
            });
            setSubmitError('');
        }
    }, [open, reset, hasFirstHalfPerc, isLastInstallment]);

    useEffect(() => {
        if (isLastInstallment) {
            setValue('payFull', true, { shouldValidate: true });
            setValue('amount', '', { shouldValidate: true });
        }
    }, [isLastInstallment, setValue]);

    useEffect(() => {
        reset((formData) => ({
            ...formData,
            payFull: isLastInstallment ? true : formData.payFull,
            amount: isLastInstallment ? '' : formData.amount,
            transactionNo: '',
            chequeNo: '',
        }));
    }, [paymentMethod, reset, isLastInstallment]);

    const validateAmount = (value: string): boolean | string => {
        if (payFull) return true;
        if (!value) return 'Amount is required when paying a partial amount';

        const amountMinor = Math.round(Number(value) * 100);
        const maxMinor = Math.round(Number(totalDue) * 100);

        if (amountMinor <= 0) return 'Amount must be greater than 0';
        if (amountMinor > maxMinor + 99) {
            return `Amount cannot exceed ${currencyCode} ${(maxMinor / 100).toFixed(2)}`;
        }
        return true;
    };

    const handleFormSubmit = async (formData: PaymentFormData) => {
        setSubmitError('');
        setIsSubmitting(true);
        try {
            await onSubmit({
                ...formData,
                payFull: isLastInstallment ? true : Boolean(formData.payFull),
                amount: isLastInstallment ? '' : formData.amount,
                isFirstHalf: hasFirstHalfPerc ? Boolean(formData.isFirstHalf) : false,
            });
        } catch (error: any) {
            setSubmitError(error?.message || 'Unable to process payment. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!installment || !booking) {
        return null;
    }

    const busy = loading || isSubmitting;
    const payButtonLabel = payFull
        ? `Pay ${displayAmount(currencyCode, totalDue)}`
        : amount && Number(amount) > 0
            ? `Pay ${displayAmount(currencyCode, amount)}`
            : 'Confirm Payment';

    return (
        <Dialog
            open={open}
            onClose={() => !busy && onClose()}
            maxWidth="xs"
            fullWidth
            PaperProps={{
                sx: { borderRadius: 2 },
            }}
        >
            <DialogTitle sx={{ px: 3, py: 2 }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
                    <Stack direction="row" alignItems="center" spacing={1.25}>
                        <Box
                            sx={{
                                width: 36,
                                height: 36,
                                borderRadius: 1.5,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
                                color: 'primary.main',
                            }}
                        >
                            <ReceiptLongIcon fontSize="small" />
                        </Box>
                        <Box>
                            <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2}>
                                Pay Installment
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                Installment #{installment.installmentNumber}
                                {booking.plot?.plotNo ? ` • Plot ${booking.plot.plotNo}` : ''}
                            </Typography>
                        </Box>
                    </Stack>
                    <IconButton
                        size="small"
                        onClick={onClose}
                        disabled={busy}
                        aria-label="Close payment dialog"
                    >
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </Stack>
            </DialogTitle>

            <Divider />

            <DialogContent sx={{ px: 3, py: 2.5 }}>
                <Stack spacing={2.5}>
                    {/* Summary Panel */}
                    <Box
                        sx={{
                            p: 2,
                            borderRadius: 1.5,
                            border: '1px solid',
                            borderColor: 'divider',
                            bgcolor: (theme) => alpha(theme.palette.primary.main, 0.03),
                        }}
                    >
                        <Stack spacing={1.25}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                                <Typography variant="body2" color="text.secondary">
                                    Installment Amount
                                </Typography>
                                <Typography variant="body2" fontWeight={600}>
                                    {displayAmount(currencyCode, installmentAmount)}
                                </Typography>
                            </Stack>

                            {hasLedgerAmount && (
                                <Stack direction="row" justifyContent="space-between" alignItems="center">
                                    <Typography variant="body2" color="text.secondary">
                                        Ledger Amount
                                    </Typography>
                                    <Typography variant="body2" fontWeight={600}>
                                        {displayAmount(currencyCode, ledgerAmount)}
                                    </Typography>
                                </Stack>
                            )}

                            <Divider />

                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                                <Typography variant="subtitle2" fontWeight={700}>
                                    Total Due
                                </Typography>
                                <Typography variant="subtitle1" fontWeight={700} color="primary.main">
                                    {displayAmount(currencyCode, totalDue)}
                                </Typography>
                            </Stack>
                        </Stack>
                    </Box>

                    {submitError && (
                        <Alert severity="error" sx={{ borderRadius: 1.5 }}>
                            {submitError}
                        </Alert>
                    )}

                    {loading ? (
                        <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
                            <CircularProgress size={28} />
                        </Box>
                    ) : (
                        <Stack spacing={2}>
                            {/* Pay Full Toggle */}
                            <Box
                                sx={{
                                    px: 1.5,
                                    py: 1,
                                    borderRadius: 1.5,
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                }}
                            >
                                <Box>
                                    <Typography variant="body2" fontWeight={600}>
                                        Pay Full Amount
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {isLastInstallment
                                            ? 'Final installment must be paid in full'
                                            : payFull
                                                ? 'Full remaining balance will be recorded'
                                                : 'Enter a custom partial payment below'}
                                    </Typography>
                                </Box>
                                <Controller
                                    name="payFull"
                                    control={control}
                                    render={({ field }) => (
                                        <Switch
                                            checked={payFull}
                                            disabled={isLastInstallment || busy}
                                            onChange={(e) => {
                                                if (isLastInstallment) return;
                                                field.onChange(e.target.checked);
                                            }}
                                            color="primary"
                                        />
                                    )}
                                />
                            </Box>

                            {/* Partial Amount Input */}
                            {!payFull && !isLastInstallment && (
                                <Controller
                                    name="amount"
                                    control={control}
                                    rules={{ validate: validateAmount }}
                                    render={({ field, fieldState: { error } }) => (
                                        <FormInput
                                            fullWidth
                                            size="small"
                                            type="number"
                                            field={field}
                                            value={field.value}
                                            label="Payment Amount"
                                            error={error}
                                            inputProps={{
                                                step: '0.01',
                                                min: '0',
                                            }}
                                            InputProps={currencyCode ? {
                                                startAdornment: (
                                                    <InputAdornment position="start">
                                                        {currencyCode}
                                                    </InputAdornment>
                                                ),
                                            } : undefined}
                                        />
                                    )}
                                />
                            )}

                            {/* Payment Method */}
                            <Controller
                                name="paymentMethod"
                                control={control}
                                rules={{ required: 'Payment method is required' }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormControl fullWidth size="small" error={Boolean(error)}>
                                        <InputLabel id="payment-method-label">Payment Method</InputLabel>
                                        <Select
                                            {...field}
                                            labelId="payment-method-label"
                                            label="Payment Method"
                                            value={field.value}
                                        >
                                            <MenuItem value="">
                                                <em>Select payment method</em>
                                            </MenuItem>
                                            <MenuItem value={PaymentMethod.cash}>
                                                {PaymentMethodLabel[PaymentMethod.cash]}
                                            </MenuItem>
                                            <MenuItem value={PaymentMethod.online}>
                                                {PaymentMethodLabel[PaymentMethod.online]}
                                            </MenuItem>
                                            <MenuItem value={PaymentMethod.cheque}>
                                                {PaymentMethodLabel[PaymentMethod.cheque]}
                                            </MenuItem>
                                        </Select>
                                        {error && <FormHelperText>{error.message}</FormHelperText>}
                                    </FormControl>
                                )}
                            />

                            {/* Conditional Transaction / Cheque Field */}
                            {paymentMethod === PaymentMethod.online && (
                                <Controller
                                    name="transactionNo"
                                    control={control}
                                    rules={{ required: 'Transaction number is required for online payments' }}
                                    render={({ field, fieldState: { error } }) => (
                                        <FormInput
                                            fullWidth
                                            size="small"
                                            field={field}
                                            value={field.value}
                                            label="Transaction Number"
                                            error={error}
                                        />
                                    )}
                                />
                            )}

                            {paymentMethod === PaymentMethod.cheque && (
                                <Controller
                                    name="chequeNo"
                                    control={control}
                                    rules={{ required: 'Cheque number is required for cheque payments' }}
                                    render={({ field, fieldState: { error } }) => (
                                        <FormInput
                                            fullWidth
                                            size="small"
                                            field={field}
                                            value={field.value}
                                            label="Cheque Number"
                                            error={error}
                                        />
                                    )}
                                />
                            )}

                            {/* First Half Checkbox */}
                            {hasFirstHalfPerc && (
                                <FormControlLabel
                                    sx={{ ml: -0.5, mt: -0.5 }}
                                    control={
                                        <Controller
                                            name="isFirstHalf"
                                            control={control}
                                            render={({ field }) => (
                                                <Checkbox
                                                    {...field}
                                                    size="small"
                                                    checked={field.value}
                                                    onChange={(e) => field.onChange(e.target.checked)}
                                                />
                                            )}
                                        />
                                    }
                                    label={
                                        <Typography variant="body2" fontWeight={500}>
                                            Mark as First Half payment
                                        </Typography>
                                    }
                                />
                            )}
                        </Stack>
                    )}
                </Stack>
            </DialogContent>

            <Divider />

            <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
                <Button
                    onClick={onClose}
                    disabled={busy}
                    color="inherit"
                    sx={{ fontWeight: 600 }}
                >
                    Cancel
                </Button>
                <LoadingButton
                    onClick={handleSubmit(handleFormSubmit)}
                    loading={isSubmitting}
                    variant="contained"
                    disabled={loading || !paymentMethod}
                    sx={{ px: 2.5, fontWeight: 600 }}
                >
                    {payButtonLabel}
                </LoadingButton>
            </DialogActions>
        </Dialog>
    );
}