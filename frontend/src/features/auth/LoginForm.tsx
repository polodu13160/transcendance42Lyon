import { FcGoogle } from "react-icons/fc";
import { FaApple } from "react-icons/fa6";
import { FaGithub } from "react-icons/fa";

import { useState } from "react";
import type { SubmitEvent } from "react";

import { login } from "@/services/authApi";


export default function LoginForm() {

    const oAuthClasses = "flex-row gap-1 justify-center items-center flex border rounded py-2 px-4 cursor-pointer hover:bg-accent/10 active:bg-accent/30 text-[14px] border-accent"


    const [userId, setUserId] = useState("")
    const [userPass, setUserPass] = useState("")
    const [errorMsg, setErrorMsg] = useState("")

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()

        setErrorMsg("")

        try {
            const response = await login(userId, userPass)
            console.log(response)
        } catch {
            setErrorMsg("Id or Password incorrect")
        }
    }

    return (

        <div className="flex flex-col items-center justify-center"> 
            <h1 className="text-accent font-medium text-xl mt-10 mb-5">Log In with</h1>

            <div className="flex flex-row justify-center items-center mt-5 gap-2">
                <button className={oAuthClasses} ><FcGoogle size={17}></FcGoogle>Google</button>
                <button className={oAuthClasses}><FaApple size={17}></FaApple>Apple</button>
                <button className={oAuthClasses}><FaGithub size={17}></FaGithub>GitHub</button>
            </div>

            <div className="inline-flex items-center justify-center w-full">
                 <hr className="w-32 h-px my-8 bg-surface-raised  border-0"/>
                <span className="px-3 font-medium text-foreground">or</span>
                 <hr className="w-32 h-px my-8 bg-surface-raised  border-0"/>
            </div>

            <form action="#" onSubmit={handleSubmit} className="flex flex-col justify-center items-center gap-3">
                <div className="border border-border rounded-lg bg-surface px-2 py-1">
                    <input type="text" onChange={(event) => setUserId(event.target.value)} value={userId} placeholder="Username or Email address" required  />
                </div>
                <div className="border border-border rounded-lg bg-surface px-2 py-1">
                    <input type="password" value={userPass} onChange={(event) => setUserPass(event.target.value)} placeholder="Password" required  />
                </div>
                <a href="#" >Forgot your password ?</a>

                <button className="border border-accent hover:bg-accent/10 active:bg-accent/30 px-2 py-1 cursor-pointer" >Login</button>
                {
                    errorMsg.length === 0 ?
                    null
                    : <p>{errorMsg}</p>
                }

                <a className="text-xs text-accent" href="#" >Don't have an account yet ? Sign-up here</a>
            </form>
        </div>
    )
}