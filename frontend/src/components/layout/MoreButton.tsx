import { NavLink } from "react-router";
import { useState } from "react";

import profilImg from "../../assets/icons/user-round.svg"

import trophyImg from "../../assets/icons/trophy.svg"
import settingsImg from "../../assets/icons/settings.svg"

const links = [
    {path: "/leaderboard", icon: trophyImg, name: "Leaderboard"},
    {path: "/profil", icon: profilImg, name: "Profil"},
    {path: "/settings", icon: settingsImg, name: "Settings"},
]

interface MoreButtonProps {

    imgSrc: string;
    pageName: string;
    onOpenLogin: () => void;
    onOpenSignup: () => void;
    isAuth: boolean;
    onLogout: () => void;
    isLoggingOut: boolean;
}

export default function MoreButton(props: MoreButtonProps) {
    const [dropDown, setDropDown] = useState(false);

    function getNavLinkClass({isActive}: {isActive : boolean}) {

        const basics = "flex flex-row justify-start items-center w-full h-10 min-w-0 gap-1 transition-colors duration-200 ease-in-out";

        return isActive
            ? basics + " text-action bg-accent-surface border-accent"
            : basics + " text-muted hover:text-accent hover:bg-accent-surface/50 border-transparent";
    }

    function getMoreClass(): string {

        const basics = "flex md:flex-row flex-col justify-center md:justify-start items-center text-center md:text-left w-full min-w-0 gap-1 md:gap-2 p-1 scale-90 md:scale-100 md:p-3 text-[12px] md:text-xl rounded-xl border transition-colors duration-200 ease-in-out";

        return dropDown
            ? basics + " text-action bg-accent-surface border-accent"
            : basics + " text-muted hover:text-accent hover:bg-accent-surface/50 border-transparent";
    }

    return (

        <div className="relative w-full">
            <button type="button" aria-expanded={dropDown} onClick={() => setDropDown((open) => !open)} className={getMoreClass()}>
                <img
                    className="w-6 h-6 shrink-0"
                    src={props.imgSrc}
                    alt=""
                />
                <span className="min-w-0 block md:hidden">{props.pageName}</span>
            </button>
            {
                    dropDown 
                    ?   <div className="items-start p-2 text-accent text-[14px] bg-surface-raised border-4 border-border gap-2 rounded-xl w-[min(72vw,18rem)] flex flex-col absolute bottom-full right-0 shadow-xl">
                            {props.isAuth && (
                                <>
                                    {links.map((link) => (
                                        <NavLink
                                            key={link.path}
                                            to={link.path}
                                            className={getNavLinkClass}
                                            onClick={() => setDropDown(false)}
                                        >
                                            <img className="size-6 shrink-0" src={link.icon} alt="" />
                                            <span>{link.name}</span>
                                        </NavLink>
                                    ))}
                                    <hr className="w-full border-border" />
                                </>
                            )}
                            {props.isAuth ? (
                                <button
                                    type="button"
                                    onClick={props.onLogout}
                                    disabled={props.isLoggingOut}
                                    className="button-primary w-full rounded-lg px-3 py-2 text-left font-semibold transition disabled:opacity-50"
                                >
                                    {props.isLoggingOut ? "Logging out…" : "Log-out"}
                                </button>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDropDown(false);
                                            props.onOpenLogin();
                                        }}
                                        className="w-full rounded-lg px-3 py-2 text-left font-medium text-foreground transition hover:bg-accent-surface"
                                    >
                                        Login
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDropDown(false);
                                            props.onOpenSignup();
                                        }}
                                        className="button-primary w-full rounded-lg px-3 py-2 text-left font-semibold transition"
                                    >
                                        Sign-Up
                                    </button>
                                </>
                            )}

                        </div> 
                    : null
            }
        </div>
    );
}
