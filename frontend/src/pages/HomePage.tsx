import {useEffect, useLayoutEffect, useState} from "react"
import type { CollectionCard } from "../types/card";
import { motion } from "motion/react"
import type { PackAvailability } from "@/types/pack";

import "../features/boosters/boosterStyle.css"


import BoosterOpening from "@/features/boosters/BoosterOpening";
import boosterImg from "../assets/Booster.svg"
import CardsResult from "@/features/boosters/CardsResult";
import type {User} from "@/types/auth.ts";
import {checkPackAvailability, openFreePack} from "@/services/packApi.ts";
import {mapPackCards} from "@/lib/mapPackCards.ts";



const alreadyOpened = "This booster has already been opened. Check your collection for the cards."

export type BoosterTiming = "idle" | "opening" | "revealed" | "resume"

const enabledButtonClass = "button-primary border-action border p-2 rounded cursor-pointer select-none font-bold w-48 transition-[color,background-color,transform] duration-200 ease-in-out active:scale-95"
const disabledButtonClass = "text-muted bg-accent-surface/40 border border-accent-surface p-2 rounded cursor-not-allowed select-none font-bold w-48 opacity-50"

const boosterAnimated = "booster-preview md:scale-120 md:m-5 booster-shake brightness-50"
const boosterWait = "booster-preview md:scale-120 md:m-5"

interface HomePageProps {
    currentUser : User | null
    isCheckingAuth: boolean
}

