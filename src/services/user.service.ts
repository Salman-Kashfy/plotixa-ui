import { apiUrl, emptyMutationResponse } from '../utils/constants';
import { GET, POST, PUT } from './api.service.wrapper';

export interface CreateUserPayload {
    roleUuid: string
    firstName: string
    lastName: string
    email: string
    password: string
    phoneCode: string
    phoneNumber: string
    projectUuids: string[]
}

export const GetUsers = async (
    { page = 1 },
    params: { projectUuid: string, status?: string },
) => {
    const response: any = await GET(apiUrl.users, { page, ...params });
    return response?.status
        ? response.data
        : { list: [], pagination: { page: 1, total: 0, totalPages: 0 } };
};

export const CreateUser = async (data: CreateUserPayload) => {
    const response: any = await POST(apiUrl.users, data);
    return response || emptyMutationResponse;
};

export const UpdateUser = async (uuid:string, data: any) => {
    const response: any = await PUT(apiUrl.users+'/'+uuid, data);
    return response || emptyMutationResponse;
};


export const GetUser = async (uuid: string, projectUuid: string) => {
    const response: { status: boolean; data?: any; errorMessage?: string; message?: string } | undefined =
        await GET(`${apiUrl.users}/${uuid}`, { projectUuid });
    return response || {
        status: false,
        errorMessage: 'Unable to load user details. Please try again.',
    };
};