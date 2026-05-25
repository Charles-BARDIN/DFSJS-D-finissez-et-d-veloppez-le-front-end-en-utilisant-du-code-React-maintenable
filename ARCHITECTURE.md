# Architecture front-end — TéléSport

Documentation de référence de l'architecture React du projet TéléSport.
Pour le détail de l'analyse qui a mené à cette organisation, voir [`notes-architecture.md`](./notes-architecture.md).
Pour le schéma visuel (composants, hook, flux de données, callbacks, modèles, frontière API), voir [`architecture.drawio`](./architecture.drawio) — ouvrable avec [diagrams.net](https://app.diagrams.net) ou l'extension VS Code « Draw.io Integration ».

## Stack

React 19 · TypeScript (strict) · Vite 7 · React Router 6 · Tailwind CSS 4 · Chart.js + react-chartjs-2.

## Arborescence

```
src/
├── App.tsx                              ← composant racine : routing uniquement
├── main.tsx                             ← point d'entrée React (createRoot + StrictMode)
├── index.css                            ← styles globaux (Tailwind + police)
├── assets/
│   └── olympics.json                    ← données mockées (futur : remplacé par une API REST)
└── app/
    ├── models/
    │   └── Olympic.ts                   ← interfaces du domaine
    ├── hooks/
    │   └── useData.ts                   ← seul point d'accès aux données
    ├── components/                      ← composants « dumb » réutilisables
    │   ├── HeaderComponent.tsx
    │   ├── Indicator.tsx
    │   ├── Loader.tsx
    │   ├── ErrorState.tsx
    │   ├── MedalsPieChart.tsx
    │   └── EvolutionLineChart.tsx
    └── pages/                           ← composants « smart » (un par route)
        ├── DashboardPage.tsx
        ├── CountryDetailPage.tsx
        └── NotFoundPage.tsx
```

Le wrapper `src/app/` isole le code applicatif. Le shell technique (`App.tsx`, `main.tsx`, `index.css`) reste à la racine de `src/`.

## Principes directeurs

1. **Une responsabilité par fichier** — un composant = un fichier = un rôle clair.
2. **Séparation smart / dumb** — les pages orchestrent, les composants présentent.
3. **Tout accès aux données passe par `hooks/`** — c'est le point de bascule mock → API REST.
4. **Typage strict** — toutes les structures sont décrites dans `models/`. Aucun `any` dans le code.
5. **Simplicité avant tout** — pas de sous-dossier inutile, pas de pattern qui n'apporte rien à l'échelle du projet.

## Modèles (`app/models/`)

`Olympic.ts` expose deux interfaces :

- `Participation` — une édition des JO pour un pays (`year`, `city`, `medalsCount`, `athleteCount`).
- `Olympic` — un pays avec son tableau de `participations`.

Ces types sont consommés par le hook, les composants et les pages. Toute évolution de la forme des données passe par ce fichier ; TypeScript propage automatiquement les conséquences.

## Hook de données (`app/hooks/useData.ts`)

```ts
useData(): { olympics: Olympic[]; isLoading: boolean; error: string | null }
```

Responsabilités :

- charger les données (aujourd'hui : import JSON local + `setTimeout` de 500 ms pour simuler une latence ; demain : `fetch` d'une API REST) ;
- exposer un état `isLoading` dédié, pour permettre aux pages d'afficher un écran de chargement ;
- exposer un état `error` (`string | null`) déclenché par tout `throw` dans le bloc de chargement (validation du format, et plus tard : échec réseau, parsing, etc.) ;
- nettoyer ses effets (`clearTimeout` au démontage) pour rester robuste face au double-render de `StrictMode` et à un futur arrêt prématuré côté réseau.

**C'est le seul module de l'application qui connaît la source de la donnée.** Quand l'API back-end sera prête, on remplace le corps du hook (l'import JSON par un `fetch`, le retry…) ; le contrat retourné (`olympics` / `isLoading` / `error`) reste inchangé et les pages consommatrices **ne changent pas une ligne**.

> Limite connue : `useData()` étant appelé indépendamment par chaque page, chaque navigation ré-instancie l'état local et rejoue le loader. Pour mutualiser l'état entre toutes les pages, l'évolution naturelle consiste à hisser la logique dans un `DataProvider` (Context API) au-dessus de `<Routes>`. Le hook deviendrait alors un simple `useContext(DataContext)`. Non implémenté à ce stade — l'API publique du hook reste prête pour cette bascule.

## Composants dumb (`app/components/`)

Composants de présentation purs : reçoivent leurs données en props, ne connaissent ni la source ni le routing.

| Composant | Props | Rôle |
|---|---|---|
| `HeaderComponent` | `title: string`, `indicators: { label, value, accentClassName? }[]` | En-tête commun aux pages : affiche le titre + itère sur la liste d'indicateurs en déléguant chaque rendu à `Indicator`. Élimine la duplication titre + bloc indicateurs entre `DashboardPage` et `CountryDetailPage`. |
| `Indicator` | `label`, `value`, `accentClassName?` | Carte d'indicateur unitaire. Rendue par `HeaderComponent` via `.map()`. |
| `Loader` | — | Écran de chargement plein-écran. Partagé par `DashboardPage` et `CountryDetailPage`. |
| `ErrorState` | `message?: string` | Écran d'erreur plein-écran rendu quand `useData` expose un `error`. Affiche un titre clair pour l'utilisateur, une description orientée action, le détail technique en mention secondaire, et deux boutons : « Réessayer » (`window.location.reload`) et « Retour à l'accueil » (`Link to="/"`). `role="alert"` pour la lecture d'écran. |
| `MedalsPieChart` | `olympics: Olympic[]`, `onCountrySelect?: (id: number) => void` | Graphique camembert des médailles par pays. Encapsule l'enregistrement et la configuration Chart.js (Pie + Tooltip + Legend). Émet l'identifiant du pays sélectionné au clic — sans connaître la route à utiliser. |
| `EvolutionLineChart` | `participations: Participation[]` | Graphique courbe de l'évolution des médailles dans le temps. Encapsule la configuration Chart.js (Line + scales + grilles). Trie les participations par année pour rendre l'affichage déterministe. |

