import { useState } from "react";
import type { SubmitEvent } from "react";

interface RegisterFormProps {
    onOpenLogin?: () => void;
}

const inputClass = "w-full rounded-xl border border-input-border bg-background/70 px-4 py-3 text-foreground placeholder:text-muted/70 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export default function RegisterForm({ onOpenLogin }: RegisterFormProps) {
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [errorMsg, setErrorMsg] = useState("");

    function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        // Front only for now: the register API will be connected separately.
        event.preventDefault();
        setErrorMsg(password === confirmPassword ? "" : "Les deux mots de passe ne correspondent pas.");
    }

    return (
        <section className="mx-auto w-full max-w-md px-1 py-2 sm:px-3" aria-labelledby="register-title">
            <header className="mb-6 text-center">
                <h1 id="register-title" className="text-3xl font-bold tracking-tight text-foreground">Créer un compte</h1>
                <p className="mt-2 text-sm text-muted">Quelques infos et ta collection t’attend.</p>
            </header>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="register-first-name">
                        Prénom
                        <input id="register-first-name" name="first_name" className={inputClass} type="text" autoComplete="given-name" placeholder="Ton prénom" required />
                    </label>
                    <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="register-last-name">
                        Nom
                        <input id="register-last-name" name="last_name" className={inputClass} type="text" autoComplete="family-name" placeholder="Ton nom" required />
                    </label>
                </div>

                <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="register-nickname">
                    Pseudo
                    <input id="register-nickname" name="nick_name" className={inputClass} type="text" autoComplete="nickname" placeholder="Comment on t’appelle dans le jeu ?" required />
                </label>

                <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="register-email">
                    Adresse e-mail
                    <input id="register-email" name="user_email" className={inputClass} type="email" autoComplete="email" placeholder="toi@mail.com" required />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="register-password">
                        Mot de passe
                        <input id="register-password" name="password" className={inputClass} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Choisis un mot de passe" required />
                    </label>
                    <label className="block space-y-1.5 text-sm font-medium text-foreground" htmlFor="register-confirm-password">
                        Confirmation
                        <input id="register-confirm-password" className={inputClass} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Répète-le" required />
                    </label>
                </div>

                {errorMsg && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">{errorMsg}</p>}

                <p className="text-xs leading-relaxed text-muted">Ton mot de passe ne sera jamais affiché. Tu pourras compléter ton profil plus tard.</p>
                <button type="submit" className="button-primary w-full rounded-xl px-4 py-3 font-bold transition">Créer mon compte</button>
            </form>

            <p className="mt-5 text-center text-sm text-muted">
                Tu as déjà un compte ?{" "}
                <button type="button" onClick={onOpenLogin} className="font-semibold text-accent transition hover:text-accent-soft">Se connecter</button>
            </p>
        </section>
    );
}
