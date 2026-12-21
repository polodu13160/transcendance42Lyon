import type { RegisterRequest, UserAuth } from "@/types/auth"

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
        throw new Error(`Response status : ${response.status}`)
    }

    const data : UserAuth = await response.json()

    return data
}

export async function register(registerInfo: RegisterRequest): Promise<UserAuth> {

    
    const response = await fetch("/api/v1/auth/register",  {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(registerInfo)
    })

    if (!response.ok) {
        throw new Error(`Reponse status : ${response.status}`)
    }

    const data : UserAuth = await response.json()

    return data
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
