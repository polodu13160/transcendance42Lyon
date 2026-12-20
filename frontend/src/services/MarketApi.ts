export async function sellOnMarketApi(token: string, id_exchange: string, sellPrice: string) {

    if (!id_exchange || !token || !sellPrice)
        return;

    const formatedUrl = new URLSearchParams();

    formatedUrl.append("value_min", sellPrice);
    formatedUrl.append("id_getexchange", id_exchange);

    const response = await fetch(`/api/v1/market/auctionning?${formatedUrl}`, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${token}`,
        }
    })

    if (!response.ok) {
        throw new Error(response.statusText);
    }
    return await response.json()
}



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