export default function HomePage({currentUser, isCheckingAuth}: HomePageProps) {

    const sessionMissing = Boolean(currentUser && !localStorage.getItem("access_token"))
    const [boosterState, setBoosterState] = useState<BoosterTiming>("idle")
    const [boosterCards, setBoosterCards] = useState<CollectionCard[]>([]);
    const [packAvailability, setPackAvailability] = useState<PackAvailability | null>(null);
    const [packTiming, setPackTiming] = useState<number | null>(null);
    const [packDeadline, setPackDeadline] = useState<number | null>(null);
    const [packOpeningError, setPackOpeningError] = useState("")
    const [errorPackAvailability, setErrorPackAvailability] = useState<boolean>(false)
    const [packRefreshCount, setPackRefreshCount] = useState<number>(0);
    const [isOpeningPack, setIsOpeningPack] = useState<boolean>(false);

    useLayoutEffect(() => {
        if (boosterState === "idle" && window.matchMedia("(max-width: 767px)").matches) {
            window.scrollTo({top: 0, behavior: "instant"});
        }
    }, [boosterState]);

    function applyPackAvailability(result: PackAvailability): void {
        if (result.get_free_pack === true) {
            setPackAvailability(result)
            setErrorPackAvailability(false)
            setPackTiming(0)
            setPackDeadline(null)
            return
        }

        const date = result.date_new_pack.match(/^(\d{2})\/(\d{2})\/(\d{4}), (\d{2}):(\d{2}):(\d{2})$/)
        if (!date || result.get_free_pack !== false)
            throw new Error("Invalid booster availability.")

        const [, day, month, year, hour, minute, second] = date
        const packStamp = Date.parse(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`)
        if (!Number.isFinite(packStamp))
            throw new Error("Invalid booster date.")

        setPackAvailability(result)
        setErrorPackAvailability(false)
        setPackDeadline(packStamp)
        const remainingSecond = Math.max(0, Math.ceil((packStamp - Date.now()) / 1000))
        setPackTiming(remainingSecond)
    }

    useEffect(() => {
        if (isCheckingAuth || !currentUser || boosterState !== "idle")
            return;

        const token = localStorage.getItem("access_token")
        if (!token)
            return

        let cancelled = false;

        async function checkPack(token: string) {
            try {
                const result = await checkPackAvailability(token)
                if (cancelled) return
                applyPackAvailability(result)
                if (result.get_free_pack)
                    setPackOpeningError(previous => previous === alreadyOpened ? "" : previous)

            } catch {
                if (cancelled) return
                setPackTiming(null)
                setPackAvailability(null)
                setErrorPackAvailability(true)
                setPackDeadline(null)
                return;
            }
        }

        function refreshPack() {
            if (document.visibilityState === "visible")
                setPackRefreshCount(previous => previous + 1)
        }

        void checkPack(token)
        window.addEventListener("online", refreshPack)
        window.addEventListener("focus", refreshPack)
        document.addEventListener("visibilitychange", refreshPack)

        return () => {
            cancelled = true;
            window.removeEventListener("online", refreshPack)
            window.removeEventListener("focus", refreshPack)
            document.removeEventListener("visibilitychange", refreshPack)
        };
    }, [currentUser, isCheckingAuth, packRefreshCount, boosterState])

    useEffect(() => {
        if (boosterState !== "idle" || packDeadline === null || isCheckingAuth || !currentUser || packAvailability?.get_free_pack !== false) {
            return;
        }

        // Avoid polling every second if the device clock is ahead of the server.
        const delay = packDeadline < Date.now() - 5000 ? 10000 : 1000
        const interval = setInterval(() => {
            const remainingSecond = Math.max(0, Math.ceil((packDeadline - Date.now()) / 1000))
            setPackTiming(remainingSecond)

            if (remainingSecond === 0) {
                clearInterval(interval)
                setPackOpeningError("")
                setPackRefreshCount(previous => previous + 1)
            }
        }, delay)

        return () => clearInterval(interval)
    }, [packDeadline, isCheckingAuth, currentUser, packAvailability, boosterState])


    function showNewPack() {
        setBoosterState("idle")
    }

    function showResume() {
        setBoosterState("resume")
    }

    function boosterClass() {

        if (boosterState === "idle")
            return boosterWait
        else if (boosterState === "opening")
            return boosterAnimated
    }



    function timeToText(): string {
        const currentTiming = packTiming;
        if (currentTiming === null)
            return ""
        if (currentTiming > 59) {
            const m = Math.floor(currentTiming / 60)
            const s = currentTiming % 60
            return `${m}:${String(s).padStart(2, "0")}`
        } else {
            return `${currentTiming}`
        }
    }

    function buttonTextInformation() : string {

        if (isCheckingAuth) {
            return "Connexion ..."
        }
        if (!currentUser || sessionMissing) {
            return "Please log in!"
        }
        if (errorPackAvailability) {
            return "Retry availability"
        }
        if (boosterState === "resume") {
            return "Back to booster"
        }
        if (boosterState === "opening") {
            return "Opening…"
        }
        if (packAvailability === null || (!packAvailability.get_free_pack && !packTiming))
            return "Checking pack…"
        if (!packAvailability.get_free_pack) {
            return timeToText()
        }

        return "Open Booster"
    }
    // RENDU DE LA PAGE

    function renderHomePage() {

        if (boosterState === "revealed") {
            return (
                <div className="relative scale-70 md:scale-100">
                    <BoosterOpening cardsPack={boosterCards} resetFunction={showResume} key={0} />
                </div>
            )
        } else if (boosterState === "resume") {
            return (
                <div className="w-full flex justify-center ">
                    <CardsResult cards={boosterCards} resetFunction={showNewPack}/>
                </div>
            )
        } else {
            return (
                <motion.div 
                    initial={{opacity: 0, y: 20}}
                    animate={{opacity: 1, y: 0}}
                    transition={{ease: "easeOut", duration: 0.5}}
                >
                    <img src={boosterImg} className={boosterClass()} />
                </motion.div>
            )
        }
    }

    async function handleOpenFreePack() {
        if (isButtonDisabled || !currentUser || isCheckingAuth)
            return;
        const token = localStorage.getItem("access_token")
        if (!token) {
            setPackOpeningError("Please sign in again to open your booster.")
            return
        }
        setPackOpeningError("")
        setIsOpeningPack(true);
        try {
            setBoosterState("opening")
            const result = await openFreePack(token)
            applyPackAvailability(result.get)
            if (result.pack === null) {
                setBoosterState("idle")
                setPackOpeningError(alreadyOpened)
                return
            }
            const cardTab: CollectionCard[]  = result.pack.map((card) => mapPackCards(card));
            setTimeout(() => {
                setBoosterState("revealed")
                setBoosterCards(cardTab)
            }, 1000)

        } catch {
            setPackAvailability(null)
            setBoosterState("idle")
            setPackOpeningError("We couldn't confirm the opening. Check your collection before trying again.")
        } finally {
            setIsOpeningPack(false);
        }
    }

    function handlePackButton() {
        if (boosterState === "resume") {
            showNewPack()
            return
        }
        if (errorPackAvailability) {
            setErrorPackAvailability(false)
            setPackRefreshCount(previous => previous + 1)
            return
        }
        void handleOpenFreePack()
    }

    const isButtonDisabled = sessionMissing || isOpeningPack || isCheckingAuth || !currentUser ||
        boosterState === "opening" || boosterState === "revealed" ||
        (boosterState === "idle" && !errorPackAvailability && !packAvailability?.get_free_pack)

    return (
        <div className={`home-page relative flex min-h-dvh flex-col items-center gap-6 overflow-visible px-4 pt-[calc(env(safe-area-inset-top)+2rem)] pb-[calc(env(safe-area-inset-bottom)+5.5rem)] md:p-8 ${boosterState === "resume" ? "home-results justify-center" : "justify-center overscroll-none"}`}>

            <div className={`booster-stage @container relative z-10 flex w-full items-center justify-center ${boosterState === "idle" || boosterState === "opening" ? "booster-preview-stage" : ""}`}>
                {renderHomePage()}
            </div>

            <div className="relative z-10 flex flex-col items-center gap-3 text-center">

                <button disabled={isButtonDisabled} onClick={handlePackButton}
                        className={isButtonDisabled ? disabledButtonClass : enabledButtonClass}>
                    {buttonTextInformation()}
                </button>
                {currentUser && (errorPackAvailability || packOpeningError) && (
                    <p role="alert" className="max-w-sm rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
                        {errorPackAvailability
                            ? "Unable to check booster availability. Try again."
                            : packOpeningError}
                    </p>
                )}
            </div>
        </div>
    )
}
