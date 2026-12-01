import { FaApple, FaGithub } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { useState } from "react";
import type { SubmitEvent } from "react";
import { login } from "@/services/authApi";

interface LoginFormProps {
    onOpenSignup?: () => void;
}

const inputClass = "w-full rounded-xl border border-input-border bg-background/70 px-4 py-3 text-foreground placeholder:text-muted/70 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";
const socialButtonClass = "flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-sm font-medium text-foreground transition hover:border-accent/70 hover:bg-accent/10 disabled:cursor-not-allowed disabled:opacity-60";

export default function LoginForm({ onOpenSignup }: LoginFormProps) {
    const [userId, setUserId] = useState("");
    const [userPass, setUserPass] = useState("");
    const [errorMsg, setErrorMsg] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        setErrorMsg("");
        setIsSubmitting(true);

        try {
            await login(userId, userPass);
        } catch {
            setErrorMsg("Incorrect username or password.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <section className="mx-auto w-full max-w-md px-1 py-2 sm:px-3" aria-labelledby="login-title">
            <header className="mb-7 text-center">
                <h1 id="login-title" className="text-3xl font-bold tracking-tight text-foreground">Welcome back</h1>
                <p className="mt-2 text-sm text-muted">Log in to pick up where you left off.</p>
            </header>

            {/* <div className="grid grid-cols-3 gap-2">
                <button type="button" className={socialButtonClass} disabled aria-label="Google sign-in coming soon"><FcGoogle size={18} /><span>Soon</span></button>
                <button type="button" className={socialButtonClass} disabled aria-label="Apple sign-in coming soon"><FaApple size={17} /><span>Soon</span></button>
                <button type="button" className={socialButtonClass} disabled aria-label="GitHub sign-in coming soon"><FaGithub size={17} /><span>Soon</span></button>
            </div> */}

            <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-widest text-muted/80">
                <hr className="flex-1 border-border" /><span>or use your account</span><hr className="flex-1 border-border" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="login-user">
                    Username or email address
                    <input id="login-user" className={inputClass} type="text" autoComplete="username" value={userId} onChange={(event) => setUserId(event.target.value)} placeholder="e.g. player or you@mail.com" required />
                </label>
                <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="login-password">
                    Password
                    <input id="login-password" className={inputClass} type="password" autoComplete="current-password" value={userPass} onChange={(event) => setUserPass(event.target.value)} placeholder="Your password" required />
                </label>

                <div className="flex justify-end">
                    <span className="text-xs text-muted">You can use your username or email.</span>
                </div>

                {errorMsg && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">{errorMsg}</p>}

                <button type="submit" disabled={isSubmitting} className="button-primary w-full rounded-xl px-4 py-3 font-bold transition disabled:cursor-wait disabled:opacity-70">
                    {isSubmitting ? "Logging in…" : "Log in"}
                </button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
                Don&apos;t have an account?{" "}
                <button type="button" onClick={onOpenSignup} className="font-semibold text-accent transition hover:text-accent-soft">Sign up</button>
            </p>
        </section>
    );
}
