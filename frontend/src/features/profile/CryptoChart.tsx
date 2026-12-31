import {useEffect, useState} from "react";
import {FiActivity} from "react-icons/fi";
import {CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis} from "recharts";
import {getProfilTransactionByDays} from "@/services/transactionsApi";
import type {userTransactions} from "@/types/profile";

const periods = [
    {label: "7 days", days: 7},
    {label: "1 month", days: 30},
    {label: "All time", days: 0},
]

function getChartPoints(transactions: userTransactions[], days: number) {

    const today = new Date()
    const firstDate = new Date(today)
    const monthly = days === 0
    const variations = new Map<number, number>()

    firstDate.setHours(0, 0, 0, 0)
    if (monthly)
        firstDate.setDate(1)
    else
        firstDate.setDate(today.getDate() - days + 1)

    for (const transaction of transactions) {
        const date = new Date(Number(transaction.timestamp) * 1000)
        const amount = Number(transaction.amount)
        const type = Number(transaction.tx_type)

        if (!Number.isFinite(date.getTime()) || !Number.isFinite(amount) || (type !== 1 && type !== 2))
            continue

        date.setHours(0, 0, 0, 0)
        if (monthly) {
            date.setDate(1)
            if (date < firstDate)
                firstDate.setTime(date.getTime())
        }

        const key = date.getTime()
        const variation = type === 1 ? -amount : amount
        variations.set(key, (variations.get(key) ?? 0) + variation)
    }

    const points = []
    const date = new Date(firstDate)
    while (date <= today) {
        points.push({
            date: date.toLocaleDateString("en-GB", monthly
                ? {month: "short", year: "numeric"}
                : {day: "numeric", month: "short"}),
            variation: variations.get(date.getTime()) ?? 0,
        })

        if (monthly)
            date.setMonth(date.getMonth() + 1)
        else
            date.setDate(date.getDate() + 1)
    }

    return points
}

export default function CryptoChart({address}: {address?: string | null}) {

    const [selectedDays, setSelectedDays] = useState(7)
    const [transactions, setTransactions] = useState<userTransactions[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(false)

    useEffect(() => {
        if (!address)
            return

        const controller = new AbortController()

        async function loadTransactions(wallet: string) {
            setLoading(true)
            setError(false)

            try {
                const days = selectedDays || Math.ceil(Date.now() / 86400000)
                const data = await getProfilTransactionByDays(wallet, days, controller.signal)
                if (!controller.signal.aborted)
                    setTransactions(data)
            } catch {
                if (!controller.signal.aborted)
                    setError(true)
            } finally {
                if (!controller.signal.aborted)
                    setLoading(false)
            }
        }

        void loadTransactions(address)
        return () => controller.abort()
    }, [address, selectedDays])

    const points = getChartPoints(transactions, selectedDays)
    const total = points.reduce((sum, point) => sum + point.variation, 0)
    const showChart = address && !loading && !error && transactions.length > 0

    return (
        <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-panel p-4 md:p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
                <FiActivity className="text-accent" /> Wallet activity
            </h2>

            <div role="group" aria-label="Wallet period" className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-surface p-1">
                {periods.map((period) => (
                    <button
                        key={period.days}
                        type="button"
                        aria-pressed={selectedDays === period.days}
                        onClick={() => setSelectedDays(period.days)}
                        className={`cursor-pointer rounded-lg py-2 text-sm font-bold transition-colors ${selectedDays === period.days
                            ? "bg-action text-background"
                            : "text-muted hover:bg-surface-raised hover:text-foreground"}`}
                    >
                        {period.label}
                    </button>
                ))}
            </div>

            {!address && <p className="text-muted">No wallet connected.</p>}
            {address && loading && <p role="status" className="text-muted">Loading transactions…</p>}
            {address && error && <p role="alert" className="text-muted">Unable to load transactions.</p>}
            {address && !loading && !error && transactions.length === 0 && (
                <p className="text-muted">No transactions for this period.</p>
            )}
            {showChart && (
                <>
                    <div>
                        <p className="text-sm text-muted">Net change</p>
                        <p className="text-2xl font-bold text-foreground">
                            {total > 0 && "+"}{total.toLocaleString("en-US")} GC
                        </p>
                    </div>
                    <LineChart responsive style={{width: "100%", height: 210}} data={points} margin={{top: 8, right: 12}}>
                        <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="4 5" />
                        <XAxis dataKey="date" tickLine={false} axisLine={false} minTickGap={16} tickMargin={10}
                               stroke="var(--color-muted)" fontSize={11} />
                        <YAxis width={48} tickLine={false} axisLine={false} stroke="var(--color-muted)" fontSize={11}
                               tickFormatter={(value) => Number(value).toLocaleString("en-US", {notation: "compact"})} />
                        <Tooltip contentStyle={{background: "var(--color-background)", borderColor: "var(--color-border)", borderRadius: 12}} />
                        <Line dataKey="variation" name={selectedDays === 0 ? "Monthly change" : "Daily change"}
                              unit=" GC" stroke="var(--color-accent)" strokeWidth={3} dot={points.length <= 7}
                              activeDot={{fill: "var(--color-action)", r: 5}} isAnimationActive={false} />
                    </LineChart>
                </>
            )}
        </section>
    )
}
