import LoadError from "@/components/ui/LoadError"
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

    const [cardsError, setCardsError] = useState(false)
    const [filtersError, setFiltersError] = useState(false)
    const [statsError, setStatsError] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [retry, setRetry] = useState(0)
    const token = localStorage.getItem("access_token")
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

    function changeFilters(filters: BrowseFilterParams) {
        setIsLoading(true)
        setCardsError(false)
        setBrowseFilters(filters)
    }

    function setPagination(index: number) {
        changeFilters({...browseFilters, offset: index - 1})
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
                getBrowseCardsFranchise(token),
                getBrowseCardsGenre(token)
            ])
            if (ignore)
                return

            if (franchise.status === "fulfilled")
                setBrowseFranchise(franchise.value)
            if (genres.status === "fulfilled")
                setBrowseGenres(genres.value)
            setFiltersError(franchise.status === "rejected" || genres.status === "rejected")
        }

        void loadFilters(token)
        getTotalData(token).then((total) => {
            if (!ignore) {
                setTotalCards(total)
                setStatsError(false)
            }
        }).catch(() => {
            if (!ignore)
                setStatsError(true)
        })
        return () => { ignore = true }
    }, [token, retry])

    useEffect(() => {
        let ignore = false;

        async function loadBrowse() {

            if (!token)
                return

            try {
                const {cards, total} = await getBrowseCards(token, browseFilters);
                if (ignore)
                    return;
                setFilteredTotal(total)
                setBrowseEntry(cards.map(mapBrowseCard))
                setCardsError(false)
            } catch {
                if (!ignore)
                    setCardsError(true)
            } finally {
                if (!ignore)
                    setIsLoading(false)
            }

        }
        void loadBrowse();
        return () => { ignore = true; };
    }, [token, browseFilters, retry]);

    if (!token)
        return <p role="alert" className="p-6 text-center text-foreground">Please sign in again to view cards.</p>

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-8">
            <BrowseSummary totalCards={totalCards} unavailable={statsError} />
            {statsError && <LoadError message="Unable to load statistics." onRetry={retryLoading} />}
            {filtersError && <LoadError message="Some filters are unavailable." onRetry={retryLoading} />}
            <BrowseFilters
                filters={browseFilters}
                onFiltersChange={changeFilters}
                franchise={browseFranchise}
                genres={browseGenres}
            />
            {cardsError ? (
                <LoadError message="Unable to load the card catalog." onRetry={retryLoading} />
            ) : isLoading ? (
                <p role="status" className="py-8 text-center text-muted">Loading cards…</p>
            ) : browseEntry.length === 0 ? (
                <p role="status" className="py-8 text-center text-muted">
                    {isFiltered ? "No cards match your filters." : "No cards available."}
                </p>
            ) : (
                <BrowseGrid cardPage={browseEntry} />
            )}
            {!cardsError && !isLoading && (
                <Pagination
                    actualPage={browseFilters.offset + 1}
                    totalCards={isFiltered || statsError ? filteredTotal : totalCards}
                    hasNextPage={browseEntry.length === browseFilters.limit}
                    limit={browseFilters.limit}
                    onPageChange={setPagination}
                />
            )}
        </main>
    )
}
