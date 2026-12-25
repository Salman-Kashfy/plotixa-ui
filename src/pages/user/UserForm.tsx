import { useContext, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
    Box,
    Card,
    CardContent,
    FormControl,
    FormHelperText,
    IconButton,
    InputAdornment,
    InputLabel,
    MenuItem,
    Select,
    Typography,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import Grid from '@mui/material/Grid2';
import LoadingButton from '@mui/lab/LoadingButton';
import { AdminContext } from '../../hooks/AdminContext';
import FormInput from '../../components/FormInput';
import ProgressBar from '../../components/ProgressBar';
import { SelectClearIcon } from '../../components/SelectClearIcon';
// Adjust these two imports to match your services
import { GetRoles } from '../../services/role.service';
import { GetProjects } from '../../services/projects.service';

export type UserFormValues = {
    roleUuid: string;
    firstName: string;
    lastName: string;
    email: string;
    password?: string;
    phoneCode: string;
    phoneNumber: string;
    projectUuids: string[];
};

type Props = {
    mode: 'create' | 'edit';
    callback: (data: UserFormValues) => void;
    btnLabel: string;
    loading: boolean;
    formLoader?: boolean;
    defaultValues?: Partial<UserFormValues>;
};

const emptyValues: UserFormValues = {
    roleUuid: '',
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phoneCode: '92',
    phoneNumber: '',
    projectUuids: [],
};

const clearableSelectControlSx = {
    '&:hover .clear-select-btn': {
        opacity: 1,
    },
};

const toList = (res: any): any[] =>
    Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : res?.data?.list || [];

const required = (label: string) => ({ required: `${label} is required` });

function UserForm({
    mode,
    callback,
    btnLabel,
    loading,
    formLoader = false,
    defaultValues,
}: Props) {
    const adminContext: any = useContext(AdminContext);
    const developerUuid = adminContext?.admin?.developerUuid;
    const [roles, setRoles] = useState<any[]>([]);
    const [projects, setProjects] = useState<any[]>([]);
    const [showPassword, setShowPassword] = useState(false);

    const { control, handleSubmit, reset, clearErrors, setValue } = useForm<UserFormValues>({
        mode: 'onChange',
        defaultValues: { ...emptyValues, ...defaultValues },
    });

    useEffect(() => {
        GetRoles().then((res: any) => setRoles(toList(res))).catch(() => setRoles([]));
    }, []);

    useEffect(() => {
        if (!developerUuid) {
            setProjects([]);
            return;
        }
        GetProjects(developerUuid)
            .then((res: any) => setProjects(toList(res)))
            .catch(() => setProjects([]));
    }, [developerUuid]);

    // Fill the form once the user being edited has loaded
    useEffect(() => {
        if (defaultValues) {
            reset({ ...emptyValues, ...defaultValues, password: '' });
            setShowPassword(false);
        }
    }, [defaultValues, reset]);

    const onSubmit = (data: UserFormValues) => {
        const payload = { ...data, projectUuid: adminContext.projectUuid };
        if (mode === 'edit' && !payload.password) delete payload.password;
        callback(payload);
    };

    const isBusy = loading || formLoader;

    return (
        <form noValidate onSubmit={handleSubmit(onSubmit)}>
            <Card>
                <ProgressBar formLoader={isBusy}>{null}</ProgressBar>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <Typography variant="h6" sx={{ mb: { xs: 2, sm: 3 } }}>
                        User Details
                    </Typography>
                    <Grid container spacing={3}>
                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="firstName"
                                control={control}
                                rules={{
                                    validate: (v: string) => !!v?.trim() || 'First name is required',
                                }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormInput
                                        fullWidth
                                        error={error}
                                        field={field}
                                        value={field.value}
                                        label="First name"
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="lastName"
                                control={control}
                                render={({ field, fieldState: { error } }) => (
                                    <FormInput
                                        fullWidth
                                        error={error}
                                        field={field}
                                        value={field.value}
                                        label="Last name"
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="email"
                                control={control}
                                rules={{
                                    ...required('Email'),
                                    pattern: {
                                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                        message: 'Enter a valid email',
                                    },
                                }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormInput
                                        fullWidth
                                        error={error}
                                        field={field}
                                        value={field.value}
                                        label="Email"
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="password"
                                control={control}
                                rules={{
                                    validate: (v?: string) => {
                                        const trimmed = v?.trim() ?? '';
                                        if (mode === 'create' && !trimmed) {
                                            return 'Password is required';
                                        }
                                        if (trimmed && trimmed.length < 6) {
                                            return 'Password must be at least 6 characters';
                                        }
                                        return true;
                                    },
                                }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormInput
                                        fullWidth
                                        type={showPassword ? 'text' : 'password'}
                                        error={error}
                                        field={field}
                                        value={field.value}
                                        label="Password"
                                        params={{
                                            autoComplete: 'new-password',
                                            helperText:
                                                mode === 'edit'
                                                    ? 'Leave blank to keep current password'
                                                    : undefined,
                                            InputProps: {
                                                endAdornment: (
                                                    <InputAdornment position="end">
                                                        <IconButton
                                                            aria-label={
                                                                showPassword
                                                                    ? 'Hide password'
                                                                    : 'Show password'
                                                            }
                                                            onClick={() =>
                                                                setShowPassword((prev) => !prev)
                                                            }
                                                            onMouseDown={(e) => e.preventDefault()}
                                                            edge="end"
                                                            size="small"
                                                        >
                                                            {showPassword ? (
                                                                <VisibilityOff fontSize="small" />
                                                            ) : (
                                                                <Visibility fontSize="small" />
                                                            )}
                                                        </IconButton>
                                                    </InputAdornment>
                                                ),
                                            },
                                        }}
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="roleUuid"
                                control={control}
                                rules={required('Role')}
                                render={({ field, fieldState: { error } }) => (
                                    <FormControl
                                        variant="standard"
                                        fullWidth
                                        error={!!error}
                                        sx={clearableSelectControlSx}
                                    >
                                        <InputLabel>Role</InputLabel>
                                        <Select
                                            {...field}
                                            value={field.value ?? ''}
                                            label="Role"
                                            sx={{ pr: field.value ? 3 : 0 }}
                                            endAdornment={
                                                <SelectClearIcon
                                                    visible={Boolean(field.value)}
                                                    ariaLabel="Clear role selection"
                                                    onClear={() => {
                                                        setValue('roleUuid', '', {
                                                            shouldValidate: false,
                                                            shouldDirty: true,
                                                        });
                                                        clearErrors('roleUuid');
                                                    }}
                                                />
                                            }
                                        >
                                            {roles.map((r) => (
                                                <MenuItem key={r.uuid} value={r.uuid}>
                                                    {r.displayName}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                        {error?.message && (
                                            <FormHelperText>{error.message}</FormHelperText>
                                        )}
                                    </FormControl>
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="phoneCode"
                                control={control}
                                rules={required('Phone code')}
                                render={({ field, fieldState: { error } }) => (
                                    <FormInput
                                        fullWidth
                                        error={error}
                                        field={field}
                                        value={field.value}
                                        label="Phone code"
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="phoneNumber"
                                control={control}
                                rules={required('Phone number')}
                                render={({ field, fieldState: { error } }) => (
                                    <FormInput
                                        fullWidth
                                        error={error}
                                        field={field}
                                        value={field.value}
                                        label="Phone number"
                                    />
                                )}
                            />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <Controller
                                name="projectUuids"
                                control={control}
                                rules={{
                                    validate: (v: string[]) =>
                                        v?.length > 0 || 'Select at least one project',
                                }}
                                render={({ field, fieldState: { error } }) => (
                                    <FormControl
                                        variant="standard"
                                        fullWidth
                                        error={!!error}
                                        sx={clearableSelectControlSx}
                                    >
                                        <InputLabel>Projects</InputLabel>
                                        <Select
                                            {...field}
                                            multiple
                                            value={field.value ?? []}
                                            label="Projects"
                                            sx={{ pr: field.value?.length ? 3 : 0 }}
                                            endAdornment={
                                                <SelectClearIcon
                                                    visible={Boolean(field.value?.length)}
                                                    ariaLabel="Clear projects selection"
                                                    onClear={() => {
                                                        setValue('projectUuids', [], {
                                                            shouldValidate: false,
                                                            shouldDirty: true,
                                                        });
                                                        clearErrors('projectUuids');
                                                    }}
                                                />
                                            }
                                        >
                                            {projects.map((p) => (
                                                <MenuItem key={p.uuid} value={p.uuid}>
                                                    {p.name}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                        {error?.message && (
                                            <FormHelperText>{error.message}</FormHelperText>
                                        )}
                                    </FormControl>
                                )}
                            />
                        </Grid>
                    </Grid>
                </CardContent>
            </Card>

            <Box sx={{ mt: 3, textAlign: { xs: 'center', md: 'right' } }}>
                <LoadingButton
                    variant="contained"
                    type="submit"
                    loading={loading}
                    disabled={loading}
                    sx={{ width: { xs: '100%', sm: 'auto' } }}
                >
                    {btnLabel}
                </LoadingButton>
            </Box>
        </form>
    );
}

export default UserForm;