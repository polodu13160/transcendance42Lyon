import { useState, useRef, useEffect } from "react";
import type { SubmitEvent } from "react";
import { resend2FA, verify2FA } from "@/services/authApi";

interface TwoFactorFormProps {
    token: string
    onVerified: () => void
}

export default function TwoFactorForm({ token, onVerified }: TwoFactorFormProps) {

    const [code, setCode] = useState("")
    const [errorMsg, setErrorMsg] = useState("")
    const [message, setMessage] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isResending, setIsResending] = useState(false)

    const closed = useRef(false)

    useEffect(() => {
        closed.current = false
        return () => { closed.current = true }
    }, [])

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()
        if (isSubmitting || isResending || code.length !== 6)
            return

        setErrorMsg("")
        setMessage("")
        setIsSubmitting(true)

        try {
            await verify2FA(token, Number(code))
            if (!closed.current)
                onVerified()
        } catch (error) {
            setErrorMsg(error instanceof Error ? error.message : "Unable to verify your code.")
        } finally {
            setIsSubmitting(false)
        }
    }

    async function handleResend() {
        setErrorMsg("")
        setMessage("")
        setIsResending(true)

        try {
            await resend2FA(token)
            setCode("")
            setMessage("A new code has been sent. Use the latest email.")
        } catch (error) {
            setErrorMsg(error instanceof Error ? error.message : "Unable to resend the code.")
        } finally {
            setIsResending(false)
        }
    }

    return (
        <section className="mx-auto w-full max-w-md px-1 py-2 sm:px-3" aria-labelledby="two-factor-title">
            <header className="mb-7 text-center">
                <h1 id="two-factor-title" className="text-3xl font-bold tracking-tight text-foreground">Check your email</h1>
                <p className="mt-2 text-sm text-muted">Enter the 6-digit code we sent you. It expires in 5 minutes.</p>
            </header>

            <form onSubmit={handleSubmit} className="space-y-4">
                <label htmlFor="verification-code" className="block space-y-1.5 text-sm font-medium text-foreground">
                    Verification code
                    <input
                        id="verification-code" type="text" inputMode="numeric" autoComplete="one-time-code"
                        value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="000000" required autoFocus disabled={isSubmitting || isResending}
                        className="w-full rounded-xl border border-input-border bg-background/70 px-4 py-3 text-center text-2xl font-bold tracking-[0.3em] text-foreground placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                </label>

                {errorMsg && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">{errorMsg}</p>}
                {message && <p role="status" className="text-center text-sm text-accent">{message}</p>}

                <button type="submit" disabled={isSubmitting || isResending || code.length !== 6} className="button-primary w-full rounded-xl px-4 py-3 font-bold transition disabled:cursor-not-allowed disabled:opacity-70">
                    {isSubmitting ? "Verifying…" : "Verify code"}
                </button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
                Didn't receive an email?{" "}
                <button type="button" disabled={isSubmitting || isResending} onClick={handleResend} className="font-semibold text-accent transition hover:text-accent-soft disabled:opacity-70">
                    {isResending ? "Sending…" : "Resend code"}
                </button>
            </p>
        </section>
    )
}
