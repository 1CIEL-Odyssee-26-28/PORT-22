# PORT 22 — Audit d'Urgence

Escape game web de sensibilisation à la cybersécurité, en français, sans framework ni dépendance externe.

Le joueur incarne un auditeur enfermé dans la salle serveur fictive de NovaLogis. Il a **10 minutes** pour corriger **5 failles**, résoudre **5 énigmes** et déverrouiller la porte blindée.

## Lancer le jeu

- **Le plus simple :** ouvrir `index.html` dans un navigateur récent (Chrome, Edge, Firefox, Safari). Le jeu fonctionne hors ligne avec `file://`.
- **Variante locale :** servir le dossier avec un serveur statique, par exemple `python3 -m http.server 8000`, puis ouvrir `http://localhost:8000`.

Aucune installation, aucun compte et aucune connexion réseau ne sont nécessaires.

## Fichiers du projet

```text
index.html                 Structure des écrans et de la fenêtre modale
css/styles.css             Thème sombre, néons, mise en page responsive et animations
data/game-data.json        SOURCE UNIQUE : failles, énigmes, indices, barème, positions
data/game-data.js          Miroir généré du JSON, utilisé quand on ouvre index.html en file://
js/data.js                 Chargement et validation des données
js/room.js                 Pièce SVG, hotspots, surbrillance, dock mobile, porte
js/puzzles.js              Affichage et vérification des failles et des énigmes
js/score.js                Chrono, score, indices, classement localStorage
js/app.js                  Écrans, déroulement de la partie, récapitulatif de fin
tools/sync-data.mjs        Synchronisation JSON → miroir hors ligne
captures/                  Captures d'écran réelles (ordinateur et mobile)
README.md                  Ce fichier
```

## Modifier les failles et les énigmes

Tout le contenu pédagogique est dans `data/game-data.json` :

- `meta` : titre, durée, pénalité d'une erreur (`wrongPenaltySeconds`), bonus par seconde restante (`timeBonusPerSecond`), clé et taille du classement local.
- `flaws` : les 5 failles. Chaque faille contient son libellé, sa question, 3 options, l'identifiant de la bonne réponse (`answer`), l'explication et la bonne pratique (`practice`), ses points et sa zone cliquable (`hitbox`, en pourcentage de la salle).
- `puzzles` : les 5 énigmes. `access` vaut `pc` (terminal du poste) ou `door` (porte blindée). Les types disponibles sont `text`, `choice` et `email`. Chaque énigme contient sa catégorie (`category`), ses indices payants (`hints`), son explication et son résumé (`takeaway`).
  - `display` est obligatoire pour le type `email` (`kind: "email"`, `account`) et pour un affichage de code (`kind: "code"`, `label`, `value`).
- `accessPoints` : le terminal et la porte (`kind: "pc"` ou `kind: "door"`), avec leur zone cliquable et leur libellé.
- Les identifiants (`id` des failles, énigmes, points d'accès, options et messages) ne contiennent que des lettres, des chiffres, `-` ou `_`, et sont uniques. Les `pin` possibles sont `top-left`, `top-right`, `bottom-left` et `bottom-right`.

Après une modification du JSON :

```bash
node tools/sync-data.mjs
```

Cette commande régénère `data/game-data.js`, le miroir lu par le navigateur quand `index.html` est ouvert directement en `file://` (où `fetch()` est bloqué). Pour vérifier sans écrire :

```bash
node tools/sync-data.mjs --check
```

> `data/game-data.js` est généré : ne le modifie pas à la main. Si le JSON contient une erreur, le jeu affiche un message explicite au chargement. En `http(s)`, le JSON est prioritaire ; un JSON mal formé affiche l'erreur au lieu d'utiliser un miroir éventuellement périmé.

## Règles et barème

| Action | Effet |
| --- | --- |
| Bonne pratique sur une faille | +100 pts |
| Énigme résolue | +150 pts |
| Mauvaise réponse | −15 secondes sur le chrono |
| Indice débloqué | Coût en points indiqué (30 puis 25 pts par défaut) |
| Sortie réussie | Bonus de 1 pt par seconde restante |

- Les indices ne peuvent être achetés qu'avec les points déjà gagnés.
- La porte ne se déverrouille que si les 5 failles sont corrigées **et** les 5 énigmes résolues.
- Une erreur qui fait tomber le chrono à zéro met fin à la partie.
- Le classement local (top 10) et le dernier pseudo sont stockés dans `localStorage`, sur l'appareil uniquement.

## Accessibilité et compatibilité

- Interface utilisable au clavier (`Tab`, `Entrée`, `Échap`) ; la fenêtre modale native `<dialog>` garde le focus.
- Curseur en loupe et surbrillance au survol sur ordinateur ; dock « Points d'inspection » sur mobile et écran tactile.
- Animations désactivées si le système demande de réduire les mouvements (`prefers-reduced-motion`).
- Aucune image externe, aucune police distante, aucune bibliothèque : le jeu reste utilisable hors ligne.

## Captures d'écran

Les images du dossier `captures/` ont été prises dans Chromium 141 en ouvrant directement `index.html` en `file://` :

- Ordinateur (1440 × 900) : `01-accueil-desktop.png`, `02-salle-desktop.png`, `03-salle-survol-desktop.png`, `04-faille-postit.png`, `05-terminal.png`, `06-enigme-binaire.png`, `07-mail-phishing.png`, `08-victoire-desktop.png`, `09-victoire-desktop-complet.png`, `10-echec-desktop.png`.
- Mobile (390 × 844, tactile) : `11-accueil-mobile.png`, `12-salle-mobile.png`, `13-mail-mobile.png`, `14-victoire-mobile.png`.

## Prérequis de développement

Un navigateur récent et, uniquement pour régénérer le miroir de données, Node.js 18 ou plus. Aucun paquet npm n'est requis.
