# LogistikAir — Planificateur de tournées bas-carbone

Outil d'aide au chargement permettant aux régulateurs d'affecter des colis à une flotte de véhicules électriques (Cargo-Bike 150 kg, e-Van 500 kg) en garantissant le respect strict de la charge utile maximale.

## Stack

- Angular 22 — composants autonomes, `@Service()` et `inject()`, signaux (`signal`, `computed`, `input`, `output`), syntaxe de contrôle `@if` / `@for`
- TypeScript en mode strict
- Tests unitaires avec Vitest

## Lancement

```bash
npm install
npm run start                 # http://localhost:4200
npm test -- --watch=false     # exécuter les tests une fois
npm run build                 # générer la version de production dans dist/
```

## Structure

```text
src/app/
├── models/logistics.model.ts             # Types Vehicle / Parcel
├── data/mock-logistics.ts                # Données mockées (2 véhicules, 4 colis)
├── services/fleet-dispatch.service.ts    # Logique métier (@Service, signals)
├── services/fleet-dispatch.service.spec.ts
├── components/vehicle-card/              # Composant enfant VehicleCardComponent
└── app.ts / app.html / app.css           # Composant racine
```

## Règles métier

- **Normalisation au chargement** : tout colis dont le poids est inférieur ou égal à zéro, ou non fini (`NaN`, `Infinity`), est ramené à 1 kg. Un `vehicleId` inconnu est remplacé par `null`.
- **Affectation (`assignParcel`)** : refusée si `charge actuelle + poids du colis > maxPayloadKg` ; le signal `errorMessage` est alors renseigné et affiché dans une alerte `role="alert"`.
- **Indicateurs (`computed`)** : nombre de colis restant à affecter, poids total embarqué.

## Vérifications fonctionnelles

| # | Cas vérifié | Données d'entrée | Action | Résultat attendu | Résultat obtenu |
|---|-----------|------------------|--------|------------------|-----------------|
| 1 | Affectation nominale | PKG-103 (5 kg), Cargo-Bike à 20 / 150 kg | Clic « → Cargo-Bike » | Affectation acceptée, Cargo-Bike 25 / 150 kg, poids total 125 kg, 1 colis restant | ✅ Conforme |
| 2 | Dépassement de poids bloqué | PKG-105 (200 kg), Cargo-Bike (max 150 kg) | Clic « → Cargo-Bike » | Affectation refusée, alerte « Capacité dépassée : charge maximale de 150 kg atteinte sur Cargo-Bike… », charge inchangée | ✅ Conforme |
| 3 | Non-exécution du payload XSS | `recipient: "Client <img src=x onerror=alert('XSS')>"` | Affichage de la liste / de la carte véhicule | Le texte `<img src=x onerror=alert('XSS')>` s'affiche littéralement, aucune image créée, aucune `alert()` exécutée | ✅ Conforme |
| 4 | Poids aberrant normalisé | PKG-104 `weightKg: -10`, `vehicleId: 'unknownvehicle'` | Chargement de l'application | Colis affiché à 1 kg dans « Colis non affectés » | ✅ Conforme |

Les cas 1, 2 et 4 sont aussi couverts par les tests unitaires (`fleet-dispatch.service.spec.ts`).

## Accessibilité

- Boutons natifs `<button type="button">` avec `aria-label` explicite (ex. « Affecter le colis PKG-103 au véhicule Cargo-Bike »).
- Navigation clavier complète (Tab / Entrée / Espace) avec focus visible (`:focus-visible`).
- Message d'erreur annoncé par les lecteurs d'écran (`role="alert"`).
- Barre de charge exposée en `role="progressbar"` avec `aria-valuenow` / `aria-valuemax`.
- Structure de titres hiérarchisée (`h1` → `h2` → `h3`), `lang="fr"`.

## Fonctionnement technique

`FleetDispatchService` centralise l'état de la flotte et des colis. Le décorateur `@Service()` fournit une instance partagée, récupérée dans les composants avec `inject()`.

Les données sont stockées dans des signaux (`signal()`), et les indicateurs sont recalculés avec `computed()`. Le composant de véhicule reçoit ses données avec `input.required()` et transmet les actions de retrait avec `output()`.

Les textes sont affichés par interpolation Angular, qui échappe le HTML. La chaîne de test contenant une balise HTML est donc affichée comme du texte; le projet n'utilise pas `[innerHTML]`.
