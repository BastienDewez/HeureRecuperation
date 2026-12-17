# Mise à jour : accès administrateur

## Ce qui change
- Les soldes que voient les agents viennent maintenant de **`data/heures.json`** (plus des 3 fichiers Excel).
- Une nouvelle page **`admin.html`** permet d'encoder, pour chaque agent et chaque mois : occupation, jours ouvrés, jours malade, MIOF, absence injustifiée, heures de récup, heures supp, Calcul 6H et solde fin. Le **solde fin** est calculé automatiquement (solde début − récup + supp + Calcul 6H) ; le **solde début** reprend le solde fin du mois précédent (janvier : solde d'ouverture + maladie 11/10) et peut être remplacé à la main (case dorée, comme les remises à niveau de votre Excel, ex. juin 2025). Le Calcul 6H reste à saisir. Un **total** des jours malade, MIOF et absences injustifiées s'affiche sous le tableau.
- Les jours de maladie, MIOF et absences injustifiées sont **chiffrés** (`data/details.enc.json`) car le dépôt est public. Les agents ne voient que les soldes.

## Installation (une seule fois)
1. Dans le dépôt GitHub, ajoutez/remplacez : `admin.html`, `app.js`, `data/heures.json`.
2. Créez un jeton GitHub : Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → *Only select repositories* (ce dépôt) → permission **Contents : Read and write**. Mettez-lui une date d'expiration.
3. Ouvrez `https://<utilisateur>.github.io/<dépôt>/admin.html`.
4. Première connexion : collez le jeton, choisissez une **phrase secrète longue** (plusieurs mots), confirmez-la et importez `details-initial.json` (dossier « CONFIDENTIEL », à ne jamais déposer sur GitHub). Supprimez ensuite ce fichier de votre ordinateur.
5. Supprimez du dépôt les anciens `data/HeureAdmin.xlsx`, `HeureAudio.xlsx`, `HeureLoisir.xlsx` : ils ne servent plus et contiennent les soldes de tous les agents.

