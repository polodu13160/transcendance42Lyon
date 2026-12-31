import {useEffect, useState} from "react"
import {connectWallet} from "@/services/blockchainApi"

export default function useWalletBalance(address?: string | null) {
    const [wallet, setWallet] = useState<{address: string, balance: string | null} | null>(null)

    useEffect(() => {
        if (!address)
            return

        const player = address
        let socket: WebSocket | null = null
        let retryTimer: number | undefined
        let delay = 1000

        function disconnect() {
            if (!socket)
                return

            socket.onmessage = null
            socket.onclose = null
            socket.onerror = null
            socket.close()
            socket = null
        }

        function reconnect() {
            disconnect()
            setWallet({address: player, balance: null})
            window.clearTimeout(retryTimer)
            retryTimer = window.setTimeout(connect, delay)
            delay = Math.min(delay * 2, 30000)
        }

        function connect() {
            if (socket)
                return

            window.clearTimeout(retryTimer)
            try {
                socket = connectWallet(player)
            } catch {
                reconnect()
                return
            }

            socket.onclose = reconnect
            socket.onerror = reconnect
            socket.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data)
                    if (data.player?.toLowerCase() !== player.toLowerCase() || typeof data.balance !== "string" || !data.balance)
                        throw new Error("Invalid wallet update")

                    setWallet({address: player, balance: data.balance})
                    delay = 1000
                } catch {
                    reconnect()
                }
            }
        }

        function handleOffline() {
            disconnect()
            window.clearTimeout(retryTimer)
            setWallet({address: player, balance: null})
        }

        connect()
        window.addEventListener("offline", handleOffline)
        window.addEventListener("online", connect)

        return () => {
            window.removeEventListener("offline", handleOffline)
            window.removeEventListener("online", connect)
            window.clearTimeout(retryTimer)
            disconnect()
        }
    }, [address])

    if (!address || wallet?.address !== address)
        return "—"

    return wallet.balance === null ? "— Reconnecting…" : `${wallet.balance} GC`
}
