import type { RegisterRequest, User, UserAuth } from "@/types/auth"

export async function login(username: string, password: string): Promise<UserAuth> {

    const loginFormated = new URLSearchParams()

    loginFormated.append("username", username)
    loginFormated.append("password", password)

    const response = await fetch("/api/v1/auth/login",  {
        method: "POST",
        headers: {
            "Content-Type" : "application/x-www-form-urlencoded"
        },
        body: loginFormated
    })

    if (!response.ok) {
        if (response.status === 401)
            throw new Error("Incorrect username or password.")
        if (response.status === 503)
            throw new Error("Unable to send the verification email. Please try again.")
        throw new Error("Unable to log in. Please try again.")
    }

    const data : UserAuth = await response.json()

    return data
}

export async function register(registerInfo: RegisterRequest): Promise<User> {

    const response = await fetch("/api/v1/auth/register",  {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(registerInfo)
    })

    if (!response.ok) {
        throw new Error("Unable to create your account. Check your email and nickname.")
    }

    const data : User = await response.json()

    return data
}

export async function is2FAValidated(token: string): Promise<boolean> {

    const response = await fetch("/api/v1/auth/is_2FA_validated", {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`
        },
        cache: "no-store"
    })

    if (response.status === 500)
        return false

    if (!response.ok)
        throw new Error("Unable to check verification. Please log in again.")

    const data : boolean = await response.json()

    return data
}

export async function verify2FA(token: string, code: number): Promise<void> {

    const response = await fetch("/api/v1/auth/verify_2FA", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ code: code })
    })

    if (response.status === 400)
        throw new Error("Invalid or expired code. Please try again or request a new code.")

    if (response.status === 401)
        throw new Error("Session expired. Please log in again.")

    if (!response.ok)
        throw new Error("Unable to verify your code. Please try again.")
}

export async function resend2FA(token: string): Promise<void> {

    const response = await fetch("/api/v1/auth/resend_2FA_mail", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`
        }
    })

    if (response.status === 401)
        throw new Error("Session expired. Please log in again.")

    if (!response.ok)
        throw new Error("Unable to resend the code. Please try again.")
}

export async function verifyAuth(token: string): Promise<UserAuth> {

    const response = await fetch("/api/v1/auth/verif-token", {
        
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`
        },
    })

    if (!response.ok)
        throw new Error(`Reponse status : ${response.status}`)

    const data : UserAuth = await response.json()

    return data
}

export async function logout(token: string): Promise<void> {
    const response = await fetch("/api/v1/auth/logout", {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (!response.ok && response.status !== 401) {
        throw new Error("Unable to log out. Please try again.");
    }
}
