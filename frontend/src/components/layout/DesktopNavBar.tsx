import NavButton from "../ui/NavButton";
import NavSeparator from "../ui/NavSeparator";

// Images
import logo_dark from "../../assets/logo/logo_dark.svg";
import packImg from "../../assets/icons/pack_dark.svg";
import collectionImg from "../../assets/icons/collection_night.svg";
import storeImg from "../../assets/icons/store.svg";
import profilImg from "../../assets/icons/user-round.svg";
import arrowImg from "../../assets/icons/arrow-left-right.svg";
import settingsImg from "../../assets/icons/settings.svg"
import trophyImg from "../../assets/icons/trophy.svg"
import globeImg from "../../assets/icons/globe.svg"
import walletImg from "../../assets/icons/wallet.svg"

interface DesktopNavBarProps {
    onOpenLogin: () => void;
    onOpenSignup: () => void;
    isAuth: boolean;
    onLogout: () => void;
    isLoggingOut: boolean;
    walletBalance: string | null;
    userName: string | undefined;
}

export default function DesktopNavBar(props: DesktopNavBarProps) {

    return (
        <div className="flex flex-col items-center p-4 sticky top-0 w-60 h-dvh bg-surface shrink-0 z-9">
            <NavSeparator />

            <img
                src={logo_dark}
                className="w-full h-auto pb-10 pt-5 scale-90"
                alt="GatchaGames"
            />

            <nav className="flex flex-col w-full gap-2 p-2">

                <NavButton disabled={!props.isAuth} linkTo="/" imgSrc={packImg} pageName="Open Pack" />
                <NavButton disabled={!props.isAuth} linkTo="/collection" imgSrc={collectionImg} pageName="Collection" />
                <NavButton disabled={!props.isAuth} linkTo="/browse-all" imgSrc={globeImg} pageName="Browse All" />
                <NavButton disabled={!props.isAuth} linkTo="/market" imgSrc={storeImg} pageName="Market" />
                <NavButton disabled={!props.isAuth} linkTo="/trade" imgSrc={arrowImg} pageName="Trade" />
                <NavButton disabled={!props.isAuth} linkTo="/leaderboard" imgSrc={trophyImg} pageName="Leader Board" />

                <hr className="border-t border-accent-soft my-2 scale-90" />

                <NavButton disabled={!props.isAuth} linkTo="/profil" imgSrc={profilImg} pageName="My Profil" />
                <NavButton disabled={!props.isAuth} linkTo="/settings" imgSrc={settingsImg} pageName="Settings" />
            </nav>

            {
                !props.isAuth ?
                <div className="flex flex-col w-full gap-4 mt-auto">

                    <button
                        type="button"
                        onClick={props.onOpenLogin}
                        className="flex w-full items-center justify-center rounded-xl button-primary p-3 text-sm font-medium transition-colors"
                    >
                        Login
                    </button>

                    <button
                        type="button"
                        onClick={props.onOpenSignup}
                        className="flex w-full items-center justify-center rounded-xl border border-border p-3 text-sm text-muted transition-colors hover:border-accent hover:text-accent"
                    >
                        Sign-Up
                    </button>

                </div>
                    :
                    <div className="flex flex-col w-full gap-4 mt-auto">
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-panel p-3">
                            <div className="min-w-0">
                                <p className="truncate text-sm text-muted">{props.userName ? props.userName + "'s" : "Your"} Wallet</p>
                                <p className="break-all font-bold tabular-nums text-foreground">
                                    {props.walletBalance === null ? "—" : `${props.walletBalance} GC`}
                                </p>
                            </div>
                            <img src={walletImg} alt="" className="size-6 shrink-0" />
                        </div>
                        <button
                            type="button"
                            onClick={props.onLogout}
                            disabled={props.isLoggingOut}
                            className="flex w-full items-center justify-center rounded-xl p-3 text-sm button-primary transition-colors disabled:opacity-50"
                        >
                            {props.isLoggingOut ? "Logging out…" : "Log-out"}
                        </button>
                    </div>
            }
        </div>
    );
}
