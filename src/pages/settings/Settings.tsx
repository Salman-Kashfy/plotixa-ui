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

const PRICE_KEY = 'price_per_sq_ft';
const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;

type FormValues = { price: string };

function ProjectSettings({ projectUuid, currencyCode }: { projectUuid: string; currencyCode: string }) {
    const toastContext: any = useContext(ToastContext);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [saving, setSaving] = useState(false);
    const [revision, setRevision] = useState(0);
    const { control, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
        mode: 'onChange',
        defaultValues: { price: '' },
    });

    useEffect(() => {
        let active = true;
        if (!projectUuid) {
            setLoading(false);
            return;
        }
        setLoading(true);
        setLoadError('');
        GetSettings(projectUuid).then((settings) => {
            if (active) reset({ price: settings[PRICE_KEY] ?? '' });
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

    if (!projectUuid) {
        toastContext.setToastSeverity('warning');
        toastContext.setToastMessage('Select a project to manage settings.');
        toastContext.setToast(true);
        return null;
    }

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
                        <LoadingButton type="submit" variant="contained" loading={saving} disabled={saving} sx={{ mt: 3 }}>Save</LoadingButton>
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
