import { useContext, useEffect, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, CircularProgress, InputAdornment } from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import LoadingButton from '@mui/lab/LoadingButton';
import PageTitle from '../../components/PageTitle';
import FormInput from '../../components/FormInput';
import { AdminContext } from '../../hooks/AdminContext';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { ToastContext } from '../../hooks/ToastContext';
import { GetSettings, SaveSetting } from '../../services/settings.service';
import { SyncPlotPrices } from '../../services/plot.service';

const PRICE_KEY = 'price_per_sq_ft';
const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;

type FormValues = { price: string };

function ProjectSettings({ projectUuid, currencyCode }: { projectUuid: string; currencyCode: string }) {
    const toastContext: any = useContext(ToastContext);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [saving, setSaving] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [fetchedPrice, setFetchedPrice] = useState('');
    const [revision, setRevision] = useState(0);
    const { control, handleSubmit, reset, watch, formState: { errors } } = useForm<FormValues>({
        mode: 'onChange',
        defaultValues: { price: '' },
    });

    const currentPrice = watch('price');

    useEffect(() => {
        let active = true;
        if (!projectUuid) {
            setLoading(false);
            return;
        }
        setLoading(true);
        setLoadError('');
        GetSettings(projectUuid).then((settings) => {
            if (active) {
                const price = settings[PRICE_KEY] ?? '';
                setFetchedPrice(price);
                reset({ price });
            }
        }).catch((error: unknown) => {
            if (active) setLoadError(errorMessage(error, 'Unable to load settings.'));
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => { active = false; };
    }, [projectUuid, revision, reset]);

    const save = async (formData: FormValues) => {
        setSaving(true);
        try {
            await SaveSetting(projectUuid, PRICE_KEY, formData.price);
            setFetchedPrice(formData.price);
            toastContext.setToastSeverity('success');
            toastContext.setToastMessage('Settings saved successfully.');
            toastContext.setToast(true);
        } catch (error) {
            toastContext.setToastSeverity('error');
            toastContext.setToastMessage(errorMessage(error, 'Unable to save settings.'));
            toastContext.setToast(true);
        } finally {
            setSaving(false);
        }
    };

    const handleSyncPrices = async () => {
        setSyncing(true);
        try {
            const res = await SyncPlotPrices(projectUuid);
            if (res?.status !== true) {
                toastContext.setToastSeverity('error');
                toastContext.setToastMessage(res.message);
                toastContext.setToast(true);
            }else{
                toastContext.setToastSeverity('success');
                toastContext.setToastMessage('Plot prices synced successfully.');
                toastContext.setToast(true);
            }
            
        } catch (error) {
            toastContext.setToastSeverity('error');
            toastContext.setToastMessage(errorMessage(error, 'Unable to sync plot prices.'));
            toastContext.setToast(true);
        } finally {
            setSyncing(false);
        }
    };

    if (!projectUuid) {
        toastContext.setToastSeverity('warning');
        toastContext.setToastMessage('Select a project to manage settings.');
        toastContext.setToast(true);
        return null;
    }

    const isSyncEnabled = fetchedPrice === currentPrice && currentPrice !== '';

    return (
        <Card>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}><CircularProgress /></Box> : loadError ? (
                    <Alert severity="error" action={<Button color="inherit" onClick={() => setRevision((current) => current + 1)}>Retry</Button>}>{loadError}</Alert>
                ) : (
                    <Box component="form" onSubmit={handleSubmit(save)} sx={{ maxWidth: 400 }}>
                        <Controller
                            name="price"
                            control={control}
                            rules={{
                                required: { value: true, message: 'Price per sq.ft is required' },
                                validate: (price) => {
                                    if (!/^\d+(\.\d+)?$/.test(price)) {
                                        return 'Enter a non-negative price';
                                    }
                                    return true;
                                },
                            }}
                            render={({ field, fieldState: { error } }) => (
                                <FormInput
                                    fullWidth
                                    variant="standard"
                                    error={error}
                                    field={field}
                                    value={field.value}
                                    label="Price per sq.ft"
                                    disabled={saving}
                                    inputProps={{ inputMode: 'decimal' }}
                                    InputProps={currencyCode ? { startAdornment: <InputAdornment position="start">{currencyCode}</InputAdornment> } : undefined}
                                />
                            )}
                        />
                        <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
                            <LoadingButton type="submit" variant="contained" loading={saving} disabled={saving} sx={{ flex: 1 }}>Save</LoadingButton>
                            <LoadingButton 
                                onClick={handleSyncPrices} 
                                variant="outlined" 
                                loading={syncing} 
                                disabled={!isSyncEnabled || syncing}
                                sx={{ flex: 1 }}
                            >
                                Sync Plot Prices
                            </LoadingButton>
                        </Box>
                    </Box>
                )}
            </CardContent>
        </Card>
    );
}

export default function Settings() {
    const { projectUuid, projects } = useContext(AdminContext) as {
        projectUuid: string;
        projects: { uuid: string; currencyCode?: string }[];
    };
    const { setBreadcrumb } = useContext(BreadcrumbContext) as { setBreadcrumb: (items: { name: string }[]) => void };
    useEffect(() => { setBreadcrumb([{ name: 'Settings' }]); }, [setBreadcrumb]);
    const currencyCode = projects?.find((project) => project.uuid === projectUuid)?.currencyCode || '';

    return (
        <>
            <PageTitle title="Settings" />
            <ProjectSettings key={projectUuid} projectUuid={projectUuid} currencyCode={currencyCode} />
        </>
    );
}
