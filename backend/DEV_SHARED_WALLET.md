# Compte initial et wallet de test partagé

À chaque démarrage, le backend applique les migrations et garantit la présence
du compte `admin` / `admin` (email `admin@example.com`). Ce compte utilise le wallet
du site défini par `BACKEND_CRYPTO_WALLET` et `BACKEND_PRIVATE_KEY`, sans créer de wallet.
Il s'agit d'un compte utilisateur initial : aucun nouveau rôle d'autorisation n'est ajouté.
`ADMIN_USERNAME`, `ADMIN_EMAIL` et `ADMIN_PASSWORD` permettent de changer ces valeurs.
Le démarrage remet le mot de passe du compte initial à la valeur configurée.
Un compte existant portant ce pseudo avec un autre email provoque une erreur,
plutôt que d'être remplacé.

## Mode temporaire de développement

Dans `backend/.env` (non versionné) :

```dotenv
ENVIRONMENT=DEV
DEV_SHARED_WALLET=true
```

Le partage est activé par défaut avec `ENVIRONMENT=DEV`, `DEVELOPMENT`, `LOCAL` ou `TEST`.
Les nouvelles inscriptions partagent un wallet de test distinct du wallet du site.
Ce wallet est conservé dans `development_wallets` ; sa clé privée est chiffrée
comme les clés des utilisateurs. Il est provisionné une seule fois par base,
et les inscriptions suivantes n'appellent plus la création/financement crypto.
Sur la base locale précédemment initialisée, le wallet de l'ancien compte admin
est réutilisé pour les tests avant de rattacher admin au wallet du site.
Un verrou PostgreSQL évite le double provisionnement entre plusieurs démarrages.
Les anciens comptes joueurs conservent leurs wallets.

Les comptes partagés gardent leur identité, leurs sessions et leur collection,
mais partagent leur solde crypto et leur identité blockchain. Les autres transactions
peuvent toujours consommer du gas.

`users.uses_shared_wallet` et un index unique partiel permettent cette réutilisation,
tout en conservant l'unicité des wallets des comptes individuels.

Pour revenir au fonctionnement normal : `DEV_SHARED_WALLET=false`, puis redémarrer
le backend. Les nouvelles inscriptions créent de nouveau un wallet individuel.
Les comptes partagés existants ne sont ni convertis ni supprimés. Le partage est
refusé en production. La création du compte initial reste active dans tous les cas.
Ne pas rétrograder la migration des wallets partagés avant d'avoir traité les doublons :
le downgrade refuse les doublons sans effacer de comptes.

Tests sans transaction blockchain :

```sh
cd backend
uv run --with pytest pytest tests/test_dev_shared_wallet.py -q
```