Chaque composant de graphique enregistre **uniquement** les modules Chart.js dont il a besoin (plus de bloc `ChartJS.register(...)` global gonflé).

## Pages (`app/pages/`)

Composants orchestrateurs : montés par le router, consomment les hooks, composent les composants dumbs.

| Page | Route | Rôle |
|---|---|---|
| `DashboardPage` | `/` | Dashboard global. Lit `useData()`, gère `isLoading` (→ `Loader`) et `error` (→ `ErrorState`), calcule les indicateurs agrégés (nombre de pays, nombre d'éditions uniques dérivé des données — plus de magic number), affiche le `HeaderComponent` (titre + indicateurs) + `MedalsPieChart`. Branche la navigation via `useNavigate()` en réponse à `onCountrySelect`. |
| `CountryDetailPage` | `/country/:id` | Détail d'un pays. Lit `:id` via `useParams`, retrouve le pays via `useData()`, gère `isLoading` (→ `Loader`), `error` (→ `ErrorState`) et le cas « pays introuvable » (rendu d'un fallback + lien retour), calcule les agrégats du pays, affiche le `HeaderComponent` (nom du pays + indicateurs) + `EvolutionLineChart`. |
| `NotFoundPage` | `*` (catch-all) | Page 404 minimale, lien retour vers l'accueil. |

Une page se reconnaît au schéma :

```tsx
const SomePage: FC = () => {
  const { olympics, isLoading, error } = useData()      // 1. accès aux données via le hook
  if (isLoading) return <Loader />                      // 2. early return loading
  if (error) return <ErrorState message={error} />      // 3. early return erreur
  // 4. dérivations métier (filtrage, agrégats)
  // 5. composition de composants dumb
}
```

## Routing (`src/App.tsx`)

```tsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<DashboardPage />} />
    <Route path="/country/:id" element={<CountryDetailPage />} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
</BrowserRouter>
```

`App.tsx` ne contient **rien d'autre** : pas de données, pas de composants définis localement, pas de logique métier. Toute extension future du routing passe par ce seul fichier.

## Flux des données

```
                       ┌─────────────┐
                       │   App.tsx   │  (router)
                       └──────┬──────┘
                              │
          ┌───────────────────┼────────────────────┐
          ▼                   ▼                    ▼
    DashboardPage      CountryDetailPage      NotFoundPage
       (smart)             (smart)               (dumb)
          │                   │
          ▼                   ▼
         ┌──────────────────────┐
         │   useData (hook)     │
         └──────────┬───────────┘
                    │
                    ▼
           assets/olympics.json
           (futur : fetch API REST)

  DashboardPage     ──► HeaderComponent ──► Indicator (× N)
                    + MedalsPieChart
                              │ onCountrySelect(id)
                              ▼
                    useNavigate('/country/:id')

  CountryDetailPage ──► HeaderComponent ──► Indicator (× N)
                    + EvolutionLineChart

  if isLoading      ──► Loader      (DashboardPage / CountryDetailPage)
  if error          ──► ErrorState  (DashboardPage / CountryDetailPage)
```

Les flèches descendent toujours de smart vers dumb. Aucun composant dumb ne remonte vers `useData` ni vers le router : ils communiquent vers le haut uniquement via leurs callbacks.

## Préparation à l'intégration back-end

L'architecture est conçue pour que la bascule mock → API soit la plus indolore possible :

1. **Format de donnée déjà conforme** — `assets/olympics.json` simule la réponse d'un endpoint REST. Côté UI, on consomme déjà du `Olympic[]`.
2. **`useData` est le seul consommateur direct des données.** Quand l'API est prête, on modifie le corps du hook (`fetch`, sérialisation, gestion d'erreur, retry…) ; les pages et composants restent inchangés.
3. **`isLoading` déjà géré par l'UI** — l'application sait déjà afficher un état de chargement, elle gérera naturellement la latence réseau réelle.
4. **Modèles typés** — quand la spec d'API (OpenAPI / Swagger) sera disponible, on alignera `Olympic.ts` et TypeScript signalera immédiatement toutes les incompatibilités dans les composants consommateurs.
5. **Aucune logique de domaine dans les composants** — filtrage, pagination, tri éventuels s'ajouteront dans le hook sans toucher au reste.

Évolutions futures naturelles :

- Remonter l'état du hook dans un `DataProvider` (Context API) pour partager le chargement entre routes (cf. limite connue dans la section « Hook de données »).
- Migrer vers `react-query` / TanStack Query si le volume de données ou les besoins de cache augmentent.

## Conventions de code

- **Functional components + hooks natifs uniquement** (pas de classe, pas de HOC).
- **`import type`** pour les imports purement typés (cohérent avec `verbatimModuleSyntax: true`).
- **Composants nommés** (`export const X: FC = ...`) — pas d'export `default`, pour faciliter la recherche et le renommage.
- **Tailwind** pour le styling, aucun style inline (sauf si réellement dynamique).
- **Lint zéro warning** (`npm run lint`) et **`tsc -b`** propres comme garde-fous CI.

## Scripts utiles

```bash
npm install        # installe les dépendances
npm run dev        # serveur de développement (http://localhost:5173)
npm run build      # build de production (tsc -b + vite build)
npm run lint       # ESLint, max-warnings 0
npm run preview    # prévisualisation du build de prod
```
