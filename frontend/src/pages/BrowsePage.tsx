import BrowseFilters from "@/pages/BrowsePageComponents/BrowseFilters.tsx";
import BrowseGrid from "@/pages/BrowsePageComponents/BrowseGrid.tsx";


import {useEffect, useState} from "react"
import Pagination from "@/components/ui/Pagination";

import {getBrowseCards, getBrowseCardsFranchise, getBrowseCardsGenre} from "@/services/browseApi.ts";
import type {ApiCard, CardRarity, CollectionCard} from "@/types/card.ts";
import type {BrowseFilterParams} from "@/types/browse.ts";
import BrowseSummary from "@/pages/BrowsePageComponents/BrowseSummary.tsx";

export default function BrowsePage() {

    const [actualPage, setActualPage] = useState(1);
    const [browseFranchise, setBrowseFranchise] = useState<string[]>([]);
    const [browseGenres, setBrowseGenres] = useState<string[]>([]);
    const [browseEntry, setBrowseEntry] = useState<CollectionCard[]>([]);
    const [browseFilters, setBrowseFilters] = useState<BrowseFilterParams>({
        colors: undefined,
        franchise: undefined,
        genre: undefined,
        is_dlc: undefined,
        limit: 20,
        name: undefined,
        offset: 0,
        way: "asc"
    });

    function handleCardRarity(rarity: number | null): CardRarity {
        switch (rarity) {
            case 1:
                return "uncommon"
            case 2:
                return "rare"
            case 3:
                return "epic"
            case 4:
                return "legendary"
            default:
                return "common"
        }
    }

    function setPagination(index : number) {
        console.log(index);
        setBrowseFilters({...browseFilters, offset: index - 1});
    }

    useEffect (() => {
        async function loadFranchise() {
            const token = localStorage.getItem("access_token")
            if (!token) {
                return
            }
            try {
                const franchise : string[] = await getBrowseCardsFranchise(token)
                setBrowseFranchise(franchise)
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
                const genre : string[] = await getBrowseCardsGenre(token)
                setBrowseGenres(genre)
            } catch {
                console.log("Error loading genre")
            }

        }
        void loadFranchise();
        void loadGenres();
    }, [])

    useEffect(() => {
        async function loadBrowse() {

            const token = localStorage.getItem("access_token")
            if (!token) {
                return
            }

            try {
                const browseCards : ApiCard[] = await getBrowseCards(token, browseFilters)
                console.log("browse", browseCards)
                const entries : CollectionCard[] = browseCards.map((entry) => {

                    return {
                        ...entry,
                        id: String(entry.id_card),
                        resume: entry.description,
                        image: entry.covers_urls[0],
                        isGame: entry.game_type,
                        isShiny: false,
                        rarity: handleCardRarity(entry.colors)
                    }
                })
                setBrowseEntry(entries)
                setActualPage(browseFilters.offset + 1);
            } catch {
                console.log("Error loading collection")
            }

        }
        void loadBrowse();
    }, [browseFilters]);

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-8">
            <BrowseSummary />
            <BrowseFilters
                filters={browseFilters}
                onFiltersChange={setBrowseFilters}
                franchise={browseFranchise}
                genres={browseGenres}
            />
            <BrowseGrid cardPage={browseEntry} />
            <Pagination actualPage={actualPage} hasNextPage={browseEntry.length === browseFilters.limit} onPageChange={setPagination} />
        </main>
    )
}
