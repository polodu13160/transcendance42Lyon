import type {CollectionFiltersParams} from "@/types/collection.ts";
import FilterButton from "@/components/ui/FilterButton.tsx";
import FilterSelect from "@/components/ui/FilterSelect.tsx";
import SearchInput from "@/components/ui/SearchInput";

interface FiltersProps {
    filters: CollectionFiltersParams;
    onFiltersChange: (filters: CollectionFiltersParams) => void;
}

export default function MarketFilters({filters, onFiltersChange}: FiltersProps) {
    return (
        <div>
            <SearchInput
                label="Search in the market"
                placeholder="Search for cards in the market..."
                value={filters.name ?? ""}
                onSearchChange={(name) => onFiltersChange({...filters, name: name || undefined, offset: 0})}
            />
            <div className="w-full mt-6 gap-2 flex flex-row flex-wrap">
                <FilterButton
                    active={filters.is_shiny === true}
                    onClick={() => onFiltersChange({...filters, is_shiny: filters.is_shiny ? undefined : true, offset: 0})}
                >
                    Shiny
                </FilterButton>
                <FilterSelect
                    label="Rarity"
                    option={[
                        {value: "", label: "All rarities"},
                        {value: "0", label: "Common"},
                        {value: "1", label: "Uncommon"},
                        {value: "2", label: "Rare"},
                        {value: "3", label: "Epic"},
                        {value: "4", label: "Legendary"},
                    ]}
                    currentValue={filters.colors === undefined ? "" : String(filters.colors)}
                    onChange={(value) => onFiltersChange({
                        ...filters,
                        colors: value === "" ? undefined : Number(value),
                        offset: 0,
                    })}
                />
                <FilterSelect
                    label="Type"
                    option={[
                        {value: "", label: "All types"},
                        {value: "false", label: "Game"},
                        {value: "true", label: "DLC"},
                    ]}
                    currentValue={filters.is_dlc === undefined ? "" : String(filters.is_dlc)}
                    onChange={(value) => onFiltersChange({
                        ...filters,
                        is_dlc: value === "" ? undefined : value === "true",
                        offset: 0,
                    })}
                />
            </div>
        </div>
    )
}
