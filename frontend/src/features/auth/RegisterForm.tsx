import type { RegisterRequest } from "@/types/auth";
import { useState } from "react";
import type { SubmitEvent } from "react";

interface RegisterFormProps {
    onRegister: (info: RegisterRequest) => Promise<void>
    onOpenLogin?: () => void;
}

const inputClass = "w-full rounded-xl border border-input-border bg-background/70 px-4 py-3 text-foreground placeholder:text-muted/70 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export default function RegisterForm({ onOpenLogin, onRegister }: RegisterFormProps) {
    const [password, setPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")
    const [errorMsg, setErrorMsg] = useState("")
    const [firstName, setFirstName] = useState("")
    const [lastName, setLastName] = useState("")
    const [userName, setUserName] = useState("")
    const [mail, setMail] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false);


    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {

        event.preventDefault();
        setErrorMsg("")
  
        
        if (password !== confirmPassword) {
            setErrorMsg("Passwords do not match.")
            return;
        }

        setIsSubmitting(true);
        try {
            const registerObj : RegisterRequest = {
                first_name: firstName,
                last_name: lastName,
                nick_name: userName,
                user_email: mail,
                password: password
            }

            await onRegister(registerObj)
        } catch (error) {
            setErrorMsg(error instanceof Error ? error.message : "Unable to create your account.")
        } finally {
            setIsSubmitting(false);
        }

    }

    return (
        <section className="mx-auto w-full max-w-md px-1 py-2 sm:px-3" aria-labelledby="register-title">
            <header className="mb-6 text-center">
                <h1 id="register-title" className="text-3xl font-bold tracking-tight text-foreground">Create your account</h1>
                <p className="mt-2 text-sm text-muted">A few details and your collection is waiting.</p>
            </header>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="register-first-name">
                        First name
                        <input value={firstName} onChange={(event) => setFirstName(event.target.value)} id="register-first-name" name="first_name" className={inputClass} type="text" autoComplete="given-name" placeholder="Your first name" required />
                    </label>
                    <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="register-last-name">
                        Last name
                        <input value={lastName} onChange={(event) => setLastName(event.target.value)} id="register-last-name" name="last_name" className={inputClass} type="text" autoComplete="family-name" placeholder="Your last name" required />
                    </label>
                </div>

                <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="register-nickname">
                    Username
                    <input value={userName} onChange={(event) => setUserName(event.target.value)} id="register-nickname" name="nick_name" className={inputClass} type="text" autoComplete="nickname" placeholder="What should we call you in-game?" required />
                </label>

                <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="register-email">
                    Email address
                    <input value={mail} onChange={(event) => setMail(event.target.value)} id="register-email" name="user_email" className={inputClass} type="email" autoComplete="email" placeholder="you@mail.com" required />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="register-password">
                        Password
                        <input id="register-password" name="password" className={inputClass} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Choose a password" required />
                    </label>
                    <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="register-confirm-password">
                        Confirm password
                        <input id="register-confirm-password" className={inputClass} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter it again" required />
                    </label>
                </div>

                {errorMsg && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">{errorMsg}</p>}

                <p className="text-xs leading-relaxed text-muted">Your password will stay private. You can complete your profile later.</p>
                <button disabled={isSubmitting} type="submit" className="button-primary w-full rounded-xl px-4 py-3 font-bold transition">{isSubmitting ? "Account in creation ..." : "Register"}</button>
            </form>

            <p className="mt-5 text-center text-sm text-muted">
                Already have an account?{" "}
                <button type="button" disabled={isSubmitting} onClick={onOpenLogin} className="font-semibold text-accent transition hover:text-accent-soft">Log in</button>
            </p>
        </section>
    );
}
