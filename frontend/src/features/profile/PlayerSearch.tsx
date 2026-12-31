import {useEffect, useState, type SubmitEvent} from "react";
import {useNavigate} from "react-router";
import {FiChevronRight} from "react-icons/fi";
import PlayerRow from "@/components/players/PlayerRow";
import {searchPlayers, type PublicPlayer} from "@/services/profileApi";

export default function PlayerSearch() {

    const [search, setSearch] = useState("")
    const navigate = useNavigate()
    const username = search.trim()

    function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!username)
            return

        navigate(`/profil/${encodeURIComponent(username)}`)
        setSearch("")
    }

    return (
        <div className="relative min-w-0" onKeyDown={(event) => {
            if (event.key === "Escape")
                setSearch("")
        }}>
            <form onSubmit={handleSubmit} role="search" className="flex w-full items-center gap-2">
                <input
                    type="search"
                    aria-label="Search for a player"
                    placeholder="Enter a nickname..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="min-w-0 flex-1 rounded-xl border-2 border-input-border bg-panel p-4 font-medium text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
                />
                <button type="submit" className="button-primary shrink-0 rounded-xl px-4 py-4 font-bold">
                    Search
                </button>
            </form>
            {username.length >= 2 && (
                <PlayerSuggestions key={username} username={username} onSelect={() => setSearch("")} />
            )}
        </div>
    )
}

interface PlayerSuggestionsProps {
    username: string
    onSelect: () => void
}

function PlayerSuggestions({username, onSelect}: PlayerSuggestionsProps) {

    const [players, setPlayers] = useState<PublicPlayer[] | null>(null)
    const [error, setError] = useState(false)
    const token = localStorage.getItem("access_token")

    useEffect(() => {
        if (!token)
            return

        let ignore = false

        const timer = setTimeout(async () => {
            try {
                const results = await searchPlayers(token, username)
                if (!ignore)
                    setPlayers(results)
            } catch {
                if (!ignore)
                    setError(true)
            }
        }, 300)

        return () => {
            clearTimeout(timer)
            ignore = true
        }
    }, [token, username])

    if (!token || (!players && !error))
        return null

    return (
        <div className="absolute top-full z-30 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-border bg-panel shadow-xl">
            {error && <p role="alert" className="p-4 text-muted">Unable to search for players.</p>}
            {players?.length === 0 && <p role="status" className="p-4 text-muted">No players found.</p>}
            {players?.map((player) => (
                <PlayerRow key={player.nick_name} username={player.nick_name} image={player.image_profile_url}
                           address={player.address_wallet} onSelect={onSelect}>
                    <FiChevronRight className="shrink-0 text-accent" />
                </PlayerRow>
            ))}
        </div>
    )
}
