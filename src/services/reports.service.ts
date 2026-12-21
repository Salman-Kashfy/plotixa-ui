import {apiUrl} from "../utils/constants";
import {GET} from "./api.service.wrapper";
import { InstallmentStatus } from "./booking.service";

export type RecoveryPayload = {
    page?: number
    export?: boolean;
    projectUuid: string;
    startDate: string;
    endDate: string
    status?: InstallmentStatus | null;
};

export type CollectionPayload = {
    projectUuid: string;
    startDate: string;
    endDate: string
    mode?: InstallmentStatus | null;
};
export const RecoveryService = async (params: RecoveryPayload) => {
    const response: any = await GET(apiUrl.recovery, params);
    return response || { status: false, message: 'Unable to fetch recovery sheet.' };
};

export const CollectionService = async (params: CollectionPayload) => {
    const response: any = await GET(apiUrl.collection, params);
    return response || { status: false, message: 'Unable to fetch collection sheet.' };
};