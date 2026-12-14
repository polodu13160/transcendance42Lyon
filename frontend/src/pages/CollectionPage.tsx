import CollectionFilters from "./CollectionPageComponents/CollectionFilters"
import CollectionGrid from "./CollectionPageComponents/CollectionGrid"
import CollectionSummary from "./CollectionPageComponents/CollectionSummary"

import type { CollectionEntry } from "@/types/card";
import {useEffect, useState} from "react"
import Pagination from "@/components/ui/Pagination";
import {getCollection, getCollectionFranchise, getCollectionGenre} from "@/services/collectionApi.ts";
import type {PackCards} from "@/types/pack.ts";
import {mapPackCards} from "@/lib/mapPackCards.ts";

import type {CollectionFiltersParams } from "@/types/collection.ts";

export default function CollectionPage() {

    const [actualPage, setActualPage] = useState(1);
    const [collectionFranchise, setCollectionFranchise] = useState<string[]>([]);
    const [collectionGenres, setCollectionGenres] = useState<string[]>([]);
    const [collectionEntry, setCollectionEntry] = useState<CollectionEntry[]>([]);
    const [collectionFilters, setCollectionFilters] = useState<CollectionFiltersParams>({
        colors: undefined,
        franchise: undefined,
        genre: undefined,
        is_dlc: undefined,
        is_shiny: undefined,
        limit: 20,
        name: undefined,
        offset: 0,
        way: "asc"
    });

    function setPagination(index : number) {
        setActualPage(index);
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
        loadFranchise();
        loadGenres();
    }, [])

    useEffect(() => {
        async function loadCollection() {

            const token = localStorage.getItem("access_token")
            if (!token) {
                return
            }

            try {
                const collection : PackCards[] = await getCollection(token, collectionFilters)
                console.log("collection", collection)
                const entries: CollectionEntry[] = collection.map((entry) => ({
                    card: mapPackCards(entry),
                    id: entry.card_user.id_getexchanges,
                    quantity: 1,
                    isFavorite: entry.card_user.is_favorite ?? false,
                }));
                setCollectionEntry(entries);
                console.log("SHINY OUUUU", collectionFilters.is_shiny);
            } catch {
                console.log("Error loading collection")
            }

        }
        loadCollection();
    }, [collectionFilters]);

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-8">
            <CollectionSummary />
            <CollectionFilters
                filters={collectionFilters}
                onFiltersChange={setCollectionFilters}
                franchise={collectionFranchise}
                genres={collectionGenres}
            />
            <CollectionGrid cardPage={collectionEntry} />
            <Pagination actualPage={actualPage} totalPages={10} onPageChange={setPagination} />
        </main>
    )
}
