import { useContext, useEffect, useState } from 'react';
import {
    Box, Button, Card, CardContent, Dialog, DialogActions, DialogContent,
    DialogTitle, IconButton, InputAdornment, Tooltip, Typography,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ContentPasteIcon from '@mui/icons-material/ContentPaste';
import Grid from '@mui/material/Grid2';
import LoadingButton from '@mui/lab/LoadingButton';
import { Controller, useForm } from 'react-hook-form';
import FormInput from '../../components/FormInput';
import ProgressBar from '../../components/ProgressBar';
import { AdminContext } from '../../hooks/AdminContext';
import type { CreatePlotPayload } from '../../services/plot.service';
import PlotAreaField from './PlotAreaField';
import PlotLocationFields from './PlotLocationFields';
import PlcCheckboxes from './PlcCheckboxes';
import { GetSettings } from '../../services/settings.service';

type FormValues = {
    blockId: string;
    categoryId: string;
    startPlotNo: string;
    endPlotNo: string;
    price: string;
    area: string;
    firstHalfPerc: string;
};

type Props = {
    callback: (data: CreatePlotPayload) => void;
    btnLabel: string;
    loading: boolean;
};

const MAX_PLOT_NO = 1_000_000;
const MAX_PLOTS_PER_REQUEST = 1_000;

function CreatePlotForm({ callback, btnLabel, loading }: Props) {
    const adminContext: any = useContext(AdminContext);
    const currencyCode = adminContext.projects?.find(
        (project: any) => project.uuid === adminContext.projectUuid
    )?.currencyCode || '';
    const [pricePerSqFt, setPricePerSqFt] = useState(0);
    const [selectedPlcUuids, setSelectedPlcUuids] = useState<string[]>([]);
    const [plcPrices, setPlcPrices] = useState<Record<string, number>>({});
    const [estimatedPrice, setEstimatedPrice] = useState(0);
    const [copiedToast, setCopiedToast] = useState(false);
    const [pendingPayload, setPendingPayload] = useState<CreatePlotPayload | null>(null);

    const { control, handleSubmit, getValues, watch, setValue } = useForm<FormValues>({
        mode: 'onChange',
        defaultValues: {
            blockId: '',
            categoryId: '',
            startPlotNo: '',
            endPlotNo: '',
            price: '',
            area: '',
            firstHalfPerc: '',
        },
    });

    const area = watch('area');

    useEffect(() => {
        if (!adminContext.projectUuid) return;
        GetSettings(adminContext.projectUuid)
            .then((settings) => {
                const value = settings.price_per_sq_ft ? Number(settings.price_per_sq_ft) : 0;
                setPricePerSqFt(value);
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

    const onSubmit = (formData: FormValues) => {
        const endPlotNo = formData.endPlotNo ? Number(formData.endPlotNo) : undefined;
        const payload: CreatePlotPayload = {
            projectUuid: adminContext.projectUuid,
            blockUuid: formData.blockId,
            categoryUuid: formData.categoryId,
            startPlotNo: Number(formData.startPlotNo),
            ...(endPlotNo === undefined ? {} : { endPlotNo }),
            price: Number(formData.price),
            area: Number(formData.area),
            firstHalfPerc: Number(formData.firstHalfPerc) || null,
            ...(selectedPlcUuids.length > 0 ? { plcUuids: selectedPlcUuids } : {}),
        };

        if (payload.price !== estimatedPrice) {
            setPendingPayload(payload);
            return;
        }

        callback(payload);
    };

    const handleConfirmProceed = () => {
        if (!pendingPayload) return;
        const payload = pendingPayload;
        setPendingPayload(null);
        callback(payload);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <Card>
                <ProgressBar formLoader={loading}>{null}</ProgressBar>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Typography variant="h6" sx={{ mb: { xs: 2, sm: 3 } }}>Plot Details</Typography>
                    <Grid container spacing={3}>
                        <PlotLocationFields control={control} />
                        <PlotAreaField control={control} />
                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="startPlotNo"
                                control={control}
                                rules={{
                                    deps: 'endPlotNo',
                                    required: 'Starting plot number is required',
                                    validate: (value) => {
                                        const number = Number(value);
                                        return Number.isInteger(number) && number >= 1 && number <= MAX_PLOT_NO
                                            ? true
                                            : `Enter a whole number from 1 to ${MAX_PLOT_NO.toLocaleString()}`;
                                    },
                                }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormInput
                                        fullWidth
                                        type="number"
                                        error={error}
                                        field={field}
                                        value={field.value}
                                        label="Start Plot No."
                                        params={{ inputProps: { step: '1', min: '1', max: MAX_PLOT_NO } }}
                                    />
                                )}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="endPlotNo"
                                control={control}
                                rules={{
                                    validate: (value) => {
                                        if (!value) return true;
                                        const end = Number(value);
                                        const start = Number(getValues('startPlotNo'));
                                        if (!Number.isInteger(end) || end < 1 || end > MAX_PLOT_NO) {
                                            return `Enter a whole number from 1 to ${MAX_PLOT_NO.toLocaleString()}`;
                                        }
                                        if (end < start) return 'End plot number must be at least the start number';
                                        if (end - start + 1 > MAX_PLOTS_PER_REQUEST) {
                                            return `You can create at most ${MAX_PLOTS_PER_REQUEST.toLocaleString()} plots at a time`;
                                        }
                                        return true;
                                    },
                                }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormInput
                                        fullWidth
                                        type="number"
                                        error={error}
                                        field={field}
                                        value={field.value}
                                        label="End Plot No. (optional)"
                                        params={{ inputProps: { step: '1', min: '1', max: MAX_PLOT_NO } }}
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
                onClose={() => !loading && setPendingPayload(null)}
                maxWidth="xs"
                fullWidth
            >
                <DialogTitle>Price Mismatch</DialogTitle>
                <DialogContent>
                    <Typography variant="body2">
                        The entered price ({currencyCode ? `${currencyCode} ` : ''}{pendingPayload?.price.toLocaleString()})
                        {' '}is different from the estimated price ({currencyCode ? `${currencyCode} ` : ''}{estimatedPrice.toLocaleString()}).
                        {' '}Do you want to proceed?
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setPendingPayload(null)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button variant="contained" onClick={handleConfirmProceed} disabled={loading}>
                        Proceed
                    </Button>
                </DialogActions>
            </Dialog>
        </form>
    );
}

export default CreatePlotForm;