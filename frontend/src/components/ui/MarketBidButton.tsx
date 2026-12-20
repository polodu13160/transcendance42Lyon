import {useState, type FormEvent} from "react";
import {placeBidApi} from "@/services/MarketApi.ts";

const classButtons = "button-primary cursor-pointer rounded-lg px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50";

interface MarketBidButtonProps {
    id_getexchange: number;
    currentPrice: number;
    deadline: number;
    isExpired: boolean;
    token: string;
}

export default function MarketBidButton({id_getexchange, currentPrice, deadline, isExpired, token}: MarketBidButtonProps) {
    const [isEdit, setIsEdit] = useState(false);
    const [price, setPrice] = useState("");
    const [isBidding, setIsBidding] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [bidPlaced, setBidPlaced] = useState(false);

    const bid = Number(price);
    const isValidBid = Number.isSafeInteger(bid) && bid > currentPrice;

    async function handleBid(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!isValidBid || isBidding || Date.now() >= deadline) return;

        setError(null);
        setIsBidding(true);
        try {
            await placeBidApi(token, id_getexchange, bid);
            setPrice("");
            setIsEdit(false);
            setBidPlaced(true);
        } catch (error) {
            setError(error instanceof Error ? error.message : "Unable to place your bid.");
        } finally {
            setIsBidding(false);
        }
    }

    if (!isEdit) {
        return (
            <div>
                <button type="button" className={classButtons} disabled={isExpired} onClick={() => {
                    setBidPlaced(false);
                    setIsEdit(true);
                }}>
                    Bet
                </button>
                {bidPlaced && <p role="status" className="mt-2 text-sm">Bid placed.</p>}
            </div>
        );
    }

    return (
        <form onSubmit={handleBid}>
            <div className="flex items-center gap-2">
                <input
                    type="number"
                    aria-label="Bid amount"
                    placeholder={String(currentPrice + 1)}
                    min={currentPrice + 1}
                    step={1}
                    required
                    autoFocus
                    value={price}
                    disabled={isBidding || isExpired}
                    onChange={(event) => {
                        setPrice(event.target.value);
                        setError(null);
                    }}
                    className="w-24 rounded-lg border border-slate-400 bg-slate-900 px-3 py-2 text-sm text-white focus:outline-none! focus:ring-0 focus:border-slate-300"
                />
                <button type="submit" className={classButtons} disabled={!isValidBid || isBidding || isExpired}>
                    {isBidding ? "Placing…" : "Bet"}
                </button>
            </div>
            {error && <p role="alert" className="mt-2 text-sm">{error}</p>}
        </form>
    );
}
