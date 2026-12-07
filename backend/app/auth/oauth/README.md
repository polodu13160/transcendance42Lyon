# Schema Auth classique

```mermaid
flowchart LR
A@{label: **Client**: demander l'accès à une ressource}
style A fill:#003366,stroke:#333,stroke-width:4px

B@{label: **Server**: autorise l'accès à la ressource}
style B fill:#66cc99,stroke:#333,stroke-width:4px

A --- B
```
# Schema OAuth2.0

```mermaid
flowchart LR

A@{label: **Resource Owner**: utilisateur}
style A fill:#ffcc00,stroke:#333,stroke-width:4px

B@{label: **Client**: application tierce qui demande l'accès}
style B fill:#003366,stroke:#333,stroke-width:4px

subgraph Google

style Google fill:#663399,stroke:#333,stroke-width:4px

C@{label: **Autorization Server**: qui delivre l'autorisation}
style C fill:#ff0000,stroke:#333,stroke-width:4px

D@{label: **Resource Server**: qui stock la ressource}
style D fill:#66cc99,stroke:#333,stroke-width:4px

end

A --- B
B --> C
B --> D
```