import {useEffect, useState} from "react";


interface SearchInputProps {

    value : string,
    onSearchChange : (search : string) => void,
    placeholder : string,
    label: string,
    delay?: number,
}


export default function SearchInput({value, placeholder, onSearchChange, label, delay}: SearchInputProps) {

    const [searchName, setSearchName] = useState<string>(value)

    useEffect(() => {

        const research = searchName.trim()
        if (research === value)
            return;
        const sendNewName = setTimeout(() => {
            onSearchChange(research)
        }, delay ?? 300)

        return () => clearTimeout(sendNewName)
    }, [searchName, value, onSearchChange, delay])

    return (
        <div className="w-full">
            <input
                aria-label={label}
                className="text-foreground font-medium  w-full border-2 bg-panel border-input-border rounded-xl placeholder:text-muted p-4 focus:border-accent focus:outline-none focus:ring-0"
                type="search"
                name="search"
                placeholder={placeholder}
                id="collection-search"
                value={searchName}
                onChange={(event) => {setSearchName(event.target.value)}}
            />

        </div>
    )
}