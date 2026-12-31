import {useState} from "react"
import {sellOnMarketApi} from "@/services/MarketApi.ts";

const classButtons = "cursor-pointer rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white shadow-[0_4px_0_#7f1d1d] enabled:hover:bg-red-600 enabled:hover:shadow-[0_3px_0_#7f1d1d,0_0_18px_#ef444420] enabled:active:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50"


interface MarketSellButtonProps {

    id_getexchange: string,
    token: string,
    onListed: () => void,
}

export default function MarketSellButton({id_getexchange, token, onListed}: MarketSellButtonProps) {

    const [isEdit, setIsEdit] = useState(false);
    const [price, setPrice] = useState<string>("")

    const [error, setError] = useState("")
    const [isSelling, setIsSelling] = useState(false)

    async function handleSellOnMarket() {
        if (isSelling)
            return

        const priceToNb = Number(price)
        if (!Number.isInteger(priceToNb) || priceToNb < 1 || priceToNb > 1000000) {
            setError("Enter a whole price between 1 and 1,000,000 GC.")
            return
        }

        setError("")
        setIsSelling(true)
        try {
            await sellOnMarketApi(token, id_getexchange, price)
            onListed()
        } catch {
            setError("Unable to confirm the listing. Check the market before trying again.")
        } finally {
            setIsSelling(false)
        }
    }

    if (!isEdit) {

        return (
            <div>
                <button onClick={() => setIsEdit(!isEdit)} className={classButtons}>Sell On Market</button>
            </div>
        )
    } else {
        return (
            <div className="min-w-0">
                <div className="flex items-center gap-2">
                    <input
                        type="number"
                        aria-label="Price"
                        placeholder="Price"
                        autoFocus
                        value={price}
                        disabled={isSelling}
                        onChange={(event) => {
                            setPrice(event.target.value)
                            setError("")
                        }}
                        className="w-24 rounded-lg border border-slate-400 bg-slate-900 px-3 py-2 text-sm text-white focus:outline-none! focus:ring-0 focus:border-slate-300"
                    />
                    <button onClick={handleSellOnMarket} disabled={isSelling} type="button" className={classButtons}>
                        {isSelling ? "Listing…" : "Sell"}
                    </button>
                </div>
                {error && <p role="alert" className="mt-2 max-w-56 text-sm text-red-200">{error}</p>}
            </div>
        )
    }
}