import { useEffect, useState } from 'react';
import {
    Alert, Box, Button, Checkbox, CircularProgress, Dialog, DialogActions,
    DialogContent, DialogTitle, Divider, FormControl, FormControlLabel,
    FormHelperText, IconButton, InputLabel, MenuItem, Select,
    Stack, Typography, alpha,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import LoadingButton from '@mui/lab/LoadingButton';
import { Controller, useForm } from 'react-hook-form';
import { PaymentMethod, PaymentMethodLabel } from '../services/payment.service';
import FormInput from './FormInput';
import { displayAmount } from '../utils/format';

export type PossessionPaymentFormData = {
    paymentMethod: PaymentMethod | '';
    transactionNo: string;
    chequeNo: string;
    isFirstHalf: boolean;
};

type Props = {
    open: boolean;
    booking: any | null;
    currencyCode: string;
    loading: boolean;
    onClose: () => void;
    onSubmit: (data: PossessionPaymentFormData) => Promise<void>;
};

export default function PossessionPaymentDialog({
    open,
    booking,
    currencyCode,
    loading,
    onClose,
    onSubmit,
}: Props) {
    const [submitError, setSubmitError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const possessionAmount = Number(booking?.onPossessionAmount || 0);
    const hasFirstHalfPerc =
        booking?.firstHalfPerc != null && Number(booking.firstHalfPerc) > 0;

    const defaultValues: PossessionPaymentFormData = {
        paymentMethod: '',
        transactionNo: '',
        chequeNo: '',
        isFirstHalf: hasFirstHalfPerc,
    };

    const { control, handleSubmit, watch, reset } = useForm<PossessionPaymentFormData>({
        mode: 'onChange',
        defaultValues,
    });

    const paymentMethod = watch('paymentMethod');

    useEffect(() => {
        if (open) {
            reset({
                ...defaultValues,
                isFirstHalf: hasFirstHalfPerc,
            });
            setSubmitError('');
        }
    }, [open, reset, hasFirstHalfPerc]);

    useEffect(() => {
        reset((formData) => ({
            ...formData,
            transactionNo: '',
            chequeNo: '',
        }));
    }, [paymentMethod, reset]);

    const handleFormSubmit = async (formData: PossessionPaymentFormData) => {
        setSubmitError('');
        setIsSubmitting(true);
        try {
            await onSubmit({
                ...formData,
                isFirstHalf: hasFirstHalfPerc ? Boolean(formData.isFirstHalf) : false,
            });
        } catch (error: any) {
            setSubmitError(error?.message || 'Unable to process possession payment. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!booking) {
        return null;
    }

    const busy = loading || isSubmitting;
    const payButtonLabel = possessionAmount > 0
        ? `Pay ${displayAmount(currencyCode, possessionAmount)}`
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
                                Pay Possession
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {booking.plot?.plotNo ? `Plot ${booking.plot.plotNo}` : 'Booking Possession'}
                            </Typography>
                        </Box>
                    </Stack>
                    <IconButton
                        size="small"
                        onClick={onClose}
                        disabled={busy}
                        aria-label="Close possession payment dialog"
                    >
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </Stack>
            </DialogTitle>

            <Divider />

            <DialogContent sx={{ px: 3, py: 2.5 }}>
                <Stack spacing={2.5}>
                    <Box
                        sx={{
                            p: 2,
                            borderRadius: 1.5,
                            border: '1px solid',
                            borderColor: 'divider',
                            bgcolor: (theme) => alpha(theme.palette.primary.main, 0.03),
                        }}
                    >
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                            <Typography variant="subtitle2" fontWeight={700}>
                                Possession Amount
                            </Typography>
                            <Typography variant="subtitle1" fontWeight={700} color="primary.main">
                                {displayAmount(currencyCode, possessionAmount)}
                            </Typography>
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
                            <Controller
                                name="paymentMethod"
                                control={control}
                                rules={{ required: 'Payment method is required' }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormControl fullWidth size="small" error={Boolean(error)}>
                                        <InputLabel id="possession-payment-method-label">Payment Method</InputLabel>
                                        <Select
                                            {...field}
                                            labelId="possession-payment-method-label"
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