import { apiUrl, emptyMutationResponse } from '../utils/constants';
import { GET, POST, PATCH, DELETE } from './api.service.wrapper';
import { SubscriptionStatus } from '../common/enums';

export const GetPlans = async () => {
    const response: any = await GET(`${apiUrl.subscriptions}/plans`, {});
    return response?.status ? response.data : [];
};

export const GetEstimate = async (planPriceUuid: string, projectUuid: string, subscriptionUuid?: string) => {
    const url = subscriptionUuid
        ? `${apiUrl.subscriptions}/${subscriptionUuid}/estimate`
        : `${apiUrl.subscriptions}/estimate`;
    const response: any = await GET(url, { planPriceUuid, projectUuid });
    return response?.status ? response.data : null;
};

export const GetDeveloperId = () => {
    let json = JSON.parse(localStorage.getItem('ADMIN_DATA') || '{}')
    let developerId = null
    if(json.developerUuid){
        developerId = json.developerUuid;
    }else{
        json = JSON.parse(localStorage.getItem('USER_PROJECTS') || '{}')
        const projectUuid = localStorage.getItem('PROJECT_UUID');
        const project = json.filter((e: { uuid: string }) => e.uuid === projectUuid)[0];
        if(project){
            developerId = project.developer.uuid;
        }
    }
    return developerId
}

export const GetSubscriptions = async (developerUuid:string) => {
    const response: any = await GET(`${apiUrl.subscriptions}?developerUuid=${developerUuid}`, {});
    return response?.status ? response.data : { list: [], trialUsed: true };
};

export const GetInvoices = async (uuid: string, developerUuid:string) => {
    const response: any = await GET(`${apiUrl.subscriptions}/${uuid}/invoices`, { developerUuid });
    return response?.status ? response.data : [];
};

export const GetPendingInvoices = async () => {
    const response: any = await GET(`${apiUrl.subscriptions}/invoices/pending`, {});
    return response?.status ? response.data : [];
};

export const Subscribe = async (data: { projectUuid: string; planPriceUuid: string }) => {
    const response: any = await POST(apiUrl.subscriptions, data as any);
    return response || emptyMutationResponse;
};

export const SubscribeGuest = async (data: { developerName: string; projectName: string; currency: string; planPriceUuid: string }) => {
    const response: any = await POST(`${apiUrl.subscriptions}/guest`, data as any);
    return response || emptyMutationResponse;
};

export const StartTrial = async (data: { projectUuid: string; planPriceUuid: string }) => {
    const response: any = await POST(`${apiUrl.subscriptions}/trial`, data as any);
    return response || emptyMutationResponse;
};

export const UpgradeTrial = async (data: { projectUuid: string; planPriceUuid: string }) => {
    const response: any = await POST(`${apiUrl.subscriptions}/upgrade-trial`, data as any);
    return response || emptyMutationResponse;
};

export const ChangePlan = async (uuid: string, planPriceUuid: string, projectUuid: string) => {
    const response: any = await PATCH(`${apiUrl.subscriptions}/${uuid}/plan`, { planPriceUuid, projectUuid } as any);
    return response || emptyMutationResponse;
};

export const CancelSubscription = async (uuid: string, projectUuid:string) => {
    const response: any = await DELETE(`${apiUrl.subscriptions}/${uuid}`, {projectUuid});
    return response || emptyMutationResponse;
};

export const MarkInvoicePaid = async (uuid: string, paymentReference: string) => {
    const response: any = await PATCH(`${apiUrl.subscriptions}/invoices/${uuid}/paid`, { paymentReference } as any);
    return response || emptyMutationResponse;
};

export const HasAnActiveSubscription = (projects: any[] = []) => {
    return projects.some((project) => {
        const sub = project?.subscription;
        if (!sub) return false;

        if (Array.isArray(sub)) {
            return sub.some((item) => item?.status === SubscriptionStatus.ACTIVE);
        }

        return sub.status === SubscriptionStatus.ACTIVE;
    });
};