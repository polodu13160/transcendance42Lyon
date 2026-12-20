import MarketSummary from "./MarketPageComponents/MarketSummary"
import MarketFilters from "./MarketPageComponents/MarketFilters"
import MarketGrid from "./MarketPageComponents/MarketGrid"
import Pagination from "@/components/ui/Pagination"
import CardModal from "@/features/cards/CardModal.tsx"
import {mapPackCards} from "@/lib/mapPackCards.ts"
import {connectMarket} from "@/services/MarketApi.ts"
import type {CollectionFiltersParams} from "@/types/collection.ts"
import type {PackCards} from "@/types/pack.ts"
import {useEffect, useState} from "react"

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

    const currentResult = marketResult?.filters === marketFilters ? marketResult : null;
    const cardPage = currentResult?.cards ?? [];
    const selectedEntry = selectedId === null
        ? undefined
        : cardPage.find((entry) => entry.card_user.id_getexchanges === selectedId);

    useEffect(() => {
        if (!token) return;

        const socket = connectMarket(token, marketFilters);

        socket.onmessage = (event: MessageEvent<string>) => {
            try {
                const cards: PackCards[] = JSON.parse(event.data);
                if (!Array.isArray(cards)) throw new Error("Invalid market response");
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
            <MarketSummary />
            <MarketFilters filters={marketFilters} onFiltersChange={handleFiltersChange} />
            {!token && <p className="text-muted">Sign in to view the market.</p>}
            {token && !currentResult && <p role="status" className="text-muted">Loading the market…</p>}
            {currentResult?.error && <p role="alert" className="text-muted">{currentResult.error}</p>}
            {currentResult && !currentResult.error && cardPage.length === 0 && (
                <p className="text-muted">No auctions found.</p>
            )}
            <MarketGrid cardPage={cardPage} onSelect={setSelectedId} />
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
                    actions={selectedEntry.card_user.auction_bet !== null && (
                        <p className="font-bold text-foreground">
                            Current price · {selectedEntry.card_user.auction_bet} GC
                        </p>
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
