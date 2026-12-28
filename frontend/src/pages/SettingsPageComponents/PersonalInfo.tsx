import type {SettingsProfile} from "@/services/settings.api";
import {FiLock} from "react-icons/fi";

export default function PersonalInfo({user}: {user?: SettingsProfile["user"]}) {

    return (
        <section className="min-w-0 rounded-2xl border border-border bg-panel p-4 md:p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
                <FiLock className="text-accent" /> Personal information
            </h2>
            <p className="mt-2 text-sm text-muted">Only you can see these details.</p>

            <dl className="mt-5 grid grid-cols-2 gap-4 text-foreground">
                <div>
                    <dt className="text-sm text-muted">First name</dt>
                    <dd className="mt-1 font-semibold">{user?.first_name || "—"}</dd>
                </div>
                <div>
                    <dt className="text-sm text-muted">Last name</dt>
                    <dd className="mt-1 font-semibold">{user?.last_name || "—"}</dd>
                </div>
                <div className="col-span-2 border-t border-border pt-3">
                    <dt className="text-sm text-muted">Email address</dt>
                    <dd className="mt-1 break-all font-semibold">{user?.user_email || "—"}</dd>
                </div>
                <div className="col-span-2">
                    <dt className="text-sm text-muted">Wallet address</dt>
                    <dd className="mt-1 break-all font-mono text-sm text-accent">{user?.address_wallet || "—"}</dd>
                </div>
                <div className="col-span-2">
                    <dt className="text-sm text-muted">Member since</dt>
                    <dd className="mt-1 font-semibold"> {user?.date_created ? new Date(user.date_created).toLocaleDateString("en-GB") : "—"}</dd>
                </div>
            </dl>
        </section>
    )
}
