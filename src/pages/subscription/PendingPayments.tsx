import { useContext, useEffect, useState } from 'react';
import {
    Button,
    Card,
    CardContent,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from '@mui/material';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { ToastContext } from '../../hooks/ToastContext';
import PageTitle from '../../components/PageTitle';
import TableSpinner from '../../components/TableSpinner';
import NoRowsFound from '../../components/NoRowsFound';
import { GetPendingInvoices, MarkInvoicePaid } from '../../services/subscription.service';

const karachiDate = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
});

const karachiDateTime = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
});

const formatPeriodRange = (start?: string, end?: string) => {
    if (!start || !end) return '—';
    const s = new Date(`${start}T00:00:00+05:00`);
    const e = new Date(`${end}T00:00:00+05:00`);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
        return `${start} – ${end}`;
    }
    return `${karachiDate.format(s)} – ${karachiDate.format(e)}`;
};

const formatCreatedAt = (iso?: string) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return `${karachiDateTime.format(d)} PKT`;
};

// Super Admin only
function PendingPayments() {
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const toastContext: any = useContext(ToastContext);
    const [rows, setRows] = useState<any[]>([]);
    const [refs, setRefs] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState('');

    const fetchRows = () =>
        GetPendingInvoices().then((res) => {
            setRows(res || []);
            setLoading(false);
        });

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{ name: 'Pending Payments' }]);
        fetchRows();
    }, []);

    const markPaid = (uuid: string) => {
        const ref = (refs[uuid] || '').trim();
        if (!ref) return;
        setSavingId(uuid);
        MarkInvoicePaid(uuid, ref).then((res) => {
            setSavingId('');
            toastContext.setToastSeverity(res.status ? 'success' : 'error');
            toastContext.setToastMessage(res.status ? 'Payment recorded.' : res.message);
            toastContext.setToast(true);
            fetchRows();
        });
    };

    const columns = ['Developer / Project', 'Billing Period', 'Amount', 'Created', 'Payment Reference', 'Action'];

    return (
        <>
            <PageTitle title="Pending Payments" />
            <Card>
                <CardContent sx={{ p: 3 }}>
                    <TableContainer>
                        <Table sx={{ minWidth: 800 }}>
                            <TableHead>
                                <TableRow>
                                    {columns.map((c) => (
                                        <TableCell key={c}>
                                            <strong>{c}</strong>
                                        </TableCell>
                                    ))}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {rows.map((r) => (
                                    <TableRow hover key={r.uuid}>
                                        <TableCell>
                                            <Typography variant="body2" fontWeight={600}>
                                                {r.developerName}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {r.projectName}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            {formatPeriodRange(r.periodStart, r.periodEnd)}
                                        </TableCell>
                                        <TableCell>
                                            <strong>
                                                {r.currency} {Number(r.amount).toLocaleString()}
                                            </strong>
                                        </TableCell>
                                        <TableCell>{formatCreatedAt(r.createdAt)}</TableCell>
                                        <TableCell>
                                            <TextField
                                                variant="standard"
                                                placeholder="Payment reference"
                                                value={refs[r.uuid] || ''}
                                                onChange={(e) =>
                                                    setRefs({ ...refs, [r.uuid]: e.target.value })
                                                }
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Button
                                                size="small"
                                                variant="contained"
                                                disabled={!refs[r.uuid]?.trim() || !!savingId}
                                                onClick={() => markPaid(r.uuid)}
                                            >
                                                Mark paid
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                <TableSpinner loading={loading} colSpan={columns.length} rowCount={rows.length} />
                                <NoRowsFound loading={loading} colSpan={columns.length} rowCount={rows.length} />
                            </TableBody>
                        </Table>
                    </TableContainer>
                </CardContent>
            </Card>
        </>
    );
}

export default PendingPayments;