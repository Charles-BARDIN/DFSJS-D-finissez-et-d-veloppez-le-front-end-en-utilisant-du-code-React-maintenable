# TéléSport — Historique des Jeux Olympiques

Application web React de visualisation des performances des pays aux Jeux Olympiques.

> Projet OpenClassrooms — *Définissez et développez le front-end en utilisant du code React maintenable* (parcours Lead Developer JavaScript).

## Fonctionnalités

- **Dashboard** (`/`) : indicateurs globaux (pays participants, éditions des JO) et graphique camembert (Chart.js) du total de médailles par pays.
- **Page détail** (`/country/:id`) : indicateurs spécifiques au pays (participations, médailles, athlètes) et graphique courbe de l'évolution des médailles dans le temps.
- **Navigation** : clic sur un segment du camembert → page détail. Lien retour disponible.
- **Fallback 404** sur route inconnue.
- **État de chargement** simulé (500 ms) au boot — prépare la latence d'une vraie API.

## Prérequis

- **Node.js** 22 LTS ou supérieur
- **npm** (livré avec Node.js)

## Installation

```bash
git clone https://github.com/Charles-BARDIN/DFSJS-D-finissez-et-d-veloppez-le-front-end-en-utilisant-du-code-React-maintenable.git
cd DFSJS-D-finissez-et-d-veloppez-le-front-end-en-utilisant-du-code-React-maintenable
npm install
```

## Scripts

| Commande | Effet |
|---|---|
| `npm run dev` | Lance le serveur de développement Vite (par défaut sur [http://localhost:5173](http://localhost:5173)). |
| `npm run build` | Build de production (`tsc -b` + `vite build`). Vérifie le typage strict en plus du bundling. |
| `npm run preview` | Sert localement le bundle de production. |
| `npm run lint` | Lance ESLint en mode strict (`--max-warnings 0`). |

## Stack technique

- **React 19** + React Compiler
- **TypeScript** (`strict: true`, `verbatimModuleSyntax: true`)
- **Vite 7** (dev server + build)
- **React Router 6** (routing client)
- **Tailwind CSS 4** (styling)
- **Chart.js** + **react-chartjs-2** (visualisations)
- **ESLint 9** flat config

## Structure du projet

```
.
├── src/
│   ├── App.tsx                          ← composant racine : routing uniquement
│   ├── main.tsx                         ← createRoot + StrictMode
│   ├── index.css                        ← Tailwind + font
│   ├── assets/
│   │   └── olympics.json                ← données mockées (futur : API REST)
│   └── app/
│       ├── components/                  ← dumb components (props → JSX)
│       │   ├── Indicator.tsx
│       │   ├── Loader.tsx
│       │   ├── MedalsPieChart.tsx
│       │   └── EvolutionLineChart.tsx
│       ├── pages/                       ← smart components (1 par route)
│       │   ├── HomePage.tsx
│       │   ├── CountryPage.tsx
│       │   └── NotFoundPage.tsx
│       ├── hooks/
│       │   └── useData.ts               ← seul point d'accès aux données
│       └── models/
│           └── Olympic.ts               ← interfaces TypeScript du domaine
├── ARCHITECTURE.md                      ← documentation de l'architecture
├── notes-architecture.md                ← analyse du starter code + conception
├── architecture.drawio                  ← schéma visuel (draw.io / diagrams.net)
├── eslint.config.js
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── vite.config.ts
└── index.html
```

Détail des rôles, conventions et flux : voir [`ARCHITECTURE.md`](./ARCHITECTURE.md).
Genèse de l'architecture (analyse du starter code) : voir [`notes-architecture.md`](./notes-architecture.md).
Schéma visuel : ouvrir [`architecture.drawio`](./architecture.drawio) avec [diagrams.net](https://app.diagrams.net) ou l'extension VS Code « Draw.io Integration ».

## Données

L'application consomme aujourd'hui un mock JSON statique (`src/assets/olympics.json`) typé via les interfaces de `src/app/models/Olympic.ts`. Le hook `useData()` est l'unique point de contact entre l'UI et la source de données : quand l'API REST sera disponible, seul ce hook changera (remplacement de l'`import` par un `fetch`), les composants consommateurs restent identiques.

## Limites connues

- **Pas de partage d'état entre routes.** `useData()` étant appelé indépendamment par chaque page, l'état local est ré-instancié à chaque navigation, et l'écran de chargement se rejoue brièvement. L'évolution naturelle est un `DataProvider` (Context API) au-dessus de `<Routes>` ; le hook deviendrait alors un simple `useContext`. Non implémenté à ce stade.
- **Pas de gestion d'erreur réseau.** `useData()` n'expose pas encore d'état `error`. À ajouter quand l'API réelle sera branchée.
- **Pas de tests automatisés.** Tests manuels en local (`npm run dev`) uniquement, conformément au périmètre de l'exercice.
- **UI minimaliste.** Le présent livrable se concentre sur l'architecture ; l'implémentation visuelle complète (responsivité fine, bar chart, maquettes définitives, etc.) n'est pas dans le périmètre de cet exercice.

## Documentation utile

- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Vite Guide](https://vitejs.dev)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [React Router Documentation](https://reactrouter.com)
- [Chart.js Documentation](https://www.chartjs.org/docs/latest/)

## Licence

Projet pédagogique — usage personnel et éducatif.
