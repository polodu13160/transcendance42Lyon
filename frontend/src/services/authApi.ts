import type { UserAuth } from "@/types/auth"

export async function login(username: string, password: string): Promise<UserAuth> {

    const loginFormated = new URLSearchParams()

    loginFormated.append("username", username)
    loginFormated.append("password", password)

    const response = await fetch("http://localhost:8000/api/v1/auth/login",  {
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