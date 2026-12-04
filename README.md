# LogistikAir — Planificateur de tournées bas-carbone

Outil d'aide au chargement permettant aux régulateurs d'affecter des colis à une flotte de véhicules électriques (Cargo-Bike 150 kg, e-Van 500 kg) en garantissant le respect strict de la charge utile maximale.

> **Transparence** : ce projet a été réalisé avec l'aide de l'assistant IA Claude (Anthropic).

## Stack

- Angular 22 — Standalone Components, `@Service()` + `inject()`, Signals (`signal`, `computed`, `input`, `output`), Control Flow `@if` / `@for`
- TypeScript strict (`strict: true`, 0 `any`, 0 `@ts-ignore`)
- Tests unitaires : `ng test` (Vitest)

## Lancement

```bash
npm install     # installer les dépendances
ng serve        # serveur de dev → http://localhost:4200
ng test         # lancer les tests unitaires
ng build        # build de production (dist/)
```

(Sans Angular CLI global : `npx ng serve`, `npm test`, `npm run build`.)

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

- **Normalisation au chargement** : tout colis avec `weightKg <= 0` ou `NaN` est ramené à 1 kg, sans erreur. Un `vehicleId` inconnu est ramené à `null`.
- **Affectation (`assignParcel`)** : refusée si `charge actuelle + poids du colis > maxPayloadKg` ; le signal `errorMessage` est alors renseigné et affiché dans une alerte `role="alert"`.
- **Indicateurs (`computed`)** : nombre de colis restant à affecter, poids total embarqué.

## Jeu d'essai

| # | Cas testé | Données d'entrée | Action | Résultat attendu | Résultat obtenu |
|---|-----------|------------------|--------|------------------|-----------------|
| 1 | Affectation nominale | PKG-103 (5 kg), Cargo-Bike à 20 / 150 kg | Clic « → Cargo-Bike » | Affectation acceptée, Cargo-Bike 25 / 150 kg, poids total 125 kg, 1 colis restant | ✅ Conforme |
| 2 | Dépassement de poids bloqué | PKG-105 (200 kg), Cargo-Bike (max 150 kg) | Clic « → Cargo-Bike » | Affectation refusée, alerte « Capacité dépassée : charge maximale de 150 kg atteinte sur Cargo-Bike… », charge inchangée | ✅ Conforme |
| 3 | Non-exécution du payload XSS | `recipient: "Client <img src=x onerror=alert('XSS')>"` | Affichage de la liste / de la carte véhicule | Le texte `<img src=x onerror=alert('XSS')>` s'affiche littéralement, aucune image créée, aucune `alert()` exécutée | ✅ Conforme |
| 4 | Poids aberrant normalisé | PKG-104 `weightKg: -10`, `vehicleId: 'unknownvehicle'` | Chargement de l'application | Colis affiché à 1 kg dans « Colis non affectés » | ✅ Conforme |

Les cas 1, 2 et 4 sont aussi couverts par les tests unitaires (`fleet-dispatch.service.spec.ts`).

## Accessibilité (RGAA)

- Boutons natifs `<button type="button">` avec `aria-label` explicite (ex. « Affecter le colis PKG-103 au véhicule Cargo-Bike »).
- Navigation clavier complète (Tab / Entrée / Espace) avec focus visible (`:focus-visible`).
- Message d'erreur annoncé par les lecteurs d'écran (`role="alert"`).
- Barre de charge exposée en `role="progressbar"` avec `aria-valuenow` / `aria-valuemax`.
- Structure de titres hiérarchisée (`h1` → `h2` → `h3`), `lang="fr"`.

## Technical note (English)

The `FleetDispatchService` uses the `@Service()` decorator, so Angular creates one shared instance for the whole app.
Components get it with `inject(FleetDispatchService)`, which is shorter and easier to read than constructor injection.
The state is stored in Signals: `signal()` holds the parcels and the error message, and `computed()` updates the counters automatically when the data changes.
The child component receives its data with `input.required()` and sends the parcel id back to the parent with `output()`, so the data flow is clear and typed.
For security, all texts are displayed with `{{ }}` interpolation: Angular escapes HTML characters, so the XSS payload is shown as plain text and never executed.
We never use `[innerHTML]`, which keeps the application safe by default.
