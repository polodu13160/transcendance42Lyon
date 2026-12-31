import LoadError from "@/components/ui/LoadError"
import CollectionFilters from "./CollectionPageComponents/CollectionFilters"
import CollectionGrid from "./CollectionPageComponents/CollectionGrid"
import CollectionSummary from "./CollectionPageComponents/CollectionSummary"

import type { CollectionEntry } from "@/types/card";
import {useEffect, useState} from "react"
import Pagination from "@/components/ui/Pagination";
import {
    getCollection,
    toggleFavorite,
    getCollectionData,
    getCollectionFranchise,
    getCollectionGenre, getColorsCount, getDuplicateCount, getTotalData
} from "@/services/collectionApi.ts";
import {mapPackCards} from "@/lib/mapPackCards.ts";

import type {CollectionFiltersParams } from "@/types/collection.ts";
import CardModal from "@/features/cards/CardModal.tsx";
import FastSellButton from "@/components/ui/FastSellButton.tsx";
import MarketSellButton from "@/components/ui/MarketSellButton.tsx";

export default function CollectionPage() {


    const [cardsError, setCardsError] = useState(false)
    const [filtersError, setFiltersError] = useState(false)
    const [statsError, setStatsError] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [retry, setRetry] = useState(0)
    const token = localStorage.getItem("access_token")
    const [numberMeCards, setNumberMeCards] = useState<number>(0);
    const [numberTotalCards, setNumberTotalCards] = useState<number>(0);
    const [shinyCards, setShinyCards] = useState<number>(0);
    const [numberDuplicatesCards, setNumberDuplicatesCards] = useState<number>(0);
    const [collectionFranchise, setCollectionFranchise] = useState<string[]>([]);
    const [collectionGenres, setCollectionGenres] = useState<string[]>([]);
    const [collectionEntry, setCollectionEntry] = useState<CollectionEntry[]>([]);
    const [selectedEntry, setSelectedEntry] = useState<CollectionEntry | null>(null);
    const [collectionRevision, setCollectionRevision] = useState(0);
    const [collectionFilters, setCollectionFilters] = useState<CollectionFiltersParams>({
        colors: undefined,
        franchise: undefined,
        genre: undefined,
        is_dlc: undefined,
        is_shiny: undefined,
        limit: 20,
        name: undefined,
        offset: 0,
        way: "desc"
    });

    const isFiltered = Boolean(collectionFilters.name || collectionFilters.genre || collectionFilters.franchise
        || collectionFilters.colors !== undefined || collectionFilters.is_dlc !== undefined || collectionFilters.is_shiny);

    function changeFilters(filters: CollectionFiltersParams) {
        setIsLoading(true)
        setCardsError(false)
        setCollectionFilters(filters)
    }

    function setPagination(index: number) {
        changeFilters({...collectionFilters, offset: index - 1})
    }

    function retryLoading() {
        setIsLoading(true)
        setCardsError(false)
        setRetry(previous => previous + 1)
    }

    useEffect(() => {
        if (!token)
            return

        let ignore = false

        async function loadFilters(token: string) {
            const [franchise, genres] = await Promise.allSettled([
                getCollectionFranchise(token),
                getCollectionGenre(token)
            ])
            if (ignore)
                return

            if (franchise.status === "fulfilled")
                setCollectionFranchise(franchise.value)
            if (genres.status === "fulfilled")
                setCollectionGenres(genres.value)
            setFiltersError(franchise.status === "rejected" || genres.status === "rejected")
        }

        void loadFilters(token)
        return () => { ignore = true }
    }, [token, retry])

    useEffect(() => {
        let ignore = false;

        async function loadCardCounts() {
            if (!token)
                return
            try {
                const [nbCards, nbTotalCards, nbDuplicates, nbShiny] = await Promise.all([
                    getCollectionData(token),
                    getTotalData(token),
                    getDuplicateCount(token),
                    getColorsCount(token),
                ])

                if (ignore)
                    return;
                setStatsError(false)
                setNumberTotalCards(nbTotalCards)
                setNumberMeCards(nbCards)
                setNumberDuplicatesCards(nbDuplicates)
                setShinyCards(nbShiny)
            } catch {
                if (!ignore)
                    setStatsError(true)
            }
        }
        void loadCardCounts();
        return () => { ignore = true; };
    }, [token, collectionRevision, retry]);

    useEffect(() => {
        let ignore = false;
        async function loadCollection() {
            if (!token)
                return

            try {
                const cards = await getCollection(token, collectionFilters);
                if (ignore) return;
                if (collectionFilters.offset > 0 && cards.length === 0) {
                    setCollectionFilters({...collectionFilters, offset: collectionFilters.offset - 1});
                    return;
                }
                const entries: CollectionEntry[] = cards.map((entry) => {
                    const id = entry.card_user.id_getexchanges;

                    if (id === null) {
                        throw new Error("NO ID getexchanges found");
                    }
                    return {
                        card: mapPackCards(entry),
                        id,
                        valueExchange: entry.card.value_exchange,
                        detail: {
                            genres: entry.card.genre ?? [],
                            franchise: entry.card.name_franchise,
                            companies: entry.card.company_game ?? [],
                        },
                        quantity: 1,
                        isFavorite: entry.card_user.is_favorite ?? false,
                    };
                });
                setCollectionEntry(entries);
                setCardsError(false)
            } catch {
                if (!ignore)
                    setCardsError(true)
            } finally {
                if (!ignore)
                    setIsLoading(false)
            }

        }
        void loadCollection();
        return () => { ignore = true; };
    }, [token, collectionFilters, collectionRevision, retry]);

    async function handleFavorite(id: number) {
        if (!token)
            throw new Error("Sign in to manage your favorites.");

        await toggleFavorite(token, id);
        setCollectionEntry((entries) => entries.map((entry) => {
            if (entry.id === id)
                return {...entry, isFavorite: !entry.isFavorite};
            return entry;
        }));
    }

    function handleCardSold(id: number) {
        setSelectedEntry((current) => current?.id === id ? null : current);
        setCollectionEntry((entries) => entries.filter((entry) => entry.id !== id));
        if (collectionEntry.length === 1 && collectionEntry[0]?.id === id && collectionFilters.offset > 0) {
            setCollectionFilters((filters) => ({...filters, offset: filters.offset - 1}));
        }
        setCollectionRevision((revision) => revision + 1);
    }

    if (!token)
        return <p role="alert" className="p-6 text-center text-foreground">Please sign in again to view cards.</p>

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-8">
            <CollectionSummary numberMeCards={numberMeCards} numberTotalCard={numberTotalCards} numberDuplicatesCard={numberDuplicatesCards} numberShinyCard={shinyCards} unavailable={statsError} />
            {statsError && <LoadError message="Unable to load statistics." onRetry={retryLoading} />}
            {filtersError && <LoadError message="Some filters are unavailable." onRetry={retryLoading} />}
            <CollectionFilters
                filters={collectionFilters}
                onFiltersChange={changeFilters}
                franchise={collectionFranchise}
                genres={collectionGenres}
            />
            {cardsError ? (
                <LoadError message="Unable to load your collection." onRetry={retryLoading} />
            ) : isLoading ? (
                <p role="status" className="py-8 text-center text-muted">Loading cards…</p>
            ) : collectionEntry.length === 0 ? (
                <p role="status" className="py-8 text-center text-muted">
                    {isFiltered ? "No cards match your filters." : "Your collection is empty."}
                </p>
            ) : (
                <CollectionGrid
                    cardPage={collectionEntry}
                    onSelect={setSelectedEntry}
                    onFavorite={handleFavorite}
                />
            )}
            {selectedEntry && token && (
                <CardModal
                    card={selectedEntry.card}
                    variant="collection"
                    detail={selectedEntry.detail}
                    onClose={() => setSelectedEntry(null)}
                    actions={
                        <>
                            <FastSellButton
                                id_card={selectedEntry.id}
                                card_value={selectedEntry.valueExchange}
                                token={token}
                                onSold={() => handleCardSold(selectedEntry.id)}
                            />
                            <MarketSellButton
                                id_getexchange={String(selectedEntry.id)}
                                token={token}
                                onListed={() => handleCardSold(selectedEntry.id)}
                            />
                        </>
                    }
                />
            )}
            {!cardsError && !isLoading && (
                <Pagination
                    actualPage={collectionFilters.offset + 1}
                    totalCards={isFiltered || statsError ? undefined : numberMeCards}
                    hasNextPage={collectionEntry.length === collectionFilters.limit}
                    limit={collectionFilters.limit}
                    onPageChange={setPagination}
                />
            )}
        </main>
    )
}
