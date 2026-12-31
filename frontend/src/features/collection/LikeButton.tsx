import {useState} from "react";
import {FiHeart} from "react-icons/fi";

interface LikeButtonProps {
    cardName: string;
    isFavorite: boolean;
    onFavorite: () => Promise<void>;
}

export default function LikeButton({cardName, isFavorite, onFavorite}: LikeButtonProps) {

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleLike() {
        if (isLoading) return;

        setIsLoading(true);
        setError(null);
        try {
            await onFavorite();
        } catch (error) {
            setError(error instanceof Error ? error.message : "Unable to update this favorite.");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <>
            <button
                type="button"
                aria-label={`Favorite ${cardName}`}
                aria-pressed={isFavorite}
                title={isFavorite ? "Remove from favorites" : "Add to favorites (max 10)"}
                disabled={isLoading}
                onClick={handleLike}
                className="absolute right-2 top-2 z-10 grid size-11 cursor-pointer place-items-center rounded-full border border-border bg-background/90 text-action shadow-md transition-colors hover:border-action hover:text-action-hover disabled:cursor-wait disabled:opacity-70"
            >
                <FiHeart aria-hidden="true" className="size-6" fill={isFavorite ? "currentColor" : "none"} />
            </button>
            {error && (
                <p role="alert" className="absolute inset-x-1 bottom-1 z-10 rounded-lg bg-background p-2 text-sm text-action">
                    {error}
                </p>
            )}
        </>
    )
}
