import MarketSummary from "./MarketPageComponents/MarketSummary"
import MarketFilters from "./MarketPageComponents/MarketFilters"
import MarketGrid from "./MarketPageComponents/MarketGrid"
import AuctionTimer from "./MarketPageComponents/AuctionTimer"
import Pagination from "@/components/ui/Pagination"
import MarketBidButton from "@/components/ui/MarketBidButton.tsx"
import CardModal from "@/features/cards/CardModal.tsx"
import {mapPackCards} from "@/lib/mapPackCards.ts"
import {connectMarket} from "@/services/MarketApi.ts"
import type {CollectionFiltersParams} from "@/types/collection.ts"
import type {PackCards} from "@/types/pack.ts"
import {useEffect, useState} from "react"
import {getCurrentWalletApi} from "@/services/blockchainApi.ts";

interface MarketResult {
    filters: CollectionFiltersParams;
    cards: PackCards[];
    error?: string;
}

export default function MarketPage() {
    const token = localStorage.getItem("access_token");
    const [marketFilters, setMarketFilters] = useState<CollectionFiltersParams>({
        colors: undefined,
        franchise: undefined,
        genre: undefined,
        is_dlc: undefined,
        is_shiny: undefined,
        limit: 20,
        name: undefined,
        offset: 0,
        way: "desc",
    });
    const [marketResult, setMarketResult] = useState<MarketResult | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [now, setNow] = useState(() => Date.now());

    const walletAddress = localStorage.getItem("address_wallet");
    const [walletBalance, setWalletBalance] = useState<string | null>(null);

    const currentResult = marketResult?.filters === marketFilters ? marketResult : null;
    const cardPage = currentResult?.cards ?? [];
    const selectedEntry = selectedId === null
        ? undefined
        : cardPage.find((entry) => entry.card_user.id_getexchanges === selectedId);
    const selectedDeadline = Date.parse(selectedEntry?.card_user.time_limit_auction ?? "");

    useEffect(() => {
        if (!walletAddress)
            return;

        let ignore = false;

        async function loadWalletBalance(address: string) {
            try {
                const {balance} = await getCurrentWalletApi(address);
                if (!ignore)
                    setWalletBalance(balance);
            } catch (error) {
                if (!ignore)
                    console.error("probleme wallet", error);
            }
        }

        void loadWalletBalance(walletAddress);
        return () => { ignore = true; };
    }, [walletAddress]);

    useEffect(() => {
        const interval = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(interval);
    }, []);

    useEffect(() => {
        if (!token) return;

        const socket = connectMarket(token, marketFilters);

        socket.onmessage = (event: MessageEvent<string>) => {
            try {
                const cards: PackCards[] = JSON.parse(event.data);
                if (!Array.isArray(cards))
                    throw new Error("Invalid market response");
                setMarketResult({filters: marketFilters, cards});
            } catch {
                setMarketResult({filters: marketFilters, cards: [], error: "Unable to read the market list."});
            }
        };

        socket.onclose = (event) => {
            if (event.code === 4000) {
                setMarketResult({filters: marketFilters, cards: []});
                return;
            }

            setMarketResult((current) => ({
                filters: marketFilters,
                cards: current?.filters === marketFilters ? current.cards : [],
                error: "Disconnected from the market. Refresh to reconnect.",
            }));
        };

        return () => {
            socket.onmessage = null;
            socket.onclose = null;
            socket.close();
        };
    }, [token, marketFilters]);

    function handleFiltersChange(filters: CollectionFiltersParams) {
        setSelectedId(null);
        setMarketFilters(filters);
    }

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-8">
            <MarketSummary walletBalance={walletBalance}/>
            <MarketFilters filters={marketFilters} onFiltersChange={handleFiltersChange} />
            {!token && <p className="text-muted">Sign in to view the market.</p>}
            {token && !currentResult && <p role="status" className="text-muted">Loading the market…</p>}
            {currentResult?.error && <p role="alert" className="text-muted">{currentResult.error}</p>}
            {currentResult && !currentResult.error && cardPage.length === 0 && (
                <p className="text-muted">No auctions found.</p>
            )}
            <MarketGrid cardPage={cardPage} now={now} onSelect={setSelectedId} />
            {selectedEntry && (
                <CardModal
                    card={mapPackCards(selectedEntry)}
                    variant="market"
                    onClose={() => setSelectedId(null)}
                    detail={{
                        genres: selectedEntry.card.genre ?? [],
                        franchise: selectedEntry.card.name_franchise,
                        companies: selectedEntry.card.company_game ?? [],
                    }}
                    actions={selectedEntry.card_user.auction_bet !== null && selectedId !== null && token && (
                        <div className="flex w-full flex-wrap items-start justify-between gap-3">
                            <p className="py-2 font-bold text-foreground">
                                Current price · {selectedEntry.card_user.auction_bet} GC
                            </p>
                            <div className="flex flex-wrap items-baseline gap-3">
                                <AuctionTimer deadline={selectedDeadline} now={now} />
                                <MarketBidButton
                                    key={selectedId}
                                    id_getexchange={selectedId}
                                    currentPrice={selectedEntry.card_user.auction_bet}
                                    deadline={selectedDeadline}
                                    isExpired={now >= selectedDeadline}
                                    token={token}
                                />
                            </div>
                        </div>
                    )}
                />
            )}
            <Pagination
                actualPage={marketFilters.offset + 1}
                hasNextPage={cardPage.length === marketFilters.limit}
                onPageChange={(page) => handleFiltersChange({...marketFilters, offset: page - 1})}
            />
        </main>
    )
}
