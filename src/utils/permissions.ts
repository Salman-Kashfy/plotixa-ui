import {GetUserPermissions, GetAuthUser} from "../services/auth/auth.service";
import {first} from "lodash";

export function hasPermission(permission:string):boolean {
    const permissions = GetUserPermissions()
    return permissions.includes('*') || permissions.includes(permission)
}

export function getAuthGym():string {
    const { gyms } = GetAuthUser()
    return first(gyms)
}

export function getAuthBrand():string {
    const { brands } = GetAuthUser()
    return first(brands)
}