export async function getLeaderboardNameList(token: string , addresses: string[]): Promise<string[]> {

    const response = await fetch("/api/v1/wallet/wallet_to_nickname", {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(addresses)
    })

    if (!response.ok)
        throw new Error(response.statusText);

    return await response.json()

}