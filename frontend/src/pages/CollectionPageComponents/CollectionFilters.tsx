import type {CollectionFiltersParams} from "@/types/collection.ts";
import FilterButton from "@/components/ui/FilterButton.tsx";
import FilterSelect from "@/components/ui/FilterSelect.tsx";
import {useEffect, useState} from "react";
// import type {}


interface FiltersProps {
    filters: CollectionFiltersParams
    franchise: string[]
    genres: string[]
    onFiltersChange: (filters: CollectionFiltersParams) => void
}

export default function CollectionFilters(props: FiltersProps) {

    const [searchName, setSearchName] = useState<string>("")

    useEffect(() => {

        const research = searchName.trim() || undefined
        if (research === props.filters.name)
            return;
        const sendNewName = setTimeout(() => {
            props.onFiltersChange({
                ...props.filters,
                offset: 0,
                name: research})
        }, 300)

        return () => clearTimeout(sendNewName)
    }, [searchName, props.filters, props.onFiltersChange, props])

    return(
        <div>
            <div className="w-full">

                <input
                    className="text-foreground font-medium  w-full border-2 bg-panel border-input-border rounded-xl placeholder:text-muted p-4 focus:border-accent focus:outline-none focus:ring-0"
                    type="search"
                    name="search"
                    id="collection-search"
                    placeholder="Search for cards in my collection..."
                    value={searchName}
                    onChange={(event) => {setSearchName(event.target.value)}}
                />

            </div>
            <div className="w-full mt-6 gap-2 flex flex-row flex-wrap">
                <FilterButton active={props.filters.is_shiny === true} onClick={() => props.onFiltersChange({...props.filters, is_shiny: props.filters.is_shiny === true ? undefined : true})}>Shiny</FilterButton>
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