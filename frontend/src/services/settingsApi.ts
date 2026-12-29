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

export async function changeNickname(token: string, nickname: string): Promise<void> {

    const params = new URLSearchParams({new_nickname: nickname})

    const response = await fetch(`/api/v1/manage/edit_nickname?${params}`, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${token}`,
        },
    })

    if (response.status === 409)
        throw new Error("Nickname already used.")

    if (response.status === 403)
        throw new Error("Please verify your email first.")

    if (!response.ok)
        throw new Error("Unable to change nickname.")
}


export async function changePassword(token: string, currentPassword: string, newPassword: string, confirmation: string): Promise<void> {

    const response = await fetch(`/api/v1/manage/reset_password`, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            "lastpass": currentPassword,
            "new_pass_1": newPassword,
            "new_pass_2": confirmation,
        }),
    })
    if (response.status === 403)
        throw new Error("Check your current password and make sure your email is verified.")

    if (!response.ok)
        throw new Error("Unable to update password.")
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
