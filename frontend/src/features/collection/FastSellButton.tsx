import {fastSellApi} from "@/services/MarketApi.ts";
import {useState} from "react";

interface FastSellButtonProps {
    id_card: number,
    card_value: number,
    token: string,
    onSold: () => void,
}

export default function FastSellButton({id_card, card_value, token, onSold}: FastSellButtonProps) {

    const [error, setError] = useState<string | null>(null);
    const [isSelling, setIsSelling] = useState(false);

    async function handleFastSellClick() {
        setError(null);
        setIsSelling(true);
        try {
            await fastSellApi(token, id_card);
        } catch (error) {
            setError(error instanceof Error ? error.message : "Unable to sell this card.");
            return;
        } finally {
            setIsSelling(false);
        }
        onSold();
    }

    return (
        <div>
            <button
                onClick={handleFastSellClick}
                type="button"
                disabled={isSelling}
                className="button-primary cursor-pointer rounded-lg px-4 py-2 text-sm font-bold disabled:opacity-50"
            >
                {isSelling ? "Selling…" : `Fast Sell +${card_value}`}
            </button>
            {error && <p role="alert" className="mt-2 text-sm">{error}</p>}
        </div>
    );
}



