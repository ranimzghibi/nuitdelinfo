# Ocean Pulse — Scénario de démonstration (3 à 5 minutes)

**Préparation (avant le jury)**
1. Arrêter le serveur s'il tourne, puis repartir d'une base propre : `npm run db:reset`.
2. `npm run dev` (ou `npm run build && npm start` pour la version optimisée), puis ouvrir <http://localhost:3000>.
3. Les données de démo sont relatives au moment du seed : la campagne « Sunrise Cleanup at Yasmine » vient d'avoir lieu (environ 20 h avant), et l'invitation « Community Impact Cup » est en attente.

Tous les comptes ont le mot de passe `oceanpulse`. Sur la page de connexion, un clic sur un compte de démo remplit le formulaire.

---

**Scène 1 — L'arrivée (≈ 30 s).** Page d'accueil (première visite : courte intro lumineuse, « Skip intro » possible) : photo de surf en plein jour, mot géant SURF / CONNECT / PROTECT qui passe derrière la lèvre de la vague et le surfeur, menu centré. Au défilement, la vague remplit l'écran, la mousse remonte et révèle la page blanche : chiffres en direct, campagnes en cartes éditoriales, défis, Ocean Quest sur l'eau turquoise, Smart Gear.

**Scène 2 — Créer « Clean Our Beach » (≈ 60 s).** Se connecter en **Lina** → *Campaigns* → **Create a campaign**.
- *Type* : Beach Cleanup → **Next**.
- *Mission* : écrire une idée dans « Ocean Campaign Assistant » puis **Draft it for me**. Le titre, la description, l'objectif et le post de sensibilisation sont remplis et restent modifiables. Renommer en « Clean Our Beach » → **Next**.
- *Place & time* : Yasmine Hammamet Beach, une date à venir (la carte se centre) → **Next** → *Goal* → **Next** → *Cover* : choisir une illustration → **Next**.
- *Safety* : cocher les 4 points du cadre de sécurité → **Next**.
- *Preview* → **Publish campaign**.

**Scène 3 — Inviter son groupe (≈ 20 s).** Depuis la campagne, cliquer sur **Share campaign**. Montrer *Groups* → Hammamet Ocean Guardians : rôles Owner / Organizer / Member et lien d'invitation (régénérable).

**Scène 4 — Un autre groupe rejoint le défi (≈ 20 s).** *Challenges* → **Community Impact Cup** (Sousse Blue Wave a défié Hammamet) → **Accept challenge**. Le classement en direct et le panneau d'impact collectif apparaissent.

**Scène 5 — Participation et résultats (≈ 60 s).**
- Toujours en Lina : *Campaigns* → onglet *Past & results* → **Sunrise Cleanup at Yasmine** → **Manage** → **Attended** pour Youssef et Amira. Leurs points sont validés : la présence est confirmée par une autre personne.
- **Record the campaign results** → sacs, kg estimés, catégorie *Plastic*, commentaire → **Declare results**. Le badge passe à « Declared · awaiting verification ».
- Se déconnecter, se connecter en **Youssef** (organisateur), ouvrir la même page d'impact → **Verify results**. Le badge passe à « Verified by a second organizer » (règle des deux personnes).

**Scène 6 — L'impact collectif se met à jour (≈ 30 s).** *Explore* : Ocean Insights, carte des observations et des campagnes, graphique hebdomadaire (vue tableau disponible), impact **vérifié** et impact **déclaré** affichés séparément, exports CSV anonymisés pour Surfrider. *Challenges* → « Beach Guardians: Hammamet vs Sousse » : le score de Hammamet a augmenté grâce aux présences vérifiées.

**Scène 7 — Ocean Quest (≈ 40 s).** *Quest* : jackpot communautaire, cotes personnalisées de la roue → **maintenir puis relâcher le moyeu** (ou cliquer « Spin ») → la roue freine sur le segment tiré, la caméra plonge, « Jackpot! New mission » prend tout l'écran → « Back to the table » → retourner une Mystery Card (fait sourcé). Bonus : taper le code Konami pour faire apparaître « Royal Flush of the Seas ».

**Scène 8 — Smart Gear (≈ 40 s).** *Smart Gear*.
- Ouvrir les **chaussettes** : badge « Simple product », vue Beginner avec l'essentiel, les tailles et les lots.
- Ouvrir le **vélo gravel** en Beginner : composants masqués, guide des tailles, glossaire.
- Passer en **Expert** : la structure change (tableau de spécifications avec le chemin JSON source de chaque donnée, matrice des tailles extraite des données, toutes les sections composants). La taille XXL est signalée comme non couverte par le guide des tailles plutôt qu'inventée.
- Terminer avec **Compare** : « Not specified in the data » quand une donnée manque.

---

Message de clôture : *« Chaque expérience océan devient une action vérifiée, mesurée et partagée — sans rien inventer. »*
