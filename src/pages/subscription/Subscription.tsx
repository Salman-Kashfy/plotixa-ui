import { useContext, useEffect, useState } from 'react';
import {
    Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
    Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
} from '@mui/material';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { ToastContext } from '../../hooks/ToastContext';
import PageTitle from '../../components/PageTitle';
import TableSpinner from '../../components/TableSpinner';
import NoRowsFound from '../../components/NoRowsFound';
import AppDialog from '../../components/AppDialog';
import PlanSelect from './PlanSelect';
import {
    GetSubscriptions, GetInvoices, Subscribe, StartTrial, UpgradeTrial, ChangePlan, CancelSubscription, GetDeveloperId,
} from '../../services/subscription.service';

type Action = 'subscribe' | 'trial' | 'upgrade' | 'change';

const TITLES: Record<Action, string> = {
    subscribe: 'Subscribe', trial: 'Start trial', upgrade: 'Upgrade from trial', change: 'Change plan',
};

function Subscription() {
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const toastContext: any = useContext(ToastContext);
    const [rows, setRows] = useState<any[]>([]);
    const [trialUsed, setTrialUsed] = useState(true);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [dialog, setDialog] = useState<{ action: Action; row: any } | null>(null);
    const [planPriceUuid, setPlanPriceUuid] = useState('');
    const [cancelRow, setCancelRow] = useState<any>(null);
    const [invoices, setInvoices] = useState<any[] | null>(null);

    const developerUuid = GetDeveloperId();

    const toast = (severity: string, message: string) => {
        toastContext.setToastSeverity(severity);
        toastContext.setToastMessage(message);
        toastContext.setToast(true);
    };

    const fetchRows = () => {
        setLoading(true);
        GetSubscriptions(developerUuid).then((res: any) => {
            setRows(res.list || []);
            setTrialUsed(res.trialUsed ?? true);
            setLoading(false);
        });
    };

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{ name: 'Subscription' }]);
        fetchRows();
    }, []);

    const open = (action: Action, row: any) => { setPlanPriceUuid(''); setDialog({ action, row }); };

    const finish = (res: any, message: string) => {
        setSaving(false);
        if (!res.status) return toast('error', res.message);
        setDialog(null);
        setCancelRow(null);
        toast('success', message);
        fetchRows();
    };

    const submit = () => {
        if (!dialog) return;
        const { action, row } = dialog;
        const body = { projectUuid: row.projectUuid, planPriceUuid };
        setSaving(true);
        const request = action === 'change' ? ChangePlan(row.subscription.uuid, planPriceUuid, row.projectUuid)
            : action === 'upgrade' ? UpgradeTrial(body)
                : action === 'trial' ? StartTrial(body) : Subscribe(body);
        request.then((res) => finish(res, action === 'change' ? 'Plan changes at next renewal.'
            : action === 'trial' ? 'Trial started.' : 'Invoice created. Access starts after payment.'));
    };

    const today = new Date().toLocaleDateString('en-CA');

    const handleInvoices = (uuid: string) => GetInvoices(uuid, developerUuid).then((res: any) => setInvoices(res || []));

    const cancelMessage = () => {
        const sub = cancelRow?.subscription;
        const status = sub?.status?.toLowerCase();
        if (status === 'active') return `No further renewals. Access continues until ${sub.paidUntil}.`;
        if (status === 'trial') return 'Your trial ends immediately and cannot be restarted.';
        return 'This ends the subscription immediately.';
    };

    const columns = ['Project', 'Plan', 'Status', 'Paid until', 'Due', 'Actions'];

    return (
        <>
            <PageTitle title="Subscription" />
            <Card>
                <CardContent sx={{ p: 3 }}>
                    <TableContainer>
                        <Table sx={{ minWidth: 700 }}>
                            <TableHead>
                                <TableRow>{columns.map((c) => <TableCell key={c}>{c}</TableCell>)}</TableRow>
                            </TableHead>
                            <TableBody>
                                {rows.map((row) => {
                                    const sub = row.subscription;
                                    const due = sub?.pendingInvoice;
                                    const status: string = sub?.status?.toLowerCase() || '';
                                    const expired = status === 'trial' && sub.paidUntil <= today;
                                    const label = !sub ? 'not subscribed'
                                        : sub.cancelAtPeriodEnd ? 'cancelling'
                                            : expired ? 'trial expired' : status.replace('_', ' ');
                                    return (
                                        <TableRow hover key={row.projectUuid}>
                                            <TableCell>{row.projectName}</TableCell>
                                            <TableCell>{sub ? `${sub.price.planName} (${sub.price.billingCycle})` : '—'}</TableCell>
                                            <TableCell>
                                                <Chip size="small" label={label} color={expired ? 'error' : 'default'} />
                                            </TableCell>
                                            <TableCell>{sub?.paidUntil || '—'}</TableCell>
                                            <TableCell>{due ? `${due.currency} ${Number(due.amount).toLocaleString()}` : '—'}</TableCell>
                                            <TableCell>
                                                <Stack direction="row" spacing={1}>
                                                    {!sub && <Button size="small" onClick={() => open('subscribe', row)}>Subscribe</Button>}
                                                    {!sub && !trialUsed && <Button size="small" onClick={() => open('trial', row)}>Free trial</Button>}
                                                    {status === 'trial' && (
                                                        <Button size="small" variant="contained" onClick={() => open('upgrade', row)}>
                                                            {due ? 'Change selected plan' : 'Upgrade'}
                                                        </Button>
                                                    )}
                                                    {['active', 'past_due'].includes(status) && !sub.cancelAtPeriodEnd && (
                                                        <Button size="small" onClick={() => open('change', row)}>Change plan</Button>
                                                    )}
                                                    {sub && <Button size="small" onClick={() => handleInvoices(sub.uuid)}>Invoices</Button>}
                                                    {sub && !sub.cancelAtPeriodEnd && (
                                                        <Button size="small" color="error" onClick={() => setCancelRow(row)}>Cancel</Button>
                                                    )}
                                                </Stack>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                                <TableSpinner loading={loading} colSpan={columns.length} rowCount={rows.length} />
                                <NoRowsFound loading={loading} colSpan={columns.length} rowCount={rows.length} />
                            </TableBody>
                        </Table>
                    </TableContainer>
                </CardContent>
            </Card>

            <Dialog open={!!dialog} onClose={() => setDialog(null)} fullWidth maxWidth="xs">
                <DialogTitle>{dialog && `${TITLES[dialog.action]}: ${dialog.row.projectName}`}</DialogTitle>
                <DialogContent>
                    {dialog && (
                        <PlanSelect
                            currency={dialog.row.currency}
                            value={planPriceUuid}
                            row={dialog.row}
                            onChange={setPlanPriceUuid}
                            subscriptionUuid={dialog.action === 'change' ? dialog.row.subscription.uuid : undefined}
                            trialOnly={dialog.action === 'trial'}
                        />
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDialog(null)}>Close</Button>
                    <Button variant="contained" disabled={!planPriceUuid || saving} onClick={submit}>Confirm</Button>
                </DialogActions>
            </Dialog>

            <Dialog open={!!invoices} onClose={() => setInvoices(null)} fullWidth maxWidth="sm">
                <DialogTitle>Invoices</DialogTitle>
                <DialogContent>
                    <Table size="small">
                        <TableBody>
                            {invoices?.map((i) => (
                                <TableRow key={i.uuid}>
                                    <TableCell>{i.periodStart} to {i.periodEnd}</TableCell>
                                    <TableCell>{i.currency} {Number(i.amount).toLocaleString()}</TableCell>
                                    <TableCell><Chip size="small" label={i.status} /></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </DialogContent>
            </Dialog>

            <AppDialog
                open={!!cancelRow}
                handleDialogClose={() => setCancelRow(null)}
                title="Cancel subscription"
                body={cancelMessage()}
                dialogBtnLoading={saving}
                dialogBtnLabel="Cancel subscription"
                onSubmit={() => {
                    setSaving(true);
                    CancelSubscription(cancelRow.subscription.uuid, cancelRow.projectUuid).then((res) => finish(res, 'Subscription cancelled.'));
                }}
            />
        </>
    );
}

export default Subscription;