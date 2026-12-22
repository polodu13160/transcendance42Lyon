import { XAxis, YAxis, Line, LineChart } from 'recharts';
import {getProfilTransactionByDays} from "@/services/profilApi.ts"
import type { userTransactions } from "@/types/profil.ts"
import {useState, useEffect} from "react";


export default function CryptoChart() {

    const [selectedDays, setSelectedDays] = useState<number>(30)
    const [chartsData, setChartsData] = useState<userTransactions[]>([])
    const address = localStorage.getItem("address_wallet")

    useEffect(() => {

        async function handleUserChartByDay() {
            if (!address)
                return

            try {
                const data = await getProfilTransactionByDays(address, selectedDays)
                setChartsData(data)
            } catch {
                console.log("Error getting profil transaction data")
            }
        }
        handleUserChartByDay()
    },[address, selectedDays] )

    const variationsByDay = new Map<string, number>();
    const dayKey = (date: Date) => date.toLocaleDateString("fr-FR");
    const today = new Date();

    for (const transaction of chartsData) {
        const day = dayKey(new Date(Number(transaction.timestamp) * 1000));
        const amount = Number(transaction.amount);
        const type = Number(transaction.tx_type);

        if (type !== 1 && type !== 2) continue;

        const variation = type === 1 ? -amount : amount;
        variationsByDay.set(day, (variationsByDay.get(day) ?? 0) + variation);
    }

    const chartsPoints = Array.from({ length: selectedDays }, (_, index) => {
        const date = new Date(today);
        date.setDate(today.getDate() - (selectedDays - 1 - index));

        return {
            date: date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
            variation: variationsByDay.get(dayKey(date)) ?? 0,
        };
    });

    console.log(chartsPoints)
    console.log(address)

    return (
        <LineChart style={{ width: '100%', aspectRatio: 1.618}} responsive data={chartsPoints}>
            <XAxis
                dataKey="date"
            />
            <YAxis tickFormatter={(value) => `${value} GC`} />
            <Line dataKey="variation" />
        </LineChart>
    );
}