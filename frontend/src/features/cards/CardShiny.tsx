import { GiBouncingSword, GiPolarStar } from "react-icons/gi";
import { FaShieldAlt } from "react-icons/fa";
import { SiBoosty } from "react-icons/si";
import type { GameCardProps } from "@/types/card";
import { cardThemes } from "./cardThemes";
import "./CardEffects.css";

export default function CardShiny({ name, image, rarity, isGame, atk, def_ }: GameCardProps) {
    const theme = cardThemes[rarity];
    const isDlc = isGame === 1;

    return (
        <div className="@container w-full">
            {/* A rotated shiny is 1.48 times wider than a portrait card. */}
            <div className="rounded-[calc(5.333cqw/1.48)] bg-[linear-gradient(125deg,#92faff,#a18bff,#ffbddd,#ffe795,#72f4d0,#91bfff)] p-[calc(2cqw/1.48)]">
                <div className="relative isolate flex aspect-3/2 items-center overflow-hidden rounded-[calc(3.333cqw/1.48)] bg-background text-white">
                    <img
                        src={image}
                        alt=""
                        draggable={false}
                        className="absolute inset-0 h-full w-full scale-125 object-cover blur-[4cqw] saturate-150"
                    />
                    <div className="absolute inset-0 bg-linear-to-r from-transparent via-black/55 to-black/75" />
                    <img
                        src={image}
                        alt={name}
                        draggable={false}
                        className="absolute inset-y-0 left-0 h-full w-[55%] object-cover object-center mask-r-from-70% mask-r-to-100%"
                    />
                    <div className="shiny-sweep" aria-hidden="true" />

                    <div className="relative z-10 ml-auto flex h-full w-[51%] flex-col justify-center gap-[2cqw] pr-[3.5cqw]">
                        <div className="flex items-center gap-[1cqw] text-[2.8cqw] font-bold">
                            <span className={`rounded-[1.4cqw] border bg-background/80 px-[1.5cqw] py-[0.4cqw] ${theme.badge}`}>
                                {theme.rarityName}
                            </span>
                            <GiPolarStar aria-hidden="true" className="text-cyan-100 drop-shadow-[0_0_4px_#67e8f9]" />
                            Alternative
                        </div>
                        <div>
                            <h2 className="line-clamp-3 bg-linear-to-br from-white via-cyan-100 to-fuchsia-200 bg-clip-text text-[5.8cqw] leading-[1.06] font-extrabold tracking-tight text-balance wrap-anywhere text-transparent">{name}</h2>
                            <p className="mt-[1cqw] text-[2.5cqw] font-medium tracking-widest text-white/75 uppercase">{isDlc ? "DLC" : "Game"}</p>
                        </div>
                        {/*{resume && <p className="line-clamp-3 text-[2.8cqw] leading-snug italic">{resume}</p>}*/}
                        <div className="flex gap-[3cqw] border-t border-white/25 pt-[2cqw] text-[3.6cqw] font-bold tabular-nums">
                            <span className="flex items-center gap-[1cqw]">
                                {isDlc ? <SiBoosty className="text-accent" /> : <GiBouncingSword className="text-accent" />}
                                {atk}
                            </span>
                            {!isDlc && (
                                <span className="flex items-center gap-[1cqw]">
                                    <FaShieldAlt className="text-accent" />
                                    {def_}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
