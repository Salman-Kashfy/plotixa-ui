import { apiUrl } from '../utils/constants';
import { GET, POST } from './api.service.wrapper';

type Settings = Record<string, string | null>;
type ApiResponse = { status?: boolean; message?: string; data?: unknown };

function requireSuccess(response: ApiResponse, fallback: string): unknown {
    if (!response?.status) throw new Error(response?.message || fallback);
    return response.data;
}

export async function GetSettings(projectUuid: string): Promise<Settings> {
    const data = requireSuccess(await GET(apiUrl.settings, { projectUuid }), 'Unable to load settings.');
    if (!data || typeof data !== 'object' || Array.isArray(data)
        || !Object.values(data).every((value) => typeof value === 'string' || value === null)) {
        throw new Error('Invalid settings response.');
    }
    return data as Settings;
}

export async function SaveSetting(projectUuid: string, key: string, value: string): Promise<void> {
    if (!value || typeof value !== 'string') throw new Error('Setting value is required.');
    requireSuccess(await POST(apiUrl.settings, { projectUuid, key, value }), 'Unable to save settings.');
}
