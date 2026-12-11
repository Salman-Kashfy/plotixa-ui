import Grid from '@mui/material/Grid2';
import { Control, Controller } from 'react-hook-form';
import FormInput from '../../components/FormInput';

type Props = {
    control: Control<any>;
};

function PlotAreaField({ control }: Props) {
    return (
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <Controller
                name="area"
                control={control}
                rules={{
                    required: { value: true, message: 'Area is required' },
                    validate: (value) => {
                        const area = Number(value);
                        return !isNaN(area) && area > 0
                            ? true
                            : 'Enter a positive number';
                    },
                }}
                render={({ field, fieldState: { error } }) => (
                    <FormInput
                        fullWidth
                        type="text"
                        error={error}
                        field={field}
                        value={field.value}
                        label="Area (Sq. yd.)"
                        params={{ inputProps: { step: '0.01', inputMode: 'decimal' } }}
                    />
                )}
            />
        </Grid>
    );
}

export default PlotAreaField;
