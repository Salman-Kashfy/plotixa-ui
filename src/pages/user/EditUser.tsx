import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Alert } from '@mui/material';
import { BreadcrumbContext } from '../../hooks/BreadcrumbContext';
import { ToastContext } from '../../hooks/ToastContext';
import { AdminContext } from '../../hooks/AdminContext';
import { USER_STATUS, ROUTES } from '../../utils/constants';
import { GetUser, UpdateUser } from '../../services/user.service';
import PageTitle from '../../components/PageTitle';
import UserForm, { type UserFormValues } from './UserForm';

function EditUser() {
    const navigate = useNavigate();
    const breadcrumbContext: any = useContext(BreadcrumbContext);
    const toastContext: any = useContext(ToastContext);
    const adminContext: any = useContext(AdminContext);
    const { id } = useParams<{ id: string }>();
    const [loading, setLoading] = useState(false);
    const [formLoader, setFormLoader] = useState(true);
    const [userData, setUserData] = useState<any>(null);
    const [loadError, setLoadError] = useState('');

    const formDefaultValues = useMemo<Partial<UserFormValues> | undefined>(() => {
        if (!userData) return undefined;

        const projectUuids = Array.isArray(userData.projectUuids)
            ? userData.projectUuids
            : Array.isArray(userData.projectUser)
              ? userData.projectUser
                    .map((item: any) => item?.project?.uuid ?? item?.projectUuid)
                    .filter(Boolean)
              : [];

        return {
            roleUuid: userData.roleUuid ?? userData.role?.uuid ?? '',
            firstName: userData.firstName ?? '',
            lastName: userData.lastName ?? '',
            email: userData.email ?? '',
            password: '',
            phoneCode: userData.phoneCode ?? '92',
            phoneNumber: userData.phoneNumber ?? '',
            projectUuids,
        };
    }, [userData]);

    const showToast = (severity: 'success' | 'error', message: string) => {
        toastContext.setToastLoading?.(false);
        toastContext.setToastSeverity(severity);
        toastContext.setToastMessage(message);
        toastContext.setToast(true);
    };

    const onSubmit = (data: UserFormValues) => {
        if (userData?.status !== USER_STATUS.ACTIVE) {
            showToast('error', 'Only active users can be updated.');
            return;
        }
        setLoading(true);
        UpdateUser(id!, data)
            .then((response) => {
                setLoading(false);
                if (response.status) {
                    showToast('success', 'User updated successfully.');
                    navigate(ROUTES.USER.LIST);
                } else {
                    showToast(
                        'error',
                        response.message || response.errorMessage || 'Unable to update user.'
                    );
                }
            })
            .catch((error) => {
                setLoading(false);
                showToast(
                    'error',
                    error?.response?.data?.message || error?.message || 'Unable to update user.'
                );
            });
    };

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([
            { to: ROUTES.USER.LIST, name: 'Users' },
            { name: 'Edit User' },
        ]);
        if (!id || !adminContext.projectUuid) return;

        setFormLoader(true);
        GetUser(id, adminContext.projectUuid)
            .then((response: any) => {
                const user = response?.data ?? response;
                if (response?.status === false || !user?.uuid) {
                    setLoadError('Unable to load user.');
                    setFormLoader(false);
                    return;
                }
                if (user.status && user.status !== USER_STATUS.ACTIVE) {
                    setLoadError('Only active users can be updated.');
                    setFormLoader(false);
                    return;
                }
                setUserData(user);
                setFormLoader(false);
            })
            .catch((error) => {
                showToast('error', error?.response?.data?.message || 'Unable to load user.');
                setFormLoader(false);
            });
    }, [id, adminContext.projectUuid]);

    return (
        <>
            <PageTitle title="Edit User" backTo={ROUTES.USER.LIST} />
            {loadError ? (
                <Alert severity="warning">{loadError}</Alert>
            ) : (
                <UserForm
                    mode="edit"
                    defaultValues={formDefaultValues}
                    callback={onSubmit}
                    btnLabel="Update"
                    loading={loading}
                    formLoader={formLoader}
                />
            )}
        </>
    );
}

export default EditUser;