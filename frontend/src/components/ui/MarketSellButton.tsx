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

    async function handleSellOnMarket() {
        try {
            const priceToNb = Number(price)
            if (priceToNb < 1 || priceToNb > 1000000) {
                return;
            }
            const response = await sellOnMarketApi(token, id_getexchange, price);
            onListed()
        } catch {
            console.error()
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
            <div className="flex items-center gap-2">
                <input
                    type="number"
                    aria-label="Price"
                    placeholder="Price"
                    autoFocus
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    className="w-24 rounded-lg border border-slate-400 bg-slate-900 px-3 py-2 text-sm text-white focus:outline-none! focus:ring-0 focus:border-slate-300"
                />
                <button onClick={() => handleSellOnMarket()} type="button" className={classButtons}>Sell</button>
            </div>
        )
    }
}