import { apiUrl } from '../utils/constants';
import { DELETE, GET, POST } from './api.service.wrapper';

export const GetRoles = async () => {
    const response = await GET(apiUrl.roles);
    return response?.status ? response : {};
}