import {GetUserPermissions, GetAuthUser} from "../services/auth/auth.service";
import {first} from "lodash";

export function hasPermission(permission: string | string[]): boolean {
    const permissions = GetUserPermissions()
    return permissions.includes('*') || [permission].flat().some((p) => permissions.includes(p))
}

export function getAuthGym():string {
    const { gyms } = GetAuthUser()
    return first(gyms)
}

export function getAuthBrand():string {
    const { brands } = GetAuthUser()
    return first(brands)
}