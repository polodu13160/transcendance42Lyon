import { FiChevronLeft, FiChevronRight, FiChevronsLeft, FiChevronsRight } from "react-icons/fi";

interface PaginationProps {
    actualPage: number;
    totalCards?: number | undefined;
    hasNextPage: boolean;
    limit?: number;
    onPageChange: (page: number) => void;
}

export default function Pagination({actualPage, totalCards, hasNextPage, limit = 20, onPageChange}: PaginationProps) {

    const totalPages = totalCards === undefined ? null : Math.ceil(totalCards / limit);
    const lastPage = totalPages === null ? !hasNextPage : actualPage >= totalPages;
    const buttonClass = "flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-panel text-xl text-accent transition-colors enabled:cursor-pointer enabled:hover:border-accent enabled:hover:bg-accent-surface disabled:cursor-not-allowed disabled:opacity-35";

    function changePage(page: number) {
        if (page < 1 || (totalPages !== null && page > totalPages) || page === actualPage)
            return;

        onPageChange(page);
        window.scrollTo({top: 0, behavior: "instant"});
    }

    if (totalPages === 0)
        return null;

    return (
        <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1 py-3 sm:gap-2">
            <button type="button" aria-label="First page" className={buttonClass}
                    disabled={actualPage <= 1} onClick={() => changePage(1)}>
                <FiChevronsLeft />
            </button>
            <button type="button" aria-label="Previous page" className={buttonClass}
                    disabled={actualPage <= 1} onClick={() => changePage(actualPage - 1)}>
                <FiChevronLeft />
            </button>

            <p aria-live="polite" className="px-2 text-sm font-bold tabular-nums text-foreground sm:px-4 sm:text-base">
                Page <span className="text-action">{actualPage}</span> {totalPages !== null && `/ ${totalPages}`}
            </p>

            <button type="button" aria-label="Next page" className={buttonClass}
                    disabled={lastPage} onClick={() => changePage(actualPage + 1)}>
                <FiChevronRight />
            </button>
            {totalPages !== null && (
                <button type="button" aria-label="Last page" className={buttonClass}
                    disabled={lastPage} onClick={() => changePage(totalPages)}>
                    <FiChevronsRight />
                </button>
            )}
        </nav>
    )
}
