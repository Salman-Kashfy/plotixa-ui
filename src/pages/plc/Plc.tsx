import { useContext, useEffect, useState } from 'react';
import {
    Alert, Box, Button, Card, CardContent, CircularProgress, Dialog, DialogActions,
    DialogContent, DialogTitle, IconButton, Stack, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, TextField, Tooltip, Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PageTitle from '../../components/PageTitle';
import { AdminContext } from '../../hooks/AdminContext';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { DeletePlc, GetPlc, GetPlcs, UpsertPlc, type Plc as PlcRecord } from '../../services/plc.service';

const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;

function PlcProject({ projectUuid }: { projectUuid: string }) {
    const [items, setItems] = useState<PlcRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [revision, setRevision] = useState(0);
    const [formOpen, setFormOpen] = useState(false);
    const [editingUuid, setEditingUuid] = useState<string | undefined>();
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [formError, setFormError] = useState('');
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailReady, setDetailReady] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<PlcRecord | null>(null);
    const [deleteError, setDeleteError] = useState('');
    const [deleting, setDeleting] = useState(false);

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
        setName('');
        setPrice('');
        setFormError('');
        setDetailLoading(false);
        setDetailReady(true);
        setFormOpen(true);
    };

    const openEdit = async (item: PlcRecord) => {
        setEditingUuid(item.uuid);
        setName('');
        setPrice('');
        setFormError('');
        setDetailLoading(true);
        setDetailReady(false);
        setFormOpen(true);
        try {
            const detail = await GetPlc(item.uuid, projectUuid);
            setName(detail.name);
            setPrice(String(detail.price));
            setDetailReady(true);
        } catch (error) {
            setFormError(errorMessage(error, 'Unable to load PLC.'));
        } finally {
            setDetailLoading(false);
        }
    };

    const save = async (event: React.FormEvent) => {
        event.preventDefault();
        const trimmedName = name.trim();
        const value = Number(price);
        if (!trimmedName || !/^\d+$/.test(price) || !Number.isSafeInteger(value)) {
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

    return (
        <>
            <PageTitle title="Preferential Location Charges" btn={{ label: 'Add PLC', show: true, disabled: !projectUuid, onClick: openCreate }} />
            {!projectUuid ? <Alert severity="warning">Select a project to manage PLCs.</Alert> : (
                <Card>
                    <CardContent>
                        {loadError && <Alert severity="error" action={<Button color="inherit" onClick={() => setRevision((current) => current + 1)}>Retry</Button>}>{loadError}</Alert>}
                        {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}><CircularProgress /></Box> : !loadError && (
                            <TableContainer>
                                <Table>
                                    <TableHead><TableRow><TableCell>Name</TableCell><TableCell>Price</TableCell><TableCell>Actions</TableCell></TableRow></TableHead>
                                    <TableBody>
                                        {items.map((item) => (
                                            <TableRow key={item.uuid}>
                                                <TableCell>{item.name}</TableCell>
                                                <TableCell>{item.price.toLocaleString()}</TableCell>
                                                <TableCell>
                                                    <Tooltip title="Edit"><IconButton aria-label={`Edit ${item.name}`} color="warning" onClick={() => void openEdit(item)}><EditIcon /></IconButton></Tooltip>
                                                    <Tooltip title="Delete"><IconButton aria-label={`Delete ${item.name}`} color="error" onClick={() => { setDeleteError(''); setDeleteTarget(item); }}><DeleteIcon /></IconButton></Tooltip>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {!items.length && <TableRow><TableCell colSpan={3}><Typography color="text.secondary">No PLCs found.</Typography></TableCell></TableRow>}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        )}
                    </CardContent>
                </Card>
            )}
            <Dialog open={formOpen} onClose={() => { if (!saving && !detailLoading) setFormOpen(false); }} fullWidth maxWidth="sm">
                <Box component="form" onSubmit={save}>
                    <DialogTitle>{editingUuid ? 'Edit PLC' : 'Add PLC'}</DialogTitle>
                    <DialogContent>
                        {detailLoading ? <CircularProgress size={24} /> : (
                            <Stack spacing={2} sx={{ pt: 1 }}>
                                {formError && <Alert severity="error">{formError}</Alert>}
                                <TextField label="Name" value={name} onChange={(event) => setName(event.target.value)} required fullWidth />
                                <TextField label="Price" value={price} onChange={(event) => setPrice(event.target.value)} type="number" inputProps={{ min: 0, step: 1 }} required fullWidth />
                            </Stack>
                        )}
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setFormOpen(false)} disabled={saving || detailLoading}>Cancel</Button>
                        <Button type="submit" variant="contained" disabled={saving || detailLoading || !detailReady}>{saving ? 'Saving...' : 'Save'}</Button>
                    </DialogActions>
                </Box>
            </Dialog>
            <Dialog open={!!deleteTarget} onClose={() => { if (!deleting) setDeleteTarget(null); }} fullWidth maxWidth="xs">
                <DialogTitle>Delete PLC</DialogTitle>
                <DialogContent>
                    <Typography>Are you sure you want to delete "{deleteTarget?.name}"?</Typography>
                    {deleteError && <Alert severity="error" sx={{ mt: 2 }}>{deleteError}</Alert>}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
                    <Button onClick={() => void remove()} color="error" variant="contained" disabled={deleting}>{deleting ? 'Deleting...' : 'Delete'}</Button>
                </DialogActions>
            </Dialog>
        </>
    );
}

export default function Plc() {
    const { projectUuid } = useContext(AdminContext) as { projectUuid: string };
    const { setBreadcrumb } = useContext(BreadcrumbContext) as { setBreadcrumb: (items: { name: string }[]) => void };
    useEffect(() => { setBreadcrumb([{ name: 'Preferential Location Charges' }]); }, [setBreadcrumb]);
    return <PlcProject key={projectUuid} projectUuid={projectUuid} />;
}
