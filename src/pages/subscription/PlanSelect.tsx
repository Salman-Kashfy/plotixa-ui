import { useEffect, useMemo, useState } from 'react';
import {
    MenuItem,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from '@mui/material';
import { GetPlans, GetEstimate } from '../../services/subscription.service';
import { BillingCycle, BILLING_CYCLE_LABELS, CYCLE_ORDER } from '../../utils/constants';

interface Props {
    currency: string;
    value: string;
    onChange: (planPriceUuid: string) => void;
    subscriptionUuid?: string;
    currentPlanPriceUuid?: string;
    trialOnly?: boolean;
    row: any;
}

const formatKarachiDate = (dateStr?: string) => {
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

const getBillingCycleLabel = (cycle?: string) => {
    if (!cycle) return '—';
    const normalized = cycle.toUpperCase() as BillingCycle;
    return BILLING_CYCLE_LABELS[normalized] ?? cycle;
};

function PlanSelect({
    currency,
    value,
    onChange,
    subscriptionUuid,
    currentPlanPriceUuid,
    trialOnly,
    row,
}: Props) {
    const [plans, setPlans] = useState<any[]>([]);
    const [selectedPlanKey, setSelectedPlanKey] = useState<string>('');
    const [estimate, setEstimate] = useState<any>(null);

    useEffect(() => {
        GetPlans().then((res) => {
            const list = (res || []).filter((plan: any) => !trialOnly || plan.trialDays);
            setPlans(list);
        });
    }, [trialOnly]);

    // Group unique plans for the project's currency so "Standard" appears once
    const planOptions = useMemo(() => {
        const map = new Map<
            string,
            {
                key: string;
                planName: string;
                prices: any[];
            }
        >();

        for (const plan of plans) {
            const matchingPrices = (plan.prices || [])
                .filter((p: any) => p.currency === currency)
                .sort(
                    (a: any, b: any) =>
                        (CYCLE_ORDER[String(a.billingCycle).toUpperCase()] ?? 99) -
                        (CYCLE_ORDER[String(b.billingCycle).toUpperCase()] ?? 99),
                );

            if (!matchingPrices.length) continue;

            const key = String(plan.uuid ?? plan.id ?? plan.name);
            const existing = map.get(key);
            if (existing) {
                existing.prices.push(...matchingPrices);
            } else {
                map.set(key, {
                    key,
                    planName: plan.name || matchingPrices[0].planName,
                    prices: matchingPrices,
                });
            }
        }

        return Array.from(map.values());
    }, [plans, currency]);

    // Sync selectedPlanKey if parent resets `value` to ''
    useEffect(() => {
        if (!value) {
            setSelectedPlanKey('');
            setEstimate(null);
            return;
        }
        const owner = planOptions.find((opt) => opt.prices.some((p: any) => p.uuid === value));
        if (owner && owner.key !== selectedPlanKey) {
            setSelectedPlanKey(owner.key);
        }
    }, [value, planOptions, selectedPlanKey]);

    const activePlan = useMemo(
        () => planOptions.find((opt) => opt.key === selectedPlanKey) || null,
        [planOptions, selectedPlanKey],
    );

    const activePrice = useMemo(
        () => activePlan?.prices.find((p: any) => p.uuid === value) || null,
        [activePlan, value],
    );

    useEffect(() => {
        setEstimate(null);
        if (!value || trialOnly) return;
        let stale = false;
        const projectUuid = row.projectUuid;
        GetEstimate(value, projectUuid, subscriptionUuid).then(
            (res) => !stale && setEstimate(res),
        );
        return () => {
            stale = true;
        };
    }, [value, subscriptionUuid, trialOnly, row.projectUuid]);

    const handlePlanChange = (nextPlanKey: string) => {
        setSelectedPlanKey(nextPlanKey);
        const nextPlan = planOptions.find((opt) => opt.key === nextPlanKey);
        if (!nextPlan?.prices.length) {
            onChange('');
            return;
        }
        // Prefer the first non-current price if available
        const firstAvailable =
            nextPlan.prices.find((p: any) => p.uuid !== currentPlanPriceUuid) || nextPlan.prices[0];
        onChange(firstAvailable.uuid);
    };

    return (
        <>
            <Stack spacing={2}>
                <TextField
                    select
                    fullWidth
                    variant="standard"
                    label="Plan"
                    value={selectedPlanKey}
                    onChange={(e) => handlePlanChange(e.target.value)}
                >
                    {planOptions.map((opt) => {
                        const allCurrent =
                            !!currentPlanPriceUuid &&
                            opt.prices.every((p: any) => p.uuid === currentPlanPriceUuid);
                        return (
                            <MenuItem key={opt.key} value={opt.key} disabled={allCurrent}>
                                {opt.planName}
                                {allCurrent ? ' (Current)' : ''}
                            </MenuItem>
                        );
                    })}
                </TextField>

                {activePlan && (
                    <TextField
                        select
                        fullWidth
                        variant="standard"
                        label="Billing Cycle"
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                    >
                        {activePlan.prices.map((p: any) => {
                            const isCurrent =
                                !!currentPlanPriceUuid && p.uuid === currentPlanPriceUuid;
                            return (
                                <MenuItem key={p.uuid} value={p.uuid} disabled={isCurrent}>
                                    {getBillingCycleLabel(p.billingCycle)}
                                    {isCurrent ? ' (Current)' : ''}
                                </MenuItem>
                            );
                        })}
                    </TextField>
                )}
            </Stack>

            {estimate && (
                <TableContainer
                    sx={{
                        mt: 2.5,
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 1,
                    }}
                >
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell><strong>Plan</strong></TableCell>
                                <TableCell><strong>Cycle</strong></TableCell>
                                <TableCell><strong>Period</strong></TableCell>
                                <TableCell align="right"><strong>Amount</strong></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            <TableRow>
                                <TableCell>
                                    {estimate.planName || activePlan?.planName || '—'}
                                </TableCell>
                                <TableCell>
                                    {getBillingCycleLabel(
                                        estimate.billingCycle || activePrice?.billingCycle,
                                    )}
                                </TableCell>
                                <TableCell>
                                    {formatKarachiDate(estimate.periodStart)} –{' '}
                                    {formatKarachiDate(estimate.periodEnd)}
                                    <Typography
                                        variant="caption"
                                        display="block"
                                        color="text.secondary"
                                    >
                                        Exclusive of end date (PKT)
                                    </Typography>
                                </TableCell>
                                <TableCell align="right">
                                    <strong>
                                        {estimate.currency}{' '}
                                        {Number(estimate.amount).toLocaleString()}
                                    </strong>
                                </TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
        </>
    );
}

export default PlanSelect;