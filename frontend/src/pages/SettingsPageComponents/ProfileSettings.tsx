import type {SettingsProfile} from "@/services/settings.api";
import {FiCamera, FiUser} from "react-icons/fi";

export default function ProfileSettings({user}: {user?: SettingsProfile["user"]}) {

    return (
        <section className="min-w-0 rounded-2xl border border-border bg-panel p-4 md:p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
                <FiUser className="text-accent" /> Profile
            </h2>

            <div className="my-6 flex items-center gap-4">
                <img src={user?.image_profile_url || "/avatar-default.png"} alt="Profile picture"
                     className="size-20 shrink-0 rounded-full border-2 border-accent object-cover md:size-24" />
                <div>
                    <p className="mb-2 font-semibold text-foreground">Profile picture</p>
                    <button type="button" disabled className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-bold text-accent disabled:cursor-not-allowed">
                        <FiCamera /> Change photo
                    </button>
                </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-border pt-4">
                <label htmlFor="nickname" className="text-sm font-bold text-muted">Nickname</label>
                <input id="nickname" name="new_nickname" type="text" autoComplete="nickname" disabled
                       value={user?.nick_name ?? ""} placeholder="New nickname" className="min-w-0 rounded-xl border border-input-border bg-surface px-3 py-2.5 text-foreground placeholder:text-muted" />
                <button type="button" disabled className="button-primary mt-2 rounded-xl px-4 py-2.5 font-bold disabled:cursor-not-allowed sm:self-start">
                    Save nickname
                </button>
            </div>
        </section>
    )
}
