import { useContext, useEffect, useState } from 'react';
import { Box, Card, CardContent, Typography, InputAdornment, Alert } from '@mui/material';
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
    const [calculatedPrice, setCalculatedPrice] = useState(0);

    const defaultValues = {
        blockId: '',
        categoryId: '',
        plotNo: '',
        price: '',
        area: '',
    };

    const { control, handleSubmit, reset, watch } = useForm({
        mode: 'onChange',
        defaultValues: Object.keys(data).length === 0 ? defaultValues : {
            blockId: data.block?.uuid || '',
            categoryId: data.category?.uuid || '',
            plotNo: data.plotNo ?? '',
            price: data.price || '',
            area: data.area == null ? '' : String(data.area),
        },
    });

    const area = watch('area');
    const price = watch('price');

    useEffect(() => {
        if (Object.keys(data).length) {
            reset({
                blockId: data.block?.uuid || '',
                categoryId: data.category?.uuid || '',
                plotNo: data.plotNo ?? '',
                price: data.price || '',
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
        setCalculatedPrice(total);
    }, [area, pricePerSqFt, selectedPlcUuids, plcPrices]);

    const onSubmit = (formData: any) => {
        const _data: any = {
            projectUuid: adminContext.projectUuid,
            blockUuid: formData.blockId,
            categoryUuid: formData.categoryId,
            plotNo: Number(formData.plotNo),
            price: calculatedPrice,
            area: Number(formData.area),
            ...(selectedPlcUuids.length > 0 ? { plc: selectedPlcUuids } : {}),
        };
        callback(_data);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <Card>
                <ProgressBar formLoader={loading || formLoader}>{null}</ProgressBar>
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
                            <FormInput
                                fullWidth
                                type="number"
                                label="Calculated Price"
                                value={calculatedPrice}
                                disabled
                                InputProps={currencyCode ? {
                                    startAdornment: (
                                        <InputAdornment position="start">{currencyCode}</InputAdornment>
                                    ),
                                } : undefined}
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
        </form>
    );
}

export default PlotForm;
