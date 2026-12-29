import { useEffect, useState } from 'react';
import {
    MenuItem,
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

function PlanSelect({
    currency,
    value,
    onChange,
    subscriptionUuid,
    currentPlanPriceUuid,
    trialOnly,
    row,
}: Props) {
    const [prices, setPrices] = useState<any[]>([]);
    const [estimate, setEstimate] = useState<any>(null);

    useEffect(() => {
        GetPlans().then((res) =>
            setPrices(
                (res || [])
                    .filter((plan: any) => !trialOnly || plan.trialDays)
                    .flatMap((plan: any) => plan.prices),
            ),
        );
    }, [trialOnly]);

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

    const filteredPrices = prices.filter((p) => p.currency === currency);
    const selectedPrice = filteredPrices.find((p) => p.uuid === value);

    return (
        <>
            <TextField
                select
                fullWidth
                variant="standard"
                label="Plan"
                value={value}
                onChange={(e) => onChange(e.target.value)}
            >
                {filteredPrices.map((p) => {
                    const isCurrent = !!currentPlanPriceUuid && p.uuid === currentPlanPriceUuid;
                    return (
                        <MenuItem key={p.uuid} value={p.uuid} disabled={isCurrent}>
                            {p.planName}
                            {isCurrent ? ' (Current)' : ''}
                        </MenuItem>
                    );
                })}
            </TextField>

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
                                <TableCell>{estimate.planName || selectedPrice?.planName || '—'}</TableCell>
                                <TableCell sx={{ textTransform: 'capitalize' }}>
                                    {estimate.billingCycle || selectedPrice?.billingCycle || '—'}
                                </TableCell>
                                <TableCell>
                                    {formatKarachiDate(estimate.periodStart)} – {formatKarachiDate(estimate.periodEnd)}
                                    <Typography variant="caption" display="block" color="text.secondary">
                                        Exclusive of end date (PKT)
                                    </Typography>
                                </TableCell>
                                <TableCell align="right">
                                    <strong>
                                        {estimate.currency} {Number(estimate.amount).toLocaleString()}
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