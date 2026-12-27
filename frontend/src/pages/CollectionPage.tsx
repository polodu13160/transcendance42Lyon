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


    const [numberMeCards, setNumberMeCards] = useState<number>(0);
    const [numberTotalCards, setNumberTotalCards] = useState<number>(0);
    const [shinyCards, setShinyCards] = useState<number>(0);
    const [numberDuplicatesCards, setNumberDuplicatesCards] = useState<number>(0);
    const [collectionFranchise, setCollectionFranchise] = useState<string[]>([]);
    const [collectionGenres, setCollectionGenres] = useState<string[]>([]);
    const [collectionEntry, setCollectionEntry] = useState<CollectionEntry[]>([]);
    const [selectedEntry, setSelectedEntry] = useState<CollectionEntry | null>(null);
    const [collectionRevision, setCollectionRevision] = useState(0);
    const token = localStorage.getItem("access_token");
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

    function setPagination(index : number) {
        setCollectionFilters({...collectionFilters, offset: index - 1});
    }

    useEffect (() => {
        async function loadFranchise() {
            const token = localStorage.getItem("access_token")
            if (!token) {
                return
            }
            try {
                const franchise : string[] = await getCollectionFranchise(token)
                setCollectionFranchise(franchise)
            } catch {
                console.log("Error loading franchise")
            }

        }
        async function loadGenres() {
            const token = localStorage.getItem("access_token")
            if (!token) {
                return
            }
            try {
                const genre : string[] = await getCollectionGenre(token)
                setCollectionGenres(genre)
            } catch {
                console.log("Error loading genre")
            }

        }

        void loadFranchise();
        void loadGenres();
    }, [])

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
                setNumberTotalCards(nbTotalCards)
                setNumberMeCards(nbCards)
                setNumberDuplicatesCards(nbDuplicates)
                setShinyCards(nbShiny)
            } catch {
                console.log("Error loading card counts")
            }
        }
        void loadCardCounts();
        return () => { ignore = true; };
    }, [token, collectionRevision]);

    useEffect(() => {
        let ignore = false;
        async function loadCollection() {
            if (!token) {
                return
            }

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
            } catch {
                console.log("Error loading collection")
            }

        }
        void loadCollection();
        return () => { ignore = true; };
    }, [token, collectionFilters, collectionRevision]);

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

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-8">
            <CollectionSummary numberMeCards={numberMeCards} numberTotalCard={numberTotalCards} numberDuplicatesCard={numberDuplicatesCards} numberShinyCard={shinyCards} />
            <CollectionFilters
                filters={collectionFilters}
                onFiltersChange={setCollectionFilters}
                franchise={collectionFranchise}
                genres={collectionGenres}
            />
            <CollectionGrid
                cardPage={collectionEntry}
                onSelect={setSelectedEntry}
                onFavorite={handleFavorite}
            />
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
            <Pagination
                actualPage={collectionFilters.offset + 1}
                totalCards={isFiltered ? undefined : numberMeCards}
                hasNextPage={collectionEntry.length === collectionFilters.limit}
                limit={collectionFilters.limit}
                onPageChange={setPagination}
            />
        </main>
    )
}