## Utilisation
- Choisir l'agent et l'année, saisir, cocher **Visible** pour les mois que l'agent peut consulter (le solde fin est alors obligatoire), puis **Enregistrer**.
- Les agents voient la mise à jour après 1 à 10 minutes.
- **Importer depuis Excel…** : choisissez vos fichiers `CalculHeure*.xlsx` (un ou plusieurs). Un aperçu liste chaque agent reconnu et le nombre de valeurs modifiées ; les agents inconnus sont décochés. L'option « Rendre visibles les mois jusqu'à » évite de cocher « Visible » mois par mois. Rien n'est supprimé : seules les valeurs lues dans Excel remplacent celles de l'application.
- **Ajouter un agent…** : crée l'agent (nom, secteur, solde d'ouverture facultatif) **et** son accès à l'application (identifiant + code personnel, enregistré sous forme d'empreinte dans `data/agents.json`). Le bouton « Générer » propose un code ; notez-le pour l'agent, il ne pourra pas être relu. Si l'agent existe déjà (par exemple après un import), seuls l'identifiant et le code sont créés.
- **Alertes de solde négatif** : un solde début ou fin négatif apparaît en rouge, une bannière liste les mois concernés, et les agents dont le dernier solde visible est négatif sont marqués ⚠ dans la liste. Un avertissement s'affiche aussi à l'enregistrement si un solde négatif est visible par l'agent.
- **Ouvrir l'année suivante** crée l'année pour tous les agents (solde d'ouverture repris du solde fin de décembre).
- Le jeton et la phrase secrète restent en mémoire : fermer l'onglet ou se déconnecter les efface.

## À savoir
- **Phrase secrète perdue = détails illisibles** (les soldes publics restent). Notez-la en lieu sûr.
- Il n'y a pas encore de bouton pour retirer un agent ni pour changer un code : pour l'instant, modifiez `data/agents.json` à la main (ou créez un nouvel identifiant).
- Importés depuis les fichiers `CalculHeure*.xlsx`. Mois visibles = ceux qui figuraient dans vos récapitulatifs (jusqu'à novembre 2026).

## Accès des responsables aux soldes des autres agents

Droits actuels (fichier `data/acces.json`) :
- Pretto Olivier : son solde + tous les agents
- Denis Gilles, Deroy Vincent : leur solde + les agents de l'Audio
- Becker Dylan, Delforge Jonathan, Inzerilli Nicolo : leur solde + les agents du Loisir

Ces agents voient, après connexion, une liste « Équipe » (filtre par secteur, option « négatifs uniquement »). Un clic sur un nom affiche son solde ; le bouton « ← Mon solde » ramène au sien.

### Mise en service (à faire une seule fois)
1. Déposer dans GitHub : `admin.html`, `app.js`, `index.html`, `data/acces.json` (ne PAS remplacer `data/heures.json`).
2. Vous connecter une fois à `admin.html` : le secteur de chaque agent est ajouté automatiquement à `data/heures.json`. Sans cette étape, les responsables par secteur ne voient que leur propre solde.

### Modifier les droits
Dans `admin.html` : bouton « Droits de consultation… » → choisir l'agent, cocher « Tous les agents » ou un/des secteurs, Enregistrer. « Retirer » supprime le droit.

### Attention
Le dépôt étant public, ces droits ne contrôlent que l'affichage : `data/heures.json` reste lisible par quiconque connaît l'adresse du fichier.

### Équipe personnalisée (groupe d'agents précis)
Dans « Droits de consultation… », sous la liste des secteurs, cochez les agents que la personne peut consulter (champ de filtre pour les retrouver), puis « Ajouter / mettre à jour ». Elle verra son solde + ceux des agents cochés. Peut se combiner avec un secteur. Dans `acces.json` : `"Stourme Pascal": { "agents": ["Leboutte Aurore", "Lambert Karine", "Kaiser Samuel"] }`.

## Congés (solde + report)
Dans l'écran admin, pour chaque agent et chaque année : champs « Solde de congés au 31/12/(année précédente) » et « Report de congés » (saisie : `55 j 3 h 54 min` ou simplement `55 3 54`), puis dans la grille par mois : « Congé : jours », « ½ j matin », « ½ j après-midi ».
- 1 jour entier = 7 h 36 ; ½ j matin = 3 h 50 ; ½ j après-midi = 3 h 46.
- Les congés pris sont retirés du solde ET du report (le report ne descend pas sous 0).
- L'agent voit le solde et le report d'ouverture ainsi que les restants jusqu'au dernier mois « visible ». Le détail des congés pris par mois reste chiffré (non publié).
- À l'ouverture d'une nouvelle année, les champs congés sont vides : à encoder.

## Tableau de bord (admin)
Bouton « Tableau de bord » en haut de l'écran d'encodage. Vue de tous les agents sur une année et une période (du mois / au mois) : jours malade, MIOF, absences injustifiées, congés pris, report et solde de congés restants, récup, supp, Calcul 6H, solde fin. Filtres : année, mois, secteur, agent (recherche), masquer les agents sans donnée, soldes négatifs uniquement. « Affichage » permet aussi un détail mois par mois pour un indicateur. Tri en cliquant sur un titre de colonne, clic sur un nom pour ouvrir l'agent, export CSV (ouvrable dans Excel). Il lit les données enregistrées (pas les modifications non enregistrées).

## Départ d'un agent / réactivation
Dans la fiche de l'agent (écran d'encodage), bouton « Agent parti… » : l'identifiant est retiré de `data/agents.json` (il ne peut plus se connecter), l'agent disparaît de `data/heures.json` (plus visible dans l'application ni chez les responsables) et du tableau de bord. Toutes ses informations restent conservées (chiffrées) : il apparaît dans « Anciens agents » de la liste, et « Inclure les anciens agents » l'affiche dans le tableau de bord. Bouton « Réactiver l'agent » : accès rétabli avec le même identifiant et le même code, et il réapparaît partout.
Note : les soldes passés restent lisibles dans l'historique du dépôt GitHub (public).

## Calcul automatique des congés
- **Dates de naissance** : bouton « Dates de naissance… » (écran d'encodage) → choisir `Agent.xls` (Nom, Prénom, Date de naissance) → vérifier l'aperçu → « Enregistrer ». Elles sont stockées chiffrées, jamais publiées. Ne déposez pas ce fichier sur GitHub. Modifiable aussi dans la fiche de l'agent et à la création d'un agent.
- **Droit annuel** (jours ouvrables, âge au 1er janvier de l'année) : < 45 ans : 27 ; 45–49 : 28 ; 50–54 : 29 ; 55–59 : 30 ; puis 31 à 60 ans, 32 à 61, 33 à 62, 34 à 63, 35 à 64, 36 à 65, 37 à 66 ans et plus. 1 jour = 7 h 36.
- **Report** = solde restant à la fin de l'année précédente (congés pris de janvier à décembre déduits). **Solde** = report + droit annuel de l'année.
- Champs « Solde » et « Report » vides = calcul automatique (valeur affichée en grisé « Auto : … »). Une valeur saisie remplace le calcul.
- **Première année (2026)** : il n'y a pas de congés 2025 dans l'application, encodez le **report** de chaque agent (solde restant fin 2025) ; le solde se calcule seul. Dès 2027, tout est automatique avec « Ouvrir l'année suivante… ».
