import { useContext, useEffect, useState } from 'react';
import {
    Button, Card, CardContent, Table, TableBody, TableCell, TableContainer, TableRow, TextField,
} from '@mui/material';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { ToastContext } from '../../hooks/ToastContext';
import PageTitle from '../../components/PageTitle';
import TableSpinner from '../../components/TableSpinner';
import NoRowsFound from '../../components/NoRowsFound';
import { GetPendingInvoices, MarkInvoicePaid } from '../../services/subscription.service';

// Super Admin only
function PendingPayments() {
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const toastContext: any = useContext(ToastContext);
    const [rows, setRows] = useState<any[]>([]);
    const [refs, setRefs] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState('');

    const fetchRows = () => GetPendingInvoices().then((res) => {
        setRows(res);
        setLoading(false);
    });

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{ name: 'Pending Payments' }]);
        fetchRows();
    }, []);

    const markPaid = (uuid: string) => {
        setSavingId(uuid);
        MarkInvoicePaid(uuid, refs[uuid].trim()).then((res) => {
            setSavingId('');
            toastContext.setToastSeverity(res.status ? 'success' : 'error');
            toastContext.setToastMessage(res.status ? 'Payment recorded.' : res.message);
            toastContext.setToast(true);
            fetchRows();
        });
    };

    return (
        <>
            <PageTitle title="Pending Payments" />
            <Card>
                <CardContent sx={{ p: 3 }}>
                    <TableContainer>
                        <Table sx={{ minWidth: 650 }}>
                            <TableBody>
                                {rows.map((r) => (
                                    <TableRow key={r.uuid}>
                                        <TableCell>{r.developerName} / {r.projectName}</TableCell>
                                        <TableCell>{r.periodStart} to {r.periodEnd}</TableCell>
                                        <TableCell>{r.currency} {Number(r.amount).toLocaleString()}</TableCell>
                                        <TableCell>
                                            <TextField variant="standard" placeholder="Payment reference" value={refs[r.uuid] || ''}
                                                onChange={(e) => setRefs({ ...refs, [r.uuid]: e.target.value })} />
                                        </TableCell>
                                        <TableCell>
                                            <Button size="small" variant="contained"
                                                disabled={!refs[r.uuid]?.trim() || !!savingId}
                                                onClick={() => markPaid(r.uuid)}>Mark paid</Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                <TableSpinner loading={loading} colSpan={5} rowCount={rows.length} />
                                <NoRowsFound loading={loading} colSpan={5} rowCount={rows.length} />
                            </TableBody>
                        </Table>
                    </TableContainer>
                </CardContent>
            </Card>
        </>
    );
}

export default PendingPayments;