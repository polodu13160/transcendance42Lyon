# GitHub login (OAuth 2.0)

Users can sign in with their GitHub account. The account is found or created from their email address.

| Route | Method | Role |
|---|---|---|
| `/login/github` | `GET` | Redirects the browser to GitHub |
| `/auth/github` | `GET` | Callback called by GitHub, logs the user in |

These routes have **no `/api/v1` prefix**.

## Setup

Environment variables: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `SESSION_SECRET`.

GitHub OAuth app settings:

- Homepage URL: `http://localhost:8000`
- Authorization callback URL: `http://localhost:8000/auth/github`

The callback URL is built from the incoming request, so host and port must match the GitHub settings. Use the same host for the whole flow (`localhost` and `127.0.0.1` do not share cookies).

## How it works

```mermaid
sequenceDiagram
    actor U as Browser
    participant B as Backend
    participant A as GitHub (authorization)
    participant R as GitHub API (resources)

    U->>B: GET /login/github
    B-->>U: Redirect with state (cookie oauth_state)
    U->>A: Log in and authorize
    A-->>U: Redirect to /auth/github with code and state
    U->>B: GET /auth/github
    B->>A: Exchange code for access token
    A-->>B: GitHub access token
    B->>R: GET /user and /user/emails
    R-->>B: Profile and emails
    B->>B: Find or create user, create session
    B-->>U: User + session token (JSON)
```

The GitHub access token stays on the backend. The `access_token` in the response is **our** session token.

Errors (`400`):

- `OAuth failed`: access refused, invalid state or code.
- `No verified primary email on this GitHub account`.
