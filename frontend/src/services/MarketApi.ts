export async function fastSellApi(token: string, idGetExchange: number): Promise<void> {
    const response = await fetch(`/api/v1/collection/sell/${idGetExchange}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${token}`,
        }
    });

    if (!response.ok) {
        throw new Error("Unable to sell this card. Refresh your collection before trying again.");
    }
}


