import { useContext, useEffect, useState } from 'react';
import {
    Button,
    Card,
    CardContent,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tooltip,
} from '@mui/material';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { ToastContext } from '../../hooks/ToastContext';
import PageTitle from '../../components/PageTitle';
import TableSpinner from '../../components/TableSpinner';
import NoRowsFound from '../../components/NoRowsFound';
import AppDialog from '../../components/AppDialog';
import PlanSelect from './PlanSelect';
import {AdminContext} from '../../hooks/AdminContext';
import {
    GetSubscriptions,
    GetInvoices,
    Subscribe,
    StartTrial,
    UpgradeTrial,
    ChangePlan,
    CancelSubscription,
    GetDeveloperId,
} from '../../services/subscription.service';
import { BillingCycle, BILLING_CYCLE_LABELS, CYCLE_ORDER } from '../../utils/constants';

type Action = 'subscribe' | 'trial' | 'upgrade' | 'change';

const TITLES: Record<Action, string> = {
    subscribe: 'Subscribe',
    trial: 'Start trial',
    upgrade: 'Upgrade from trial',
    change: 'Change plan',
};

const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '—';
    const d = new Date(`${dateStr}T00:00:00+05:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Karachi',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(d);
};

const statusChipColor = (status: string, cancelAtPeriodEnd?: boolean) => {
    if (cancelAtPeriodEnd) return 'warning' as const;
    switch (status) {
        case 'active':
            return 'success' as const;
        case 'pending':
        case 'trial':
            return 'info' as const;
        case 'past_due':
            return 'error' as const;
        default:
            return 'default' as const;
    }
};

function Subscription() {
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const adminContext: any = useContext(AdminContext)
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
            const subs = res.list.filter((e:any) => e.subscription !== null) || []
            const projects = adminContext.projects
            if(subs.length){
                for (let i = 0; i < projects.length; i++) {
                    const sub = subs.find((item: any) => item.projectUuid === projects[i].uuid);
                    if (sub) {
                        projects[i] = {
                            ...projects[i],
                            subscription: sub.subscription,
                        };
                    }
                }
            }else{
                for (let i = 0; i < projects.length; i++) {
                    projects[i] = {
                        ...projects[i],
                        subscription: null,
                    };
                }
            } 
            localStorage.setItem('USER_PROJECTS', JSON.stringify(projects));
            adminContext.setProjects(projects);
            setRows(res.list || []);
            setTrialUsed(res.trialUsed ?? true);
            setLoading(false);
        });
    };

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{ name: 'Subscription' }]);
        fetchRows();
    }, []);

    const open = (action: Action, row: any) => {
        setPlanPriceUuid('');
        setDialog({ action, row });
    };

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
        const request =
            action === 'change'
                ? ChangePlan(row.subscription.uuid, planPriceUuid, row.projectUuid)
                : action === 'upgrade'
                  ? UpgradeTrial(body)
                  : action === 'trial'
                    ? StartTrial(body)
                    : Subscribe(body);
        request.then((res) =>
            finish(
                res,
                action === 'change'
                    ? 'Plan changes at next renewal.'
                    : action === 'trial'
                      ? 'Trial started.'
                      : 'Invoice created. Access starts after payment.',
            ),
        );
    };

    const today = new Date().toLocaleDateString('en-CA');

    const handleInvoices = (uuid: string) =>
        GetInvoices(uuid, developerUuid).then((res: any) => setInvoices(res || []));

    const cancelMessage = () => {
        const sub = cancelRow?.subscription;
        const status = sub?.status?.toLowerCase();
        if (status === 'active') {
            return `No further renewals. Access continues until ${formatDate(sub.paidUntil)}.`;
        }
        if (status === 'trial') return 'Your trial ends immediately and cannot be restarted.';
        return 'This ends the subscription immediately.';
    };

    const columns = ['Project', 'Plan', 'Status', 'Paid until', 'Payment in Review', 'Actions'];
    const currentPlanPriceUuid = dialog?.row?.subscription?.price?.uuid;
    const isSameAsCurrent = !!currentPlanPriceUuid && planPriceUuid === currentPlanPriceUuid;

    return (
        <>
            <PageTitle title="Subscription" />
            <Card>
                <CardContent sx={{ p: 3 }}>
                    <TableContainer>
                        <Table sx={{ minWidth: 780 }}>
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
                                {rows.map((row) => {
                                    const sub = row.subscription;
                                    const due = sub?.pendingInvoice;
                                    const rawStatus: string = sub?.status || '';
                                    const status = rawStatus.toLowerCase();
                                    const expired = status === 'trial' && sub.paidUntil <= today;
                                    const statusText = !sub
                                        ? 'NOT SUBSCRIBED'
                                        : sub.cancelAtPeriodEnd
                                          ? 'CANCELLING'
                                          : rawStatus.toUpperCase();

                                    return (
                                        <TableRow hover key={row.projectUuid}>
                                            <TableCell>{row.projectName}</TableCell>
                                            <TableCell>
                                                {sub ? (
                                                    <Stack direction="row" spacing={1} alignItems="center">
                                                        <span>
                                                            {sub.price.planName} ({BILLING_CYCLE_LABELS[sub.price.billingCycle as BillingCycle] ?? sub.price.billingCycle})
                                                        </span>
                                                       
                                                    </Stack>
                                                ) : (
                                                    '—'
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    size="small"
                                                    label={statusText}
                                                    color={statusChipColor(status, sub?.cancelAtPeriodEnd)}
                                                />
                                            </TableCell>
                                            <TableCell>{formatDate(sub?.paidUntil)}</TableCell>
                                            <TableCell>
                                                {due
                                                    ? `${due.currency} ${Number(due.amount).toLocaleString()}`
                                                    : '—'}
                                            </TableCell>
                                            <TableCell>
                                                <Stack direction="row" spacing={1} alignItems="center">
                                                    {!sub && (
                                                        <Button size="small" onClick={() => open('subscribe', row)}>
                                                            Subscribe
                                                        </Button>
                                                    )}
                                                    {!sub && !trialUsed && (
                                                        <Button size="small" onClick={() => open('trial', row)}>
                                                            Free trial
                                                        </Button>
                                                    )}
                                                    {status === 'trial' && !sub?.cancelAtPeriodEnd && (
                                                        <Button
                                                            size="small"
                                                            variant="contained"
                                                            onClick={() => open('upgrade', row)}
                                                        >
                                                            Upgrade
                                                        </Button>
                                                    )}
                                                    {['active', 'past_due'].includes(status) &&
                                                        !sub.cancelAtPeriodEnd && (
                                                            <Tooltip title="Change plan">
                                                                <IconButton
                                                                    size="small"
                                                                    color="primary"
                                                                    aria-label="Change plan"
                                                                    onClick={() => open('change', row)}
                                                                >
                                                                    <SwapHorizIcon fontSize="small" />
                                                                </IconButton>
                                                            </Tooltip>
                                                        )}
                                                    {sub && (
                                                        <Button
                                                            size="small"
                                                            onClick={() => handleInvoices(sub.uuid)}
                                                        >
                                                            Invoices
                                                        </Button>
                                                    )}
                                                    {sub && !sub.cancelAtPeriodEnd && (
                                                        <Button
                                                            size="small"
                                                            color="error"
                                                            onClick={() => setCancelRow(row)}
                                                        >
                                                            Cancel
                                                        </Button>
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

            <Dialog open={!!dialog} onClose={() => setDialog(null)} fullWidth maxWidth="sm">
                <DialogTitle>
                    {dialog && `${TITLES[dialog.action]}: ${dialog.row.projectName}`}
                </DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    {dialog && (
                        <PlanSelect
                            currency={dialog.row.currency}
                            value={planPriceUuid}
                            row={dialog.row}
                            onChange={setPlanPriceUuid}
                            currentPlanPriceUuid={currentPlanPriceUuid}
                            subscriptionUuid={
                                dialog.action === 'change' ? dialog.row.subscription.uuid : undefined
                            }
                            trialOnly={dialog.action === 'trial'}
                        />
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDialog(null)}>Close</Button>
                    <Button
                        variant="contained"
                        disabled={!planPriceUuid || isSameAsCurrent || saving}
                        onClick={submit}
                    >
                        Confirm
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog open={!!invoices} onClose={() => setInvoices(null)} fullWidth maxWidth="sm">
                <DialogTitle>Invoices</DialogTitle>
                <DialogContent>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell><strong>Billing Period</strong></TableCell>
                                <TableCell><strong>Amount</strong></TableCell>
                                <TableCell><strong>Status</strong></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {invoices?.map((i) => (
                                <TableRow key={i.uuid}>
                                    <TableCell>
                                        {formatDate(i.periodStart)} – {formatDate(i.periodEnd)}
                                    </TableCell>
                                    <TableCell>
                                        {i.currency} {Number(i.amount).toLocaleString()}
                                    </TableCell>
                                    <TableCell>
                                        <Chip size="small" label={i.status} />
                                    </TableCell>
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
                    CancelSubscription(cancelRow.subscription.uuid, cancelRow.projectUuid).then((res) =>
                        finish(res, 'Subscription cancelled.'),
                    );
                }}
            />
        </>
    );
}

export default Subscription;