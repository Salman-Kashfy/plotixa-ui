import { useContext, useEffect, useState } from 'react';
import {
    Alert, Box, Button, Card, CardContent, CircularProgress, Dialog, DialogActions,
    DialogContent, DialogTitle, IconButton, InputAdornment, Table, TableBody, TableCell,
    TableHead, TableRow, Tooltip, Typography, useTheme, useMediaQuery,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import LoadingButton from '@mui/lab/LoadingButton';
import Grid from '@mui/material/Grid2';
import { Controller, useForm } from 'react-hook-form';
import PageTitle from '../../components/PageTitle';
import FormInput from '../../components/FormInput';
import AppDialog from '../../components/AppDialog';
import { AdminContext } from '../../hooks/AdminContext';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { DeletePlc, GetPlc, GetPlcs, UpsertPlc, type Plc as PlcRecord } from '../../services/plc.service';

const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;

type FormValues = {
    name: string;
    price: string;
};

function PlcProject({ projectUuid }: { projectUuid: string }) {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const adminContext: any = useContext(AdminContext);
    const currencyCode = adminContext.projects?.find(
        (p: any) => p.uuid === projectUuid
    )?.currencyCode || '';
    
    const [items, setItems] = useState<PlcRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [revision, setRevision] = useState(0);
    const [formOpen, setFormOpen] = useState(false);
    const [editingUuid, setEditingUuid] = useState<string | undefined>();
    const [formError, setFormError] = useState('');
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailReady, setDetailReady] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<PlcRecord | null>(null);
    const [deleteError, setDeleteError] = useState('');
    const [deleting, setDeleting] = useState(false);

    const { control, handleSubmit, reset } = useForm<FormValues>({
        mode: 'onChange',
        defaultValues: {
            name: '',
            price: '',
        },
    });

    useEffect(() => {
        let active = true;
        if (!projectUuid) {
            setLoading(false);
            return;
        }
        setLoading(true);
        setLoadError('');
        GetPlcs(projectUuid).then((data) => {
            if (active) setItems(data);
        }).catch((error: unknown) => {
            if (active) setLoadError(errorMessage(error, 'Unable to load PLCs.'));
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => { active = false; };
    }, [projectUuid, revision]);

    const openCreate = () => {
        setEditingUuid(undefined);
        setFormError('');
        setDetailLoading(false);
        setDetailReady(true);
        reset({ name: '', price: '' });
        setFormOpen(true);
    };

    const openEdit = async (item: PlcRecord) => {
        setEditingUuid(item.uuid);
        setFormError('');
        setDetailLoading(true);
        setDetailReady(false);
        setFormOpen(true);
        try {
            const detail = await GetPlc(item.uuid, projectUuid);
            reset({ name: detail.name, price: String(detail.price) }, { keepDirty: false });
            setDetailReady(true);
        } catch (error) {
            setFormError(errorMessage(error, 'Unable to load PLC.'));
            setDetailReady(true);
        } finally {
            setDetailLoading(false);
        }
    };

    const save = async (formData: FormValues) => {
        const trimmedName = formData.name.trim();
        const value = Number(formData.price);
        if (!trimmedName || !/^\d+$/.test(formData.price) || !Number.isSafeInteger(value)) {
            setFormError('Enter a name and a non-negative whole number for the price.');
            return;
        }
        setSaving(true);
        setFormError('');
        try {
            await UpsertPlc({ projectUuid, name: trimmedName, price: value, ...(editingUuid ? { uuid: editingUuid } : {}) });
            setFormOpen(false);
            setRevision((current) => current + 1);
        } catch (error) {
            setFormError(errorMessage(error, 'Unable to save PLC.'));
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        setDeleteError('');
        try {
            await DeletePlc(deleteTarget.uuid, projectUuid);
            setDeleteTarget(null);
            setRevision((current) => current + 1);
        } catch (error) {
            setDeleteError(errorMessage(error, 'Unable to delete PLC.'));
        } finally {
            setDeleting(false);
        }
    };

     const columns = [
        { id: 'name', label: 'Name', minWidth: 120, align: 'left' as const },
        { id: 'price', label: 'Price', minWidth: 160, align: 'left' as const },
        { id: 'actions', label: 'Actions', minWidth: 130, align: 'center' as const },
    ];

    const displayPrice = (price: number) => 
        `${currencyCode ? `${currencyCode} ` : ''}${price.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

    return (
        <>
            <PageTitle title="Preferential Location Charges" btn={{ label: 'Add PLC', show: true, disabled: !projectUuid, onClick: openCreate }} />
            {!projectUuid ? <Alert severity="warning">Select a project to manage PLCs.</Alert> : (
                <Card>
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                        {loadError && <Alert severity="error" action={<Button color="inherit" onClick={() => setRevision((current) => current + 1)}>Retry</Button>}>{loadError}</Alert>}
                        {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}><CircularProgress /></Box> : !loadError && (
                            <Box sx={{ overflowX: 'auto' }}>
                                <Table stickyHeader size={isMobile ? 'small' : 'medium'}>
                                    <TableHead>
                                        <TableRow>
                                            {columns.map((col) => (
                                                <TableCell
                                                    key={col.id}
                                                    align={col.align}
                                                    style={{ minWidth: col.minWidth }}
                                                >
                                                    {col.label}
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {items.map((item) => (
                                            <TableRow key={item.uuid}>
                                                <TableCell>{item.name}</TableCell>
                                                <TableCell>{displayPrice(item.price)}</TableCell>
                                                <TableCell align="center">
                                                    <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center', flexWrap: 'wrap' }}>
                                                        <Tooltip title="Edit"><IconButton aria-label={`Edit ${item.name}`} color="warning" size={isMobile ? 'small' : 'medium'} onClick={() => void openEdit(item)}><EditIcon fontSize={isMobile ? 'small' : 'inherit'} /></IconButton></Tooltip>
                                                        <Tooltip title="Delete"><IconButton aria-label={`Delete ${item.name}`} color="error" size={isMobile ? 'small' : 'medium'} onClick={() => { setDeleteError(''); setDeleteTarget(item); }}><DeleteIcon fontSize={isMobile ? 'small' : 'inherit'} /></IconButton></Tooltip>
                                                    </Box>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {!items.length && <TableRow><TableCell colSpan={3} align="center"><Typography color="text.secondary" sx={{ py: 2 }}>No PLCs found.</Typography></TableCell></TableRow>}
                                    </TableBody>
                                </Table>
                            </Box>
                        )}
                    </CardContent>
                </Card>
            )}
            <Dialog open={formOpen} onClose={() => { if (!saving && !detailLoading) setFormOpen(false); }} fullWidth maxWidth="sm">
                <Box component="form" onSubmit={handleSubmit(save)}>
                    <DialogTitle>{editingUuid ? 'Edit PLC' : 'Add PLC'}</DialogTitle>
                    <DialogContent>
                        {detailLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}><CircularProgress size={28} /></Box> : (
                            <Grid container spacing={3} sx={{ pt: 1 }}>
                                {formError && <Grid size={{ xs: 12 }}><Alert severity="error">{formError}</Alert></Grid>}
                                <Grid size={{ xs: 12 }}>
                                    <Controller
                                        name="name"
                                        control={control}
                                        rules={{
                                            required: { value: true, message: 'Name is required' },
                                        }}
                                        render={({ field, fieldState: { error } }) => (
                                            <FormInput
                                                fullWidth
                                                error={error}
                                                field={field}
                                                value={field.value}
                                                label="Name"
                                                disabled={detailLoading}
                                            />
                                        )}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12 }}>
                                    <Controller
                                        name="price"
                                        control={control}
                                        rules={{
                                            required: { value: true, message: 'Price is required' },
                                            validate: (price) => {
                                                if (!/^\d+$/.test(price)) {
                                                    return 'Enter a non-negative whole number';
                                                }
                                                const value = Number(price);
                                                return Number.isSafeInteger(value) ? true : 'Invalid price';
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
                                                disabled={detailLoading}
                                                params={{ inputProps: { step: '1', min: '0' } }}
                                                InputProps={currencyCode ? {
                                                    startAdornment: (
                                                        <InputAdornment position="start">{currencyCode}</InputAdornment>
                                                    ),
                                                } : undefined}
                                            />
                                        )}
                                    />
                                </Grid>
                            </Grid>
                        )}
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setFormOpen(false)} disabled={saving || detailLoading}>Cancel</Button>
                        <LoadingButton
                            type="submit"
                            variant="contained"
                            loading={saving}
                            disabled={saving || detailLoading || !detailReady}
                        >
                            {editingUuid ? 'Update' : 'Create'}
                        </LoadingButton>
                    </DialogActions>
                </Box>
            </Dialog>
            <AppDialog
                open={!!deleteTarget}
                handleDialogClose={() => { if (!deleting) setDeleteTarget(null); }}
                title="Delete PLC"
                body={`Are you sure you want to delete "${deleteTarget?.name}"?${deleteError ? `\n${deleteError}` : ''}`}
                dialogBtnLoading={deleting}
                dialogBtnLabel="Delete"
                onSubmit={() => void remove()}
            />
        </>
    );
}

export default function Plc() {
    const { projectUuid } = useContext(AdminContext) as { projectUuid: string };
    const { setBreadcrumb } = useContext(BreadcrumbContext) as { setBreadcrumb: (items: { name: string }[]) => void };
    useEffect(() => { setBreadcrumb([{ name: 'Preferential Location Charges' }]); }, [setBreadcrumb]);
    return <PlcProject key={projectUuid} projectUuid={projectUuid} />;
}
