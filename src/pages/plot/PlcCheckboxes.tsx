import { useEffect, useState } from 'react';
import { Box, Checkbox, CircularProgress, FormControlLabel, FormHelperText, Typography } from '@mui/material';
import { GetPlcs } from '../../services/plc.service';
import { displayAmount } from '../../utils/format';

type Plc = { uuid: string; name: string; price: number };

type Props = {
    projectUuid: string;
    currencyCode: string;
    selectedUuids: string[];
    onSelectionChange: (uuids: string[]) => void;
    onPlcPricesChange?: (prices: Record<string, number>) => void;
};

export default function PlcCheckboxes({ projectUuid, currencyCode, selectedUuids, onSelectionChange, onPlcPricesChange }: Props) {
    const [plcs, setPlcs] = useState<Plc[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!projectUuid) return;
        setLoading(true);
        setError('');
        GetPlcs(projectUuid).then((data) => {
            setPlcs(data);
            const priceMap = data.reduce((acc: Record<string, number>, plc: Plc) => {
                acc[plc.uuid] = Number(plc.price);
                return acc;
            }, {});
            if (onPlcPricesChange) {
                onPlcPricesChange(priceMap);
            }
        }).catch(() => {
            setError('Unable to load PLCs.');
        }).finally(() => {
            setLoading(false);
        });
    }, [projectUuid, onPlcPricesChange]);

    const handleChange = (uuid: string, checked: boolean) => {
        if (checked) {
            onSelectionChange([...selectedUuids, uuid]);
        } else {
            onSelectionChange(selectedUuids.filter((id) => id !== uuid));
        }
    };

    if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}><CircularProgress size={24} /></Box>;
    if (error) return <FormHelperText error>{error}</FormHelperText>;
    if (!plcs.length) return <Typography variant="body2" color="textSecondary">No PLCs available.</Typography>;

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {plcs.map((plc) => (
                <FormControlLabel
                    key={plc.uuid}
                    control={
                        <Checkbox
                            checked={selectedUuids.includes(plc.uuid)}
                            onChange={(e) => handleChange(plc.uuid, e.target.checked)}
                        />
                    }
                    label={`${plc.name} - ${displayAmount(currencyCode, plc.price)}`}
                />
            ))}
        </Box>
    );
}
