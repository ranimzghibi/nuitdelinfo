# Ocean Pulse — Guide du jury (défi CGI : fonctionnalité inspirée du casino)

## 1. Où se trouve la fonctionnalité et comment l'utiliser

**Ocean Quest**, entrée « Quest » de la navigation (icône dés), page `/quest`.

1. Lancer le projet (section 5), ouvrir <http://localhost:3000>, cliquer sur **Sign in** puis sur le compte de démo **Youssef** (mot de passe `oceanpulse`, rempli en un clic).
2. Aller sur **Quest**.
3. **Mission Wheel** : cliquer sur « Spin the wheel » — ou **maintenir** le moyeu pour armer la roue (elle recule, l'orbe se charge) puis relâcher pour la lancer plus fort. La roue accélère, ralentit par friction et s'arrête sur la catégorie tirée par le serveur, l'aiguille rebondissant sur chaque picot ; la caméra plonge vers le segment gagnant et la mission **prend tout l'écran** (« Jackpot! New mission ») : quoi faire, où, les points gagnés et la probabilité du tirage, avec un lien « Go » pour la réaliser.
4. Réaliser la mission dans l'application : elle se valide **automatiquement** quand l'action est vraiment faite (signalement créé, campagne rejointe, fiche produit consultée…) et rapporte ses points.
5. **Mystery Cards** : retourner les 3 cartes de collection du jour (clic ou Entrée). Chacune révèle un fait sourcé, un conseil de sécurité, un indice de badge ou une donnée produit Decathlon.
6. **Ocean Community Jackpot** : barre collective alimentée par les points **validés** de toute la communauté ; chaque palier débloque une fonctionnalité partagée.

## 2. Mécanique casino retenue et valeur apportée

| Mécanique | Détournement | Valeur pour l'utilisateur |
|---|---|---|
| **Roulette** (Mission Wheel) | Chaque tirage tombe sur une mission utile ; les **probabilités sont affichées** et personnalisées | Donne une prochaine action concrète, adaptée à ce que l'utilisateur fait peu ; rend la probabilité visible |
| **Cartes à retourner** (Mystery Cards) | Main de 3 cartes par jour, retournement 3D | Apprentissage court et sourcé (pollution plastique, sécurité, courants d'arrachement) qui débloque des missions « Learning » |
| **Jackpot** (Community Jackpot) | Jackpot **collectif** non monétaire | Motivation coopérative : plus la communauté agit (actions vérifiées), plus elle débloque de fonctionnalités |
| **Jetons** | Points d'engagement et avatars « jetons de casino » | Valorisent les contributions vérifiées par une autre personne |

Garde-fous : **aucun argent, aucune mise, aucun achat de tours, aucune perte de points**. 1 tour gratuit par jour, +1 par action validée (maximum 4). Le tirage est fait côté serveur (`crypto.randomInt`). Les missions ne se valident qu'avec de vraies actions : le navigateur ne peut déclarer que des événements de faible valeur, plafonnés.

## 3. Comment l'IA intervient

| Composant | Méthode | Rôle |
|---|---|---|
| **Cotes personnalisées de la roue** | Algorithme de recommandation (`src/features/ocean-quest/domain/wheel.ts`) | Poids = 1 + 2 / (1 + actions récentes de la catégorie) : les domaines peu explorés ressortent plus. Les probabilités sont montrées. |
| **Quest Oracle** | Modèle Claude (API Anthropic, SDK officiel, modèle `claude-opus-5-5` configurable via `AI_MODEL`), sorties structurées validées par Zod (`src/services/ai/modules/quest-oracle.ts`) | Choisit chaque jour les 3 cartes **dans le deck curé** selon le niveau et les lacunes de l'utilisateur, et rédige l'introduction |
| **Garde-fou** | Validation + règles | L'oracle ne peut choisir que des identifiants du deck, sans doublon, avec une intro sans chiffres ; le contenu des cartes n'est jamais généré |
| **Repli sans IA** | Règles déterministes | Sans clé `ANTHROPIC_API_KEY`, ou en cas de délai, d'erreur ou de refus, la main est composée par règles (carte du domaine le moins exploré + conseil de sécurité + fait). L'interface indique « Hand chosen by the AI Quest Oracle » ou « Hand chosen by rules ». |

L'IA sert aussi ailleurs dans le produit : Campaign Assistant, Challenge Generator, Smart Description (Decathlon) et Ocean Insights. Tous ont un garde-fou qui empêche d'inventer des chiffres, ainsi qu'un repli par règles. Voir `docs/adr/0005-ai-engine.md`.

## 4. Références casino supplémentaires (bonus)

1. **Page 404 thématisée** : « Lost at sea · This card isn't in the deck », avec une carte à jouer « 4 / 4 » (toute URL inconnue, ex. `/oops`).
2. **Easter egg** : le code Konami (↑ ↑ ↓ ↓ ← → ← → B A) sur n'importe quelle page affiche « Royal Flush of the Seas! ».
3. **Mode aléatoire « Feeling lucky »** : boutons sur `/quest` et `/explore`, qui ouvrent au hasard une campagne, une observation, une fiche produit ou un défi.
4. **Avatars thématisés** : avatars en forme de **jetons de casino** (bord pointillé) avec un emblème marin (tortue, poisson, coquillage, crevette, ancre, voilier, vague, soleil), choisis dans *My Profile*.
5. **Sons** : clics de jetons, retournement de carte et carillon de gain, synthétisés en Web Audio (sans fichier audio). Désactivés par défaut, bouton « Sounds » sur `/quest`.
6. **Couleurs de cartes ♠ ♥ ♦ ♣** dans les coins du dos et de la face des Mystery Cards (cartes holographiques numérotées « No. 01 / 03 »).
7. **Ampoules dorées** sur le pourtour de la roue, qui s'allument en chenillard pendant le tour et clignotent ensemble au gain ; **picots** et **aiguille** qui claquent à chaque segment.
8. **« Jackpot! New mission »** : révélation plein écran après chaque tour de roue, avec un **jeton de casino** doré qui affiche les points gagnés.
9. **Icône dés** dans la navigation pour Ocean Quest, et libellé « Shuffling… » pendant le tirage aléatoire.
10. **Jetons de tour** : les tours restants du jour sont affichés sous forme de jetons dorés ; un jeton se retourne et s'éteint à chaque tour joué.

## 5. Lancer le projet

```bash
npm install
npm run dev
# puis ouvrir http://localhost:3000
```

Il faut Node.js ≥ 20.18. Aucune base de données ni clé n'est nécessaire : une base Postgres embarquée (PGlite) est créée dans `.data/` avec des données de démonstration fictives. Comptes de démo : `lina@`, `youssef@`, `amira@`, `marc@`, `ines@`, `sami@oceanpulse.demo`, mot de passe `oceanpulse`.

Pour activer l'IA générative, ajouter `ANTHROPIC_API_KEY=...` dans `.env.local`, puis redémarrer.

Tests : `npm test` (134 tests unitaires et d'intégration) et `npm run build && npm run test:e2e` (parcours navigateur Playwright).
