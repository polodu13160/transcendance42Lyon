
import React from "react"
import { motion, useReducedMotion } from "motion/react"
import { cardThemes } from "./cardThemes"
import type { CardRarity } from "@/types/card"

interface RevealProps {
    front: React.ReactNode;
    back: React.ReactNode;
    rarity: CardRarity;
    isActive: boolean;
    isShiny: boolean
    swapFunction?: () => void;
}



export default function RevealCard({
    front,
    back,
    rarity,
    isActive,
    swapFunction,
    isShiny,
}: RevealProps) {

    const [flip, setFlip] = React.useState(false)

    const themeShadow = cardThemes[rarity].shadow
    const reduceMotion = useReducedMotion()
    const landscape = flip && isShiny
    const flipDuration = cardThemes[rarity].flipDuration + (isShiny ? 0.2 : 0)

    function flipCard() {
        if (isActive && !flip) {
            setFlip(true)
            swapFunction?.()
        }
    }

    return (
        <div
            className="relative w-75 h-111 perspective-[1200px]"
            onClick={flipCard}
        >
            {isActive && !(flip && isShiny) && (
                <div
                    aria-hidden="true"
                    className={`
                        absolute inset-0 rounded-2xl pointer-events-none
                        halo-pulse
                        ${themeShadow}
                    `}
                    style={{
                        opacity: flip ? 0.4 : 1,
                        transition: `opacity 500ms ease-out`
                    }}
                />
            )}

            {isActive && isShiny && !flip && (
                <div
                    aria-hidden="true"
                    className="shiny-halo"
                />
            )}

            <motion.div
                className="relative transform-3d w-75 h-111"
                animate={{ rotate: landscape ? -90 : 0, rotateY: flip ? 180 : 0 }}
                transition={{ type: "tween", duration: reduceMotion ? 0 : flipDuration }}
            >
                <div className="absolute inset-0 flex items-center justify-center backface-hidden rotate-y-180">
                    {isShiny ? (
                        // Counter the quarter turn and compensate for the mobile stage's 70% scale.
                        <motion.div
                            className="relative w-[min(28rem,130cqw)] shrink-0 rotate-90 md:w-[min(37.5rem,100cqw)]"
                            initial={false}
                            animate={{ scale: flip ? 1 : 0.74 }}
                            transition={{ duration: reduceMotion ? 0 : flipDuration, ease: "easeInOut" }}
                        >
                            {isActive && flip && <div aria-hidden="true" className="shiny-halo shiny-halo-hidden" />}
                            {front}
                        </motion.div>
                    ) : front}
                </div>

                <div className="absolute backface-hidden transform-[rotateY(0deg)]">
                    {back}
                </div>
            </motion.div>
        </div>
    )
}
