import {getProfile} from "@/services/profileApi";
import type {User} from "@/types/auth";

export interface SettingsProfile {
    user: User & {image_profile_url: string | null}
    is_not_passwd: boolean
}

export async function getSettingsProfile(token: string, username: string, signal: AbortSignal): Promise<SettingsProfile> {

    const profile = await getProfile(token, username, signal)
    if (!profile.is_your_profile || !("user_email" in profile.user))
        throw new Error("Personal information is only available on your own profile.")

    return {
        user: profile.user,
        is_not_passwd: profile.is_not_passwd,
    }
}

async function settingsRequest(token: string, path: string, method: "PUT" | "GET" | "DELETE"): Promise<void> {

    const response = await fetch(`/api/v1/${path}`, {
        method,
        headers: {
            Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
    })

    if (!response.ok)
        throw new Error(response.statusText || String(response.status))
}

export async function changeNickname(token: string, nickname: string): Promise<string> {

    const response = await fetch(`/api/v1/manage/edit_nickname`, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nickname: nickname }),
    })
    if (!response.ok)
        throw new Error(response.statusText || String(response.status))
    return await response.json()
}


export async function changePassword(token: string, currentPassword: string, newPassword: string, confirmation: string): Promise<void> {

    const params = new URLSearchParams({
        lastpass: currentPassword,
        new_pass_1: newPassword,
        new_pass_2: confirmation,
    })

    await settingsRequest(token, `manage/reset_password?${params}`, "PUT")
}

export async function requestDataExport(token: string): Promise<string> {

    const response = await fetch(`/api/v1/gdpr/export`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
        }
    })
    if (!response.ok)
        throw new Error(response.statusText || String(response.status))
    return response.json()
}

export async function deleteAccount(token: string): Promise<void> {
    await settingsRequest(token, "gdpr/delete", "DELETE")
}
