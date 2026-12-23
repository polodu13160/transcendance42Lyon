

export async function getProfilTransactionByDays(address: string, numberDays: number) {

    const response = await fetch(`http://localhost:4242/api/token/transactions/${address}/${numberDays}`);

    if (!response.ok) {
        throw new Error(response.statusText);
    }
    return response.json();
}





// Get /api/token/transactions/{addresse joueur}/{nombre de jours}
// succes : code 200
// {
//     "tx_hash": "hash de preuve de transaction",
//     "tx_type": 1 pour argent depense, 2 pour argent recu
//     "amount": "valeur transaction"
//     "timestamp": timestamp de la transac
// }