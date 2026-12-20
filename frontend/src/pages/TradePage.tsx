import { useState } from "react";
import GameCard from "@/features/cards/GameCard";
import CardModal from "@/features/cards/CardModal";
import type { GameCardProps } from "@/types/card";
import sampleCards from "../../test_data/cardsData.json";
import CryptoChart from "@/components/ui/CryptoChart.tsx";

const sample = sampleCards[12];

const demoCard: GameCardProps = {
    name: sample.name,
    image: sample.image,
    resume: sample.resume,
    rarity: "legendary",
    isShiny: true,
    isGame: 0,
    atk: 8400,
    def_: 7600,
};

export default function TradePage() {
    const [variant, setVariant] = useState<"collection" | "market" | null>(null);

    return (
        <div className="flex flex-col items-center gap-6 p-4 sm:p-8">
            <div className="w-full max-w-[30rem]">
                <GameCard {...demoCard} className="w-full" responsive />
            </div>
            <div className="flex gap-4">
                <button onClick={() => setVariant("collection")}>Tester Collection</button>
                <button onClick={() => setVariant("market")}>Tester Market</button>

            </div>

            {variant && (
                <CardModal
                    card={demoCard}
                    variant={variant}
                    onClose={() => setVariant(null)}
                    detail={{

                        genres: ["Open World", "Build"],
                        franchise: "Steam",
                        companies: ["steam", "kepler",]
                    }}
                    actions={
                        <>
                            <button type="button" disabled className="button-primary rounded-lg px-4 py-2 text-sm font-bold">Fast Sell</button>
                            <button type="button" disabled className="button-primary rounded-lg px-4 py-2 text-sm font-bold">Sell on market</button>
                        </>
                    }
                />
            )}

            <CryptoChart />
        </div>
    );
}
