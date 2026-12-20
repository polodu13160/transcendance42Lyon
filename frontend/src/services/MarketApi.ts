import type {CollectionFiltersParams} from "@/types/collection.ts";

export function connectMarket(token: string, filters: CollectionFiltersParams): WebSocket {
    const url = new URL("/api/v1/market/ws/list", window.location.origin);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    url.searchParams.set("token", token);

    for (const [name, value] of Object.entries(filters)) {
        if (value !== undefined) {
            url.searchParams.set(name, String(value));
        }
    }

    return new WebSocket(url);
}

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


