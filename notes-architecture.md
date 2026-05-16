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

### 3.1 — Structure et organisation des fichiers

- **Mono-fichier** : `App.tsx` regroupe au moins 3 composants (`Home`, `Country`, `App`), les données, la logique métier, la configuration Chart.js, et le routing. Conséquences : difficile à naviguer, à maintenir, à tester, et à faire évoluer en équipe.
- **Nommage incohérent** : `App.tsx` contient surtout des composants qui n'ont rien à voir avec le shell applicatif (`Home`, `Country`). On s'attendrait à ce que `App.tsx` ne contienne que le composant racine + le routing.
- **Aucun dossier dédié** : pas de `components/`, `pages/`, `hooks/`, `models/`, `utils/`. Tout est à plat.
- **Composant `Country` non monté** : la route n'est pas déclarée (`<Routes>` ne contient que `/`), et `Country` est marqué `eslint-disable @typescript-eslint/no-unused-vars`. La page détail est donc **inaccessible**, alors que le texte « Cliquez sur un pays pour voir ses détails » suggère le contraire. Aucun lien de navigation n'a été câblé non plus.

### 3.2 — Données codées en dur dans le composant (anti-pattern majeur)

- Le tableau `olympicsData` (~120 lignes) vit **dans `App.tsx`**, au-dessus du composant.
- Conséquences :
  - impossible à remplacer proprement par un appel API plus tard sans réécrire les composants ;
  - la donnée est rechargée à chaque import du fichier ;
  - les composants connaissent directement la « source de vérité », il n'y a aucune couche d'abstraction.
- **Doit être déplacé** dans un module dédié (`models/` pour les types, fichier JSON ou hook `useData` pour la source).

### 3.3 — Typage TypeScript inexistant (`any` partout)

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

### 3.4 — Gestion des effets (`useEffect`) mal placée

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

### 3.5 — Gestion du chargement et des erreurs absente

- L'état « loading » est **dérivé** : `if (!data) return <div>Chargement...</div>`. C'est fragile : impossible de distinguer « pas encore chargé » de « chargé mais vide » de « erreur de chargement ».
- Pas d'état `isLoading` dédié, pas d'état `error`.
- Aucune gestion d'erreur (try/catch ou `.catch`). En production, un échec d'API casserait silencieusement la page.
- L'UX du « Chargement... » est minimaliste — pas de spinner, pas de squelette.
- Dans `Country`, pas de loading du tout, ni de gestion du « pays introuvable » → `country.participations` plante si `find` retourne `undefined`.

### 3.6 — Logique métier dans le composant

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

### 3.7 — Composants dupliqués (cartes d'indicateurs)

`Home` affiche 2 cartes (Pays participants, Éditions des JO). `Country` en affiche 3 (Participations, Total médailles, Total athlètes). Toutes ont **exactement la même structure** :

```tsx
<div className="bg-gray-800 p-6 rounded-lg shadow-lg text-center mb-2">
  <h3 className="text-xl font-semibold mb-2">{label}</h3>
  <p className="text-4xl font-bold text-blue-400">{value}</p>
</div>
```

- À extraire dans un composant **`Indicator`** (ou `StatCard`) réutilisable, qui prend `label`, `value`, et éventuellement `color` en props.
- Utiliser `.map()` sur un tableau d'indicateurs pour itérer plutôt que dupliquer le markup.

### 3.8 — Configuration Chart.js dans le composant

Les objets `chartData`, `chartOptions`, `evolutionData`, `evolutionOptions` (datasets, couleurs RGB en dur, options de légende, etc.) sont définis **à l'intérieur** des composants. Ils sont recréés à chaque rendu, alourdissent le fichier, et mélangent configuration de librairie tierce et logique UI.

- À encapsuler dans des composants dédiés (`MedalsPieChart`, `EvolutionLineChart`) ou des hooks de préparation de données.

### 3.9 — Routing dans `App.tsx`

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

### 3.10 — `console.log` à supprimer

Présents dans `Home`, `Country`, et `App` :

```ts
console.log('Loading data...')
console.log('Data loaded:', olympicsData)
console.log('Loading country with id:', id)
console.log('Country loaded:', country)
console.log('App rendered')
```

Aucune utilité fonctionnelle, polluent la console, ne devraient jamais arriver en production.

### 3.11 — Magic numbers

```ts
const totalGamesEditions = 5
```

Codé en dur dans `Home`. Devrait être dérivé des données (nombre d'éditions uniques across all countries) pour rester cohérent si les données évoluent.

### 3.12 — Composant `Country` : bugs latents

- `olympicsData.find((c: any) => c.id === Number(id))` peut retourner `undefined`. Le code accède ensuite directement à `country.participations` → **crash** si l'id n'existe pas.
- Pas de bouton « retour » vers la page d'accueil.
- Pas de cohérence avec `Home` (pas de loading state, pas de useEffect).

### 3.13 — Style inline ponctuel

```tsx
<div style={{ height: '400px' }}>
```

Mélange Tailwind + style inline. À uniformiser (utiliser une classe utilitaire `h-[400px]` par exemple).

### 3.14 — Séparation smart/dumb absente

`Home` et `Country` font tout :
- récupérer les données ;
- transformer les données ;
- gérer l'état ;
- afficher l'UI.

Il faudrait distinguer :
- des composants **« smart »** (pages) qui consomment les hooks et orchestrent ;
- des composants **« dumb »** (présentation) qui reçoivent des props et n'affichent que de l'UI.

### 3.15 — Pas de custom hooks

Toute la logique d'état et d'effets est dans les composants. Aucune mutualisation possible entre `Home` et `Country`, alors qu'ils ont besoin de la même source de données.

### 3.16 — README désynchronisé

Le README décrit une `Project Structure` avec `public/`, `tailwind.config.js`, etc. qui **n'existent pas** dans le projet. À mettre à jour ou à supprimer pour ne pas induire en erreur.

## 4. Synthèse des risques

| Catégorie | Risque |
|---|---|
| **Maintenabilité** | Tout est dans un seul fichier → toute modification touche le même endroit, conflits Git garantis en équipe. |
| **Évolution vers une API** | Données et fetching tellement liés au composant qu'il faudra réécrire les pages quand l'API arrivera. |
| **Robustesse** | Aucune gestion d'erreur, aucune garde sur les données (`country` undefined → crash). |
| **Qualité du code** | `any` partout = TypeScript inutile. `console.log` partout = bruit en prod. |
| **Réutilisabilité** | Cartes d'indicateurs, graphiques, logique de calcul : tout est dupliqué ou inlined. |
| **Accessibilité fonctionnelle** | La page détail n'est pas montée, alors qu'elle est codée. Promesse non tenue côté UX. |

## 5. Pistes de refactorisation à explorer (étape 2)

- Découper `App.tsx` en : `pages/HomePage`, `pages/CountryPage`, `components/Indicator`, `components/MedalsPieChart`, `components/EvolutionLineChart`, `router`.
- Créer `models/Olympic.ts` pour les interfaces TypeScript.
- Externaliser les données dans un fichier (ex. `assets/olympic.json` ou similaire) et la logique d'accès dans `hooks/useData.ts`.
- Ajouter la route `/country/:id` et un état « not found » pour la page détail.
- Supprimer tous les `console.log` et `any`.
- Mutualiser les fonctions de calcul (`calculateTotalMedals`, `totalAthletes`, etc.) dans un util ou un hook dérivé.
