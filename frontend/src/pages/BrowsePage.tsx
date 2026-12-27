import {getTotalData} from "@/services/collectionApi";
import BrowseFilters from "@/pages/BrowsePageComponents/BrowseFilters.tsx";
import BrowseGrid from "@/pages/BrowsePageComponents/BrowseGrid.tsx";


import {useEffect, useState} from "react"
import Pagination from "@/components/ui/Pagination";

import {getBrowseCards, getBrowseCardsFranchise, getBrowseCardsGenre} from "@/services/browseApi.ts";
import {mapBrowseCard} from "@/lib/mapPackCards";
import type {CollectionCard} from "@/types/card.ts";
import type {BrowseFilterParams} from "@/types/browse.ts";
import BrowseSummary from "@/pages/BrowsePageComponents/BrowseSummary.tsx";

export default function BrowsePage() {

    const [filteredTotal, setFilteredTotal] = useState<number>()
    const [totalCards, setTotalCards] = useState(0);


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

    const isFiltered = Boolean(browseFilters.name || browseFilters.genre || browseFilters.franchise
        || browseFilters.colors !== undefined || browseFilters.is_dlc !== undefined);

    function setPagination(index : number) {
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
        const token = localStorage.getItem("access_token");
        if (token) {
            getTotalData(token).then(setTotalCards).catch(() => console.log("Error loading total cards"));
        }
        void loadFranchise();
        void loadGenres();
    }, [])

    useEffect(() => {
        let ignore = false;

        async function loadBrowse() {

            const token = localStorage.getItem("access_token")
            if (!token) {
                return
            }

            try {
                const {cards, total} = await getBrowseCards(token, browseFilters);
                if (ignore)
                    return;
                setFilteredTotal(total)
                setBrowseEntry(cards.map(mapBrowseCard))
            } catch {
                console.log("Error loading collection")
            }

        }
        void loadBrowse();
        return () => { ignore = true; };
    }, [browseFilters]);

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-8">
            <BrowseSummary totalCards={totalCards} />
            <BrowseFilters
                filters={browseFilters}
                onFiltersChange={setBrowseFilters}
                franchise={browseFranchise}
                genres={browseGenres}
            />
            <BrowseGrid cardPage={browseEntry} />
            <Pagination
                actualPage={browseFilters.offset + 1}
                totalCards={isFiltered ? filteredTotal : totalCards}
                hasNextPage={browseEntry.length === browseFilters.limit}
                limit={browseFilters.limit}
                onPageChange={setPagination}
            />
        </main>
    )
}
