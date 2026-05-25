# Notes d'architecture — Analyse du starter code

> Étape 1 — Analyse du code existant et identification des problèmes.
> Aucune modification du code n'a été faite à ce stade : ce document récapitule les observations.

## 1. Contexte

Projet **TéléSport** — page « Historique des Jeux Olympiques » avec :

- une page d'accueil (`Home`) listant des indicateurs globaux + un graphique camembert (Pie) des médailles par pays.
- une page détail (`Country`) avec indicateurs spécifiques + un graphique courbe (Line) de l'évolution des médailles.

Stack : React 19, TypeScript, Vite 7, React Router 6, Tailwind CSS 4, Chart.js + react-chartjs-2.

## 2. État de l'arborescence actuelle

```
src/
├── App.tsx       ← 381 lignes : données, types, composants Home, Country, App, routing
├── main.tsx
└── index.css
```

**Constat principal** : tout le code applicatif (données mockées, composants, routing, logique métier) tient dans un seul fichier `App.tsx`. Aucune séparation par responsabilité, aucune réutilisation possible.

## 3. Problèmes identifiés

> **Légende d'impact :**
> 🔴 **Critique** — bug effectif ou blocage direct pour évoluer (à traiter en priorité).
> 🟠 **Important** — dette structurelle forte, non bloquante immédiatement mais à traiter sur ce projet.
> 🟢 **Mineur** — nettoyage, cosmétique, ou rapidement corrigeable une fois la structure en place.

### 3.1 — 🔴 Structure et organisation des fichiers

- **Mono-fichier** : `App.tsx` regroupe au moins 3 composants (`Home`, `Country`, `App`), les données, la logique métier, la configuration Chart.js, et le routing. Conséquences : difficile à naviguer, à maintenir, à tester, et à faire évoluer en équipe.
- **Nommage incohérent** : `App.tsx` contient surtout des composants qui n'ont rien à voir avec le shell applicatif (`Home`, `Country`). On s'attendrait à ce que `App.tsx` ne contienne que le composant racine + le routing.
- **Aucun dossier dédié** : pas de `components/`, `pages/`, `hooks/`, `models/`, `utils/`. Tout est à plat.
- **Composant `Country` non monté** : la route n'est pas déclarée (`<Routes>` ne contient que `/`), et `Country` est marqué `eslint-disable @typescript-eslint/no-unused-vars`. La page détail est donc **inaccessible**, alors que le texte « Cliquez sur un pays pour voir ses détails » suggère le contraire. Aucun lien de navigation n'a été câblé non plus.

### 3.2 — 🔴 Données codées en dur dans le composant (anti-pattern majeur)

- Le tableau `olympicsData` (~120 lignes) vit **dans `App.tsx`**, au-dessus du composant.
- Conséquences :
  - impossible à remplacer proprement par un appel API plus tard sans réécrire les composants ;
  - la donnée est rechargée à chaque import du fichier ;
  - les composants connaissent directement la « source de vérité », il n'y a aucune couche d'abstraction.
- **Doit être déplacé** dans un module dédié (`models/` pour les types, fichier JSON ou hook `useData` pour la source).

### 3.3 — 🔴 Typage TypeScript inexistant (`any` partout)

Exemples relevés :

```ts
const olympicsData: any = [...]
const [data, setData] = useState<any>(null)
const country: any = olympicsData.find((c: any) => c.id === Number(id))
const calculateTotalMedals = (country: any) => { ... }
data.map((d: any) => ...)
country.participations.reduce((sum: any, p: any) => ...)
```

- TypeScript est utilisé… mais désactivé en pratique. **Aucun bénéfice** du typage statique : pas d'autocomplétion, pas de détection des fautes de frappe (`participations` vs `participation`), pas de garde sur les transformations.
- **À corriger** : créer des interfaces (`Olympic`, `Participation`) dans `src/models/` (ou `src/types/`) et les utiliser partout.

### 3.4 — 🟠 Gestion des effets (`useEffect`) mal placée

Dans `Home` :

```ts
useEffect(() => {
  console.log('Loading data...')
  setTimeout(() => {
    setData(olympicsData)
    console.log('Data loaded:', olympicsData)
  }, 500)
}, [])
```

- Un `useEffect` qui simule un fetch dans un composant de page → mélange UI et data fetching.
- En `StrictMode` (activé dans `main.tsx`), l'effet s'exécute **deux fois en développement**. Ici c'est anodin (idempotent), mais le pattern est fragile pour un vrai appel API.
- Référence : [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect).
- **À déplacer** dans un custom hook `useData()` (ou équivalent), réutilisable et testable indépendamment.

### 3.5 — 🟠 Gestion du chargement et des erreurs absente

- L'état « loading » est **dérivé** : `if (!data) return <div>Chargement...</div>`. C'est fragile : impossible de distinguer « pas encore chargé » de « chargé mais vide » de « erreur de chargement ».
- Pas d'état `isLoading` dédié, pas d'état `error`.
- Aucune gestion d'erreur (try/catch ou `.catch`). En production, un échec d'API casserait silencieusement la page.
- L'UX du « Chargement... » est minimaliste — pas de spinner, pas de squelette.
- Dans `Country`, pas de loading du tout, ni de gestion du « pays introuvable » → `country.participations` plante si `find` retourne `undefined`.

### 3.6 — 🟢 Logique métier dans le composant

Dans `Home` et `Country` :

```ts
const calculateTotalMedals = (country: any) =>
  country.participations.reduce((sum: any, p: any) => sum + p.medalsCount, 0)

const totalAthletes = country.participations.reduce(
  (sum: any, p: any) => sum + p.athleteCount, 0,
)
```

- Calculs identiques répétés dans plusieurs composants → duplication.
- À extraire dans des **fonctions utilitaires pures** (ou des sélecteurs / hooks dérivés), facilement testables.

### 3.7 — 🟠 Composants dupliqués (cartes d'indicateurs)

`Home` affiche 2 cartes (Pays participants, Éditions des JO). `Country` en affiche 3 (Participations, Total médailles, Total athlètes). Toutes ont **exactement la même structure** :

```tsx
<div className="bg-gray-800 p-6 rounded-lg shadow-lg text-center mb-2">
  <h3 className="text-xl font-semibold mb-2">{label}</h3>
  <p className="text-4xl font-bold text-blue-400">{value}</p>
</div>
```

- À extraire dans un composant **`Indicator`** (ou `StatCard`) réutilisable, qui prend `label`, `value`, et éventuellement `color` en props.
- Utiliser `.map()` sur un tableau d'indicateurs pour itérer plutôt que dupliquer le markup.

### 3.8 — 🟢 Configuration Chart.js dans le composant

Les objets `chartData`, `chartOptions`, `evolutionData`, `evolutionOptions` (datasets, couleurs RGB en dur, options de légende, etc.) sont définis **à l'intérieur** des composants. Ils sont recréés à chaque rendu, alourdissent le fichier, et mélangent configuration de librairie tierce et logique UI.

- À encapsuler dans des composants dédiés (`MedalsPieChart`, `EvolutionLineChart`) ou des hooks de préparation de données.

### 3.9 — 🟠 Routing dans `App.tsx`

```tsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<Home />} />
  </Routes>
</BrowserRouter>
```

- Route `/country/:id` **manquante** alors que `Country` est prévu pour.
- Aucune route 404 (catch-all `*`).
- Le routing devrait être isolé (par exemple `src/router.tsx` ou un composant `<AppRouter />`) pour ne pas polluer le composant racine.

### 3.10 — 🟢 `console.log` à supprimer

Présents dans `Home`, `Country`, et `App` :

```ts
console.log('Loading data...')
console.log('Data loaded:', olympicsData)
console.log('Loading country with id:', id)
console.log('Country loaded:', country)
console.log('App rendered')
```

Aucune utilité fonctionnelle, polluent la console, ne devraient jamais arriver en production.

### 3.11 — 🟢 Magic numbers

```ts
const totalGamesEditions = 5
```

Codé en dur dans `Home`. Devrait être dérivé des données (nombre d'éditions uniques across all countries) pour rester cohérent si les données évoluent.

### 3.12 — 🔴 Composant `Country` : bugs latents

- `olympicsData.find((c: any) => c.id === Number(id))` peut retourner `undefined`. Le code accède ensuite directement à `country.participations` → **crash** si l'id n'existe pas.
- Pas de bouton « retour » vers la page d'accueil.
- Pas de cohérence avec `Home` (pas de loading state, pas de useEffect).

### 3.13 — 🟢 Style inline ponctuel

```tsx
<div style={{ height: '400px' }}>
```

Mélange Tailwind + style inline. À uniformiser (utiliser une classe utilitaire `h-[400px]` par exemple).

### 3.14 — 🟠 Séparation smart/dumb absente

`Home` et `Country` font tout :
- récupérer les données ;
- transformer les données ;
- gérer l'état ;
- afficher l'UI.

Il faudrait distinguer :
- des composants **« smart »** (pages) qui consomment les hooks et orchestrent ;
- des composants **« dumb »** (présentation) qui reçoivent des props et n'affichent que de l'UI.

### 3.15 — 🟠 Pas de custom hooks

Toute la logique d'état et d'effets est dans les composants. Aucune mutualisation possible entre `Home` et `Country`, alors qu'ils ont besoin de la même source de données.

### 3.16 — 🟢 README désynchronisé

Le README décrit une `Project Structure` avec `public/`, `tailwind.config.js`, etc. qui **n'existent pas** dans le projet. À mettre à jour ou à supprimer pour ne pas induire en erreur.

## 4. Synthèse priorisée

Vue d'ensemble des 16 problèmes classés par impact, du plus bloquant au plus cosmétique.

### 🔴 Critique (4) — à corriger en priorité

| # | Problème | Impact direct |
|---|---|---|
| 3.1 | Structure mono-fichier | Toute modif touche le même fichier → conflits Git, code injouable en équipe, navigation impossible. Pré-requis pour tout le reste. |
| 3.2 | Données codées en dur dans le composant | Bloque la migration vers une API REST sans réécrire les composants. Anti-pattern fondateur. |
| 3.3 | `any` partout | Désactive TypeScript en pratique : aucune autocomplétion, aucune détection des fautes de frappe ni des incompatibilités sur les transformations. |
| 3.12 | Bug latent dans `Country` | `find` peut retourner `undefined` → crash à l'accès à `.participations`. Bug réel qui se manifesterait dès l'activation de la route. |

### 🟠 Important (6) — dette structurelle à résorber

| # | Problème | Impact |
|---|---|---|
| 3.4 | `useEffect` mal placé dans la page | Mélange UI et data fetching ; fragile en `StrictMode` ; non réutilisable. |
| 3.5 | Loading/error absents | État de chargement dérivé (`!data`), pas de gestion d'erreur. UX cassée silencieusement si l'API échoue. |
| 3.7 | Cartes d'indicateurs dupliquées | 5 copies du même bloc JSX entre `Home` et `Country`. Toute évolution de la carte se répercute manuellement. |
| 3.9 | Routing dans `App.tsx` + route `/country/:id` manquante | Couple shell et routing ; surtout, la page détail est **inaccessible** malgré son existence. |
| 3.14 | Pas de séparation smart/dumb | Pages = fetching + transformation + état + UI. Couplage maximal, testabilité minimale. |
| 3.15 | Pas de custom hooks | Aucune mutualisation possible entre `Home` et `Country` (qui ont pourtant besoin de la même donnée). Corollaire direct de 3.4 et 3.14. |

### 🟢 Mineur (6) — nettoyage, à faire au passage

| # | Problème | Impact |
|---|---|---|
| 3.6 | Logique métier inline (`calculateTotalMedals`, `reduce`…) | Duplication entre composants ; à extraire mais simple. |
| 3.8 | Configuration Chart.js dans le composant | Volume + recréation à chaque rendu, mais comportement correct. |
| 3.10 | `console.log` épars | Bruit en console, jamais en production. Pure suppression. |
| 3.11 | Magic number `totalGamesEditions = 5` | À dériver des données. Une ligne. |
| 3.13 | Style inline `{ height: '400px' }` | Un seul cas, à uniformiser avec Tailwind. |
| 3.16 | README désynchronisé | Documentation seulement, n'affecte pas l'exécution. |

### Ordre de traitement recommandé (et appliqué dans les étapes 3-4)

1. **Poser la structure** (3.1, 3.9) — sans ça, rien d'autre ne peut être proprement extrait.
2. **Typer le domaine** (3.3) — débloque la sécurité de tous les refactors suivants.
3. **Extraire la donnée** (3.2, 3.4, 3.15, 3.5) — naissance de `models/Olympic.ts`, `assets/olympics.json`, et du hook `useData` avec son `isLoading`.
4. **Séparer smart/dumb** (3.14, 3.7, 3.8) — création de `pages/` et `components/`, factorisation de `Indicator`, encapsulation des graphiques.
5. **Corriger les bugs et les magic numbers** (3.12, 3.11, 3.6) — gardes sur `find`, dérivation des indicateurs.
6. **Nettoyer** (3.10, 3.13, 3.16) — suppression des `console.log`, uniformisation du style, mise à jour de la doc.


---

# Étape 2 — Nouvelle architecture proposée

> Cette étape ne modifie pas encore le code. Elle décrit la cible vers laquelle l'étape 3 fera converger le projet.

## 6. Principes directeurs

1. **Une responsabilité par fichier** — un composant = un fichier = un rôle clair.
2. **Séparation smart / dumb** — les pages (smart) consomment les hooks et orchestrent ; les composants de présentation (dumb) ne reçoivent que des props et n'ont aucune connaissance de la source de données.
3. **Toute l'accès aux données passe par `hooks/`** — pour qu'une future API REST se branche en remplaçant uniquement le contenu du hook, sans toucher aux composants consommateurs.
4. **Typage strict** — toutes les structures de données sont décrites dans `models/`. Plus aucun `any`.
5. **Simplicité avant tout** — pas de sous-dossier inutile : la profondeur reste minimale tant qu'elle n'apporte rien.

> **Schéma associé** : `architecture.drawio` à la racine du projet (ouvrable avec [diagrams.net](https://app.diagrams.net) — drag & drop — ou l'extension VS Code « Draw.io Integration »). Il représente visuellement l'arborescence, le flux de données et les dépendances décrits ci-dessous.

## 7. Arborescence cible

```
src/
├── app/
│   ├── components/                  ← composants « dumb » réutilisables
│   │   ├── HeaderComponent.tsx
│   │   ├── Indicator.tsx
│   │   ├── Loader.tsx
│   │   ├── ErrorState.tsx
│   │   ├── MedalsPieChart.tsx
│   │   └── EvolutionLineChart.tsx
│   ├── pages/                       ← composants « smart » (une page = une route)
│   │   ├── DashboardPage.tsx
│   │   ├── CountryDetailPage.tsx
│   │   └── NotFoundPage.tsx
│   ├── hooks/                       ← seul point d'accès aux données
│   │   └── useData.ts
│   └── models/                      ← interfaces TypeScript du domaine
│       └── Olympic.ts
├── assets/
│   └── olympics.json                ← données mockées extraites de App.tsx
├── App.tsx                          ← uniquement le routing
├── main.tsx                         ← point d'entrée React (inchangé)
└── index.css                        ← styles globaux (inchangé)
```

> **Note** : le wrapper `src/app/` regroupe le code applicatif et laisse `App.tsx`, `main.tsx` et `index.css` à la racine de `src/` (rôle de bootstrap). On évite ainsi de mélanger « shell » et « code métier ».

## 8. Cartographie des responsabilités

### 8.1 — `app/models/Olympic.ts`

Décrit la forme des données.

```ts
export interface Participation {
  id: number
  year: number
  city: string
  medalsCount: number
  athleteCount: number
}

export interface Olympic {
  id: number
  name: string
  participations: Participation[]
}
```

→ Importé par `useData`, les pages et les composants graphiques. Élimine tous les `any`.

### 8.2 — `assets/olympics.json`

Contenu actuel de la constante `olympicsData` (dans `App.tsx`), déplacée dans un fichier JSON statique.

→ Simule la réponse d'une future API REST. Lorsque le back-end sera prêt, on remplacera l'import JSON par un `fetch(...)` à l'intérieur de `useData`, **sans toucher aux composants**.

### 8.3 — `app/hooks/useData.ts` (custom hook, **point de bascule API ↔ UI**)

Centralise :

- la récupération des données (`useEffect` + `setTimeout` pour simuler le délai, puis plus tard `fetch`) ;
- l'état `isLoading` dédié (plus de « loading » dérivé de `data === null`) ;
- l'état `error` (déclenché par tout `throw` dans le bloc de chargement — aujourd'hui validation du format, demain : `fetch` qui échoue, JSON malformé, etc.).

Signature implémentée :

```ts
function useData(): {
  olympics: Olympic[]
  isLoading: boolean
  error: string | null
}
```

> Choix de `string | null` plutôt que `Error | null` (initialement envisagé) : les pages consomment directement la valeur dans le rendu (`{error}`) sans avoir à extraire `.message`. Si on veut conserver la stack pour du debug en prod, on inversera le choix le jour où on branche un reporter.

→ Consommé par `DashboardPage` et `CountryDetailPage`. Permet à n'importe quel composant futur d'accéder à la même source sans dupliquer la logique de fetch.

### 8.4 — `app/components/Indicator.tsx` (dumb, réutilisable)

Carte d'indicateur stylisée. Remplace les **5 blocs dupliqués** entre `Home` et `Country`.

```ts
interface IndicatorProps {
  label: string
  value: number | string
  accentClassName?: string  // ex. "text-blue-400", "text-yellow-400"
}
```

→ Rendu par `HeaderComponent` via `.map()` sur la liste d'indicateurs reçue en props.

### 8.4 ter — `app/components/ErrorState.tsx` (dumb, plein-écran)

Écran d'erreur rendu par les pages quand `useData` expose un `error`. La spec (États, p. 6) demande explicitement *« Error : message clair + bouton retour »*. Le composant fournit :

- un titre orienté utilisateur (« Impossible de charger les données ») ;
- une description actionnable (vérifier la connexion, réessayer) ;
- le détail technique en mention secondaire (passé en prop `message`, optionnel — utile au support) ;
- deux actions : **Réessayer** (`window.location.reload()`) et **Retour à l'accueil** (`<Link to="/">`) ;
- `role="alert"` pour la lecture d'écran.

→ Utilisé via un *early return* dans chaque page après le guard `isLoading`. Centralise l'UI d'erreur, évite la duplication entre `DashboardPage` et `CountryDetailPage`.

### 8.4 bis — `app/components/HeaderComponent.tsx` (dumb, réutilisable)

En-tête commun aux deux pages. La spec (UI & composants attendus, p. 6) signale que `Dashboard` et `CountryDetail` partagent la même structure : un titre + une liste d'indicateurs (libellé + valeur). On extrait donc ce motif.

```ts
interface HeaderComponentProps {
  title: string
  indicators: { label: string; value: number | string; accentClassName?: string }[]
}
```

Délègue le rendu de chaque indicateur au composant `Indicator` existant (option « composition »). Élimine la duplication titre + bloc indicateurs entre `DashboardPage` et `CountryDetailPage`.

### 8.5 — `app/components/MedalsPieChart.tsx` (dumb)

Encapsule Chart.js + react-chartjs-2 pour le graphique camembert. Reçoit en props la liste des `Olympic` et construit le `chartData` / `chartOptions` à partir d'elle. Aucun état, aucune logique de récupération.

### 8.6 — `app/components/EvolutionLineChart.tsx` (dumb)

Même principe que `MedalsPieChart`, mais pour le graphique courbe d'une page détail. Reçoit en props la liste des `Participation`.

### 8.7 — `app/pages/DashboardPage.tsx` (smart)

- Appelle `useData()`.
- Affiche un `Loader` pendant `isLoading` puis un `ErrorState` si `error`.
- Calcule les indicateurs globaux (nombre de pays, nombre d'éditions uniques — fini le `totalGamesEditions = 5` codé en dur).
- Compose `HeaderComponent` (titre + indicateurs) + `MedalsPieChart`.

### 8.8 — `app/pages/CountryDetailPage.tsx` (smart)

- Lit `:id` via `useParams`.
- Appelle `useData()`, gère `isLoading` (→ `Loader`) et `error` (→ `ErrorState`), puis dérive le pays correspondant (avec garde sur `undefined`).
- Gère l'état « pays introuvable » (redirection ou message dédié).
- Compose `HeaderComponent` (nom du pays + indicateurs) + `EvolutionLineChart`.

### 8.9 — `app/pages/NotFoundPage.tsx` (dumb)

Page 404 pour la route catch-all (`*`). Améliore la robustesse du routing.

### 8.10 — `App.tsx` (racine, routing uniquement)

```tsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<DashboardPage />} />
    <Route path="/country/:id" element={<CountryDetailPage />} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
</BrowserRouter>
```

→ Plus de composants définis localement, plus de logique métier ici.

## 9. Migration virtuelle : « où va quoi ? »

Mapping ligne-à-ligne entre l'existant et la cible. **Aucun fichier n'est encore déplacé** — c'est l'étape 3 qui exécutera ces mouvements.

| Code source actuel (`App.tsx`) | Destination cible | Transformation |
|---|---|---|
| `olympicsData` (l. 28-144) | `assets/olympics.json` | Extraction en JSON statique ; typage via `Olympic[]` |
| Interfaces implicites (`any`) | `app/models/Olympic.ts` | Création de `Olympic` + `Participation` |
| `useEffect` + `setTimeout` + `useState` de `Home` (l. 149-162) | `app/hooks/useData.ts` | Hook réutilisable avec `isLoading` dédié |
| `calculateTotalMedals` (l. 165-170) | Inline dans `DashboardPage` / `CountryDetailPage` *ou* helper dans le hook | Typage strict |
| Cartes statistiques (l. 233-246, 337-352) | `app/components/Indicator.tsx` (rendu via `HeaderComponent`) | Composant unique + `.map()` exécuté dans le `HeaderComponent` parent |
| Titre de page + bloc d'indicateurs (motif récurrent Home/Country) | `app/components/HeaderComponent.tsx` | En-tête réutilisable : `title` + `indicators[]`, délègue à `Indicator` |
| `chartData` + `chartOptions` + `<Pie>` (l. 180-216, 250) | `app/components/MedalsPieChart.tsx` | Props : `olympics: Olympic[]` |
| `evolutionData` + `evolutionOptions` + `<Line>` (l. 287-329, 356) | `app/components/EvolutionLineChart.tsx` | Props : `participations: Participation[]` |
| Composant `Home` (l. 147-260) | `app/pages/DashboardPage.tsx` | Smart : consomme `useData`, compose les dumbs |
| Composant `Country` (l. 265-366) | `app/pages/CountryDetailPage.tsx` | Smart : ajoute garde « not found », loading cohérent |
| `<BrowserRouter>` + `<Routes>` (l. 369-380) | `App.tsx` (à la racine de `src/`) | Ajoute `/country/:id` + catch-all |
| Tous les `console.log` | — | À supprimer |
| `eslint-disable @typescript-eslint/no-unused-vars` sur `Country` | — | À supprimer (composant désormais utilisé) |

## 10. Patterns React choisis et justification

- **Custom Hook (`useData`)** : isole l'accès aux données. C'est le point névralgique de l'architecture : c'est lui qui basculera du mock vers une vraie API REST. Les composants n'auront strictement aucune ligne à changer le jour où on remplace `import data from '../assets/olympics.json'` par `fetch('/api/olympics')`.
- **Séparation smart / dumb** : seules les pages (`DashboardPage`, `CountryDetailPage`) consomment les hooks. Tous les composants de `components/` sont des fonctions pures `props → JSX` — facilement testables (en isolation, sans avoir à mocker un hook) et facilement réutilisables ailleurs.
- **Functional components + hooks natifs (`useState`, `useEffect`, `useParams`)** : pas de classe, pas de HOC (Higher-Order Component); le code reste idiomatique React 19.
- **Co-localisation des types** : les interfaces vivent dans `models/`. Pour ce projet de taille modeste, un seul fichier `Olympic.ts` suffit ; on évite d'éclater prématurément.

## 11. Préparation à la future intégration back-end

L'architecture est explicitement pensée pour minimiser le coût de bascule :

1. **Données mockées dans `assets/olympics.json`** → demain remplacées par une réponse d'API. Le format JSON est déjà celui d'une API REST.
2. **`useData` est le seul consommateur direct** des données. Quand l'API arrive, on modifie le corps du hook (`fetch`, gestion d'erreur, retry éventuel) et **rien d'autre**.
3. **`isLoading` et `error` déjà exposés** par `useData` → l'UI sait déjà gérer un délai (avec le `setTimeout` actuel), donc elle gérera naturellement une latence réseau.
4. **Modèle `Olympic` typé** → quand la définition d'API sera disponible (ex. OpenAPI / Swagger), il suffira d'aligner ce modèle, et TypeScript signalera immédiatement toutes les incompatibilités dans le code consommateur.
5. **Aucune logique de domaine dans les composants** → la suite (filtrage, pagination, tri côté API) s'ajoute dans le hook sans réécrire l'UI.

## 12. Ce qui est volontairement écarté

- **Pas de Redux / Zustand / Context global** : un seul hook `useData` suffit ; introduire un store global serait de la sur-architecture pour ce périmètre.
- **Pas de `react-query` / SWR** : recommandé sur un vrai projet, mais hors-scope ici (le but est de valider la maîtrise des hooks natifs).
- **Pas de sous-dossier par composant** (style `components/Indicator/index.tsx`) : la quantité de composants ne le justifie pas. On reste sur `components/Indicator.tsx`.
- **Pas de `utils/`** : les rares fonctions pures (calcul de totaux) restent inline dans les pages ou dans le hook tant qu'elles ne sont pas réutilisées partout.

## 13. Schéma de dépendances visé

```
                       ┌─────────────┐
                       │  App.tsx    │  (router)
                       └──────┬──────┘
                              │
          ┌───────────────────┼────────────────────┐
          ▼                   ▼                    ▼
    DashboardPage      CountryDetailPage      NotFoundPage
       (smart)             (smart)               (dumb)
          │                   │
          │                   │   useParams
          ▼                   ▼
         ┌──────────────────────┐
         │   useData (hook)     │
         └──────────┬───────────┘
                    │
                    ▼
           assets/olympics.json
           (futur : fetch API REST)

  DashboardPage     ──► HeaderComponent ──► Indicator (×N)
                    + MedalsPieChart
  CountryDetailPage ──► HeaderComponent ──► Indicator (×N)
                    + EvolutionLineChart

  if isLoading      ──► Loader      (DashboardPage / CountryDetailPage)
  if error          ──► ErrorState  (DashboardPage / CountryDetailPage)
```

Tous les flèches « smart → dumb » descendent : les composants dumbs ne remontent jamais vers la source de données.
