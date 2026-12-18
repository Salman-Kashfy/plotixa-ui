import { useContext, useEffect, useState } from 'react';
import {
    Box, Button, Card, CardContent, Dialog, DialogActions, DialogContent,
    DialogTitle, Typography, InputAdornment, Alert, IconButton, Tooltip,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ContentPasteIcon from '@mui/icons-material/ContentPaste';
import { AdminContext } from '../../hooks/AdminContext';
import Grid from '@mui/material/Grid2';
import LoadingButton from '@mui/lab/LoadingButton';
import { useForm, Controller } from 'react-hook-form';
import FormInput from '../../components/FormInput';
import ProgressBar from '../../components/ProgressBar';
import PlotAreaField from './PlotAreaField';
import PlotLocationFields from './PlotLocationFields';
import PlcCheckboxes from './PlcCheckboxes';
import { GetSettings } from '../../services/settings.service';

type Props = {
    data?: any;
    callback: (data: any) => void;
    btnLabel: string;
    loading: boolean;
    formLoader?: boolean;
};

function PlotForm({ data = {}, callback, btnLabel, loading, formLoader = false }: Props) {
    const adminContext: any = useContext(AdminContext);
    const currencyCode = adminContext.projects?.find(
        (p: any) => p.uuid === adminContext.projectUuid
    )?.currencyCode || '';
    const [pricePerSqFt, setPricePerSqFt] = useState(0);
    const [settingsError, setSettingsError] = useState('');
    const [selectedPlcUuids, setSelectedPlcUuids] = useState<string[]>([]);
    const [plcPrices, setPlcPrices] = useState<Record<string, number>>({});
    const [estimatedPrice, setEstimatedPrice] = useState(0);
    const [copiedToast, setCopiedToast] = useState(false);
    const [pendingPayload, setPendingPayload] = useState<any | null>(null);

    const defaultValues = {
        blockId: '',
        categoryId: '',
        plotNo: '',
        price: '',
        firstHalfPerc: '',
        area: '',
    };

    const { control, handleSubmit, reset, watch, setValue } = useForm({
        mode: 'onChange',
        defaultValues: Object.keys(data).length === 0 ? defaultValues : {
            blockId: data.block?.uuid || '',
            categoryId: data.category?.uuid || '',
            plotNo: data.plotNo ?? '',
            price: data.price || '',
            firstHalfPerc: data.firstHalfPerc || '',
            area: data.area == null ? '' : String(data.area),
        },
    });

    const area = watch('area');

    useEffect(() => {
        if (Object.keys(data).length) {
            reset({
                blockId: data.block?.uuid || '',
                categoryId: data.category?.uuid || '',
                plotNo: data.plotNo ?? '',
                price: data.price || '',
                firstHalfPerc: data.firstHalfPerc || '',
                area: data.area == null ? '' : String(data.area),
            });
            setSelectedPlcUuids(data.plc || []);
        }
    }, [data, reset]);

    useEffect(() => {
        if (!adminContext.projectUuid) return;
        GetSettings(adminContext.projectUuid)
            .then((settings) => {
                const value = settings.price_per_sq_ft ? Number(settings.price_per_sq_ft) : 0;
                setPricePerSqFt(value);
                setSettingsError('');
            })
            .catch(() => {
                setPricePerSqFt(0);
            });
    }, [adminContext.projectUuid]);

    useEffect(() => {
        const areaNum = area ? Number(area) : 0;
        const basePrice = areaNum * pricePerSqFt;
        const selectedPlcPrice = Object.entries(plcPrices)
            .filter(([uuid]) => selectedPlcUuids.includes(uuid))
            .reduce((sum, [, price]) => sum + price, 0);
        const total = Math.round(basePrice + selectedPlcPrice);
        setEstimatedPrice(total);
    }, [area, pricePerSqFt, selectedPlcUuids, plcPrices]);

    const handleCopyEstimatedPrice = () => {
        navigator.clipboard.writeText(String(estimatedPrice));
        setCopiedToast(true);
        setTimeout(() => setCopiedToast(false), 2000);
    };

    const handlePasteEstimatedPrice = () => {
        setValue('price', String(estimatedPrice), { shouldValidate: true, shouldDirty: true });
    };

    const onSubmit = (formData: any) => {
        const _data: any = {
            projectUuid: adminContext.projectUuid,
            blockUuid: formData.blockId,
            categoryUuid: formData.categoryId,
            plotNo: Number(formData.plotNo),
            price: Number(formData.price),
            firstHalfPerc: Number(formData.firstHalfPerc) || null,
            area: Number(formData.area),
            ...(selectedPlcUuids.length > 0 ? { plcUuids: selectedPlcUuids } : {}),
        };

        if (_data.price !== estimatedPrice) {
            setPendingPayload(_data);
            return;
        }

        callback(_data);
    };

    const handleConfirmProceed = () => {
        if (!pendingPayload) return;
        const payload = pendingPayload;
        setPendingPayload(null);
        callback(payload);
    };

    const isBusy = loading || formLoader;

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <Card>
                <ProgressBar formLoader={isBusy}>{null}</ProgressBar>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Typography variant="h6" sx={{ mb: { xs: 2, sm: 3 } }}>Plot Details</Typography>
                    {settingsError && <Alert severity="warning" sx={{ mb: 2 }}>{settingsError}</Alert>}
                    <Grid container spacing={3}>

                        <PlotLocationFields control={control} />
                        <PlotAreaField control={control} />

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="plotNo"
                                control={control}
                                rules={{
                                    required: { value: true, message: 'Plot number is required' },
                                    validate: (value) => {
                                        const plotNo = Number(value);
                                        return Number.isInteger(plotNo) && plotNo >= 1 && plotNo <= 1_000_000
                                            ? true
                                            : 'Enter a whole number from 1 to 1,000,000';
                                    },
                                }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormInput
                                        fullWidth
                                        type="number"
                                        error={error}
                                        field={field}
                                        value={field.value}
                                        label="Plot No."
                                        params={{ inputProps: { step: '1', min: '1', max: '1000000' } }}
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1 }}>
                                <Box sx={{ flex: 1 }}>
                                    <Typography variant="caption" color="textSecondary">Estimated Price</Typography>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                                        <Typography variant="h6">
                                            {currencyCode} {estimatedPrice.toLocaleString()}
                                        </Typography>
                                        <Tooltip title={copiedToast ? 'Copied!' : 'Copy'}>
                                            <IconButton size="small" onClick={handleCopyEstimatedPrice}>
                                                <ContentCopyIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    </Box>
                                </Box>
                            </Box>
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="price"
                                control={control}
                                rules={{
                                    required: { value: true, message: 'Price is required' },
                                    validate: (value) => {
                                        const priceNum = Number(value);
                                        return Number.isFinite(priceNum) && priceNum >= 0 &&
                                            Number.isInteger(priceNum)
                                            ? true
                                            : 'Enter a non-negative whole number';
                                    },
                                }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormInput
                                        fullWidth
                                        type="number"
                                        error={error}
                                        field={field}
                                        value={field.value}
                                        label="Price"
                                        params={{ inputProps: { step: '1', min: '0' } }}
                                        InputProps={{
                                            startAdornment: currencyCode ? (
                                                <InputAdornment position="start">{currencyCode}</InputAdornment>
                                            ) : undefined,
                                            endAdornment: (
                                                <InputAdornment position="end">
                                                    <Tooltip title="Apply estimated price">
                                                        <IconButton
                                                            size="small"
                                                            onClick={handlePasteEstimatedPrice}
                                                            edge="end"
                                                        >
                                                            <ContentPasteIcon fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                </InputAdornment>
                                            ),
                                        }}
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="firstHalfPerc"
                                control={control}
                                rules={{
                                    min: { value: 0, message: 'Must be at least 0' },
                                    max: { value: 100, message: 'Must be at most 100' },
                                }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormInput
                                        fullWidth
                                        type="number"
                                        error={error}
                                        field={field}
                                        value={field.value}
                                        label="First Half (%)"
                                        params={{ inputProps: { step: '1', min: '0', max: '100' } }}
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <Typography variant="subtitle2" sx={{ mb: 1 }}>Preferential Location Charges</Typography>
                            <PlcCheckboxes
                                projectUuid={adminContext.projectUuid}
                                currencyCode={currencyCode}
                                selectedUuids={selectedPlcUuids}
                                onSelectionChange={setSelectedPlcUuids}
                                onPlcPricesChange={setPlcPrices}
                            />
                        </Grid>

                    </Grid>
                </CardContent>
            </Card>

            <Box sx={{ mt: 3, textAlign: { xs: 'center', md: 'right' } }}>
                <LoadingButton
                    variant="contained"
                    type="submit"
                    loading={loading}
                    disabled={loading}
                    sx={{ width: { xs: '100%', sm: 'auto' } }}
                >
                    {btnLabel}
                </LoadingButton>
            </Box>

            <Dialog
                open={Boolean(pendingPayload)}
                onClose={() => !isBusy && setPendingPayload(null)}
                maxWidth="xs"
                fullWidth
            >
                <DialogTitle>Price Mismatch</DialogTitle>
                <DialogContent>
                    <Typography variant="body2">
                        The entered price ({currencyCode ? `${currencyCode} ` : ''}{Number(pendingPayload?.price ?? 0).toLocaleString()})
                        {' '}is different from the estimated price ({currencyCode ? `${currencyCode} ` : ''}{estimatedPrice.toLocaleString()}).
                        {' '}Do you want to proceed?
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setPendingPayload(null)} disabled={isBusy}>
                        Cancel
                    </Button>
                    <Button variant="contained" onClick={handleConfirmProceed} disabled={isBusy}>
                        Proceed
                    </Button>
                </DialogActions>
            </Dialog>
        </form>
    );
}

export default PlotForm;