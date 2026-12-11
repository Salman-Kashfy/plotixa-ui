import { apiUrl } from '../utils/constants';
import { DELETE, GET, POST } from './api.service.wrapper';

export type Plc = { uuid: string; name: string; price: number };
export type PlcInput = { projectUuid: string; name: string; price: number; uuid?: string };

type ApiResponse = { status?: boolean; message?: string; data?: unknown };

function requireSuccess(response: ApiResponse, fallback: string): unknown {
    if (!response?.status) throw new Error(response?.message || fallback);
    return response.data;
}

function isPlc(value: unknown): value is Plc {
    if (!value || typeof value !== 'object') return false;
    const item = value as Record<string, unknown>;
    return typeof item.uuid === 'string' && typeof item.name === 'string'
        && typeof item.price === 'number' && Number.isSafeInteger(item.price) && item.price >= 0;
}

export async function GetPlcs(projectUuid: string): Promise<Plc[]> {
    const data = requireSuccess(await GET(apiUrl.plc, { projectUuid }), 'Unable to load PLCs.');
    if (!Array.isArray(data) || !data.every(isPlc)) throw new Error('Invalid PLC list response.');
    return data;
}

export async function GetPlc(uuid: string, projectUuid: string): Promise<Plc> {
    const data = requireSuccess(await GET(`${apiUrl.plc}/${encodeURIComponent(uuid)}`, { projectUuid }), 'Unable to load PLC.');
    if (!isPlc(data)) throw new Error('Invalid PLC response.');
    return data;
}

export async function UpsertPlc(data: PlcInput): Promise<void> {
    requireSuccess(await POST(apiUrl.plc, data), 'Unable to save PLC.');
}

export async function DeletePlc(uuid: string, projectUuid: string): Promise<void> {
    requireSuccess(await DELETE(`${apiUrl.plc}/${encodeURIComponent(uuid)}`, { projectUuid }), 'Unable to delete PLC.');
}
