import { useEffect, useState } from 'react';
import { Alert, MenuItem, TextField } from '@mui/material';
import { GetPlans, GetEstimate } from '../../services/subscription.service';

interface Props {
    currency: string;
    value: string;
    onChange: (planPriceUuid: string) => void;
    subscriptionUuid?: string;
    trialOnly?: boolean;
}

function PlanSelect({ currency, value, onChange, subscriptionUuid, trialOnly }: Props) {
    const [prices, setPrices] = useState<any[]>([]);
    const [estimate, setEstimate] = useState<any>(null);

    useEffect(() => {
        GetPlans().then((res) => setPrices((res || [])
            .filter((plan: any) => !trialOnly || plan.trialDays)
            .flatMap((plan: any) => plan.prices)));
    }, [trialOnly]);

    useEffect(() => {
        setEstimate(null);
        if (!value || trialOnly) return;
        let stale = false;
        GetEstimate(value, subscriptionUuid).then((res) => !stale && setEstimate(res.data));
        return () => { stale = true; };
    }, [value, subscriptionUuid, trialOnly]);

    return (
        <>
            <TextField select fullWidth variant="standard" label="Plan" value={value}
                onChange={(e) => onChange(e.target.value)}>
                {prices.filter((p) => p.currency === currency).map((p) => (
                    <MenuItem key={p.uuid} value={p.uuid}>
                        {p.planName} ({p.billingCycle}) {p.currency} {Number(p.amount).toLocaleString()}
                    </MenuItem>
                ))}
            </TextField>
            {estimate && (
                <Alert severity="info" sx={{ mt: 2 }}>
                    {estimate.currency} {Number(estimate.amount).toLocaleString()} for {estimate.periodStart} up to (not
                    including) {estimate.periodEnd}
                </Alert>
            )}
        </>
    );
}

export default PlanSelect;