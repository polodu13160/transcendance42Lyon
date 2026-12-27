import { GiPolarStar } from "react-icons/gi";
import type { GameCardProps } from "@/types/card";
import GameCard from "./GameCard";

export default function PortraitCard({ card }: { card: GameCardProps }) {
    if (!card.isShiny)
        return <GameCard {...card} className="w-full" responsive />;

    return (
        <div className="relative aspect-[300/444] overflow-hidden rounded-[5.333%/3.604%] shadow-[0_0_14px_#62dbf549,0_0_22px_#c084fc33]">
            <div className="absolute top-1/2 left-1/2 w-[148%] -translate-x-1/2 -translate-y-1/2 rotate-90">
                <GameCard {...card} className="w-full" responsive />
            </div>
            <span
                aria-hidden="true"
                className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-linear-to-r from-accent via-violet-200 to-pink-200 px-2 py-1 text-[10px] font-bold tracking-widest text-background uppercase shadow-md sm:text-xs"
            >
                <GiPolarStar className="text-sm motion-safe:transition-transform motion-safe:duration-500 group-hover:rotate-90" />
                Alternative
            </span>
        </div>
    );
}
