import type {CollectionFiltersParams} from "@/types/collection.ts";
import FilterButton from "@/components/ui/FilterButton.tsx";
import FilterSelect from "@/components/ui/FilterSelect.tsx";

import SearchInput from "@/components/ui/SearchInput";

interface FiltersProps {
    filters: CollectionFiltersParams
    franchise: string[]
    genres: string[]
    onFiltersChange: (filters: CollectionFiltersParams) => void
}

export default function CollectionFilters(props: FiltersProps) {


    return(
        <div>
            <div className="w-full">

                <SearchInput
                    label="Search in the collection"
                    placeholder="Search for cards in my collection..."
                    value={props.filters.name ?? ""}
                    onSearchChange={(search) => props.onFiltersChange({
                        ...props.filters,
                        name: search || undefined,
                        offset: 0,
                    })}
                />

            </div>
            <div className="w-full mt-6 gap-2 flex flex-row flex-wrap">
                <FilterButton active={props.filters.is_shiny === true} onClick={() => props.onFiltersChange({...props.filters, is_shiny: props.filters.is_shiny === true ? undefined : true, offset: 0})}>Alternative</FilterButton>
                <FilterSelect
                    label="Sort by date"
                    option={[
                        { value: "desc", label: "Newest" },
                        { value: "asc", label: "Oldest" },
                    ]}
                    currentValue={props.filters.way}
                    onChange={(way) => props.onFiltersChange({...props.filters, way, offset: 0})}
                />
                <FilterSelect
                    label="Rarity"
                    option={[
                        { value: "", label: "All rarity" },
                        { value: "0", label: "Common" },
                        { value: "1", label: "Uncommon" },
                        { value: "2", label: "Rare" },
                        { value: "3", label: "Epic" },
                        { value: "4", label: "Legendary" },
                    ]}
                    currentValue={props.filters.colors === undefined ? "" : String(props.filters.colors)}
                    onChange={(value) => props.onFiltersChange({
                        ...props.filters,
                        colors: value === "" ? undefined : Number(value),
                        offset: 0,
                    })}
                />
                <FilterSelect
                    label="Franchises"
                    className="w-36 max-w-full sm:w-44"
                    option={[
                        { value: "", label: "All franchises" },
                        ...props.franchise.map((data) => ({
                            value: data,
                            label: data
                        })),
                    ]}
                    currentValue={props.filters.franchise === undefined ? "" : props.filters.franchise}
                    onChange={(value) => props.onFiltersChange({
                        ...props.filters,
                        franchise: value === "" ? undefined : value,
                        offset: 0,
                    })}
                />
                <FilterSelect
                    label="Genres"
                    className="w-36 max-w-full sm:w-44"
                    option={[
                        { value: "", label: "All Genres" },
                        ...props.genres.map((data) => ({
                            value: data,
                            label: data
                        })),
                    ]}
                    currentValue={props.filters.genre === undefined ? "" : props.filters.genre}
                    onChange={(value) => props.onFiltersChange({
                        ...props.filters,
                        genre: value === "" ? undefined : value,
                        offset: 0,
                    })}
                />
            </div>
        </div>
    )
}
