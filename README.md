# Portail d'événements – CI/CD avec Azure Static Web Apps et GitHub Actions

Portail statique (HTML, CSS, JavaScript) qui liste des événements, avec une chaîne CI/CD :

| Ce qu'on démontre | Comment |
|---|---|
| Une pull request crée une URL de préversion | Le job `build_and_deploy` publie la PR dans un environnement de préversion Azure ; l'URL est commentée automatiquement sur la PR. |
| Un test en échec bloque la publication | `build_and_deploy` a `needs: test` : si `npm test` échoue, le déploiement ne s'exécute pas. La protection de branche empêche aussi la fusion. |
| La fusion d'une version validée déclenche le déploiement | La fusion dans `main` produit un `push` sur `main`, qui relance tests puis déploiement en production. |

## Structure

```
src/                        site publié tel quel (aucune étape de build)
  index.html
  css/style.css
  js/events.js              logique métier (tri, filtres, recherche, validation)
  js/app.js                 affichage dans la page
  data/events.json          les événements (à modifier pour ajouter un événement)
  staticwebapp.config.json  configuration Azure Static Web Apps
tests/                      tests automatisés (runner intégré à Node, aucune dépendance)
.github/workflows/azure-static-web-apps.yml   pipeline CI/CD
```

## En local

Prérequis : Node.js 20 ou plus.

```bash
npm test     # lance les 12 tests
npm start    # sert le site sur http://localhost:3000
```

Ouvrir `index.html` directement (file://) ne fonctionne pas, car le navigateur bloque le chargement de `events.json` : il faut passer par un petit serveur comme `npm start`.

## Mise en place sur Azure

### 1. Pousser le code sur GitHub

Créer un dépôt GitHub (par exemple `portail-evenements`), puis y pousser ce dossier sur la branche `main`.

### 2. Créer la Static Web App (plan Free)

1. Sur le [portail Azure](https://portal.azure.com), chercher **Static Web Apps** puis **Créer**.
2. Renseigner :
   - **Abonnement** : Azure for Students (ou le vôtre).
   - **Groupe de ressources** : en créer un, par exemple `rg-portail-evenements`.
   - **Nom** : `portail-evenements`.
   - **Type de plan** : **Free**.
   - **Source de déploiement** : choisir **Other** (« Autre »).
3. **Vérifier + créer**, puis **Créer**.

Pourquoi « Other » plutôt que « GitHub » : avec « GitHub », Azure ajoute son propre fichier de workflow dans le dépôt, sans job de tests. Avec « Other », on garde notre workflow, où les tests conditionnent le déploiement. *(Si vous avez déjà choisi « GitHub », supprimez le fichier ajouté par Azure dans `.github/workflows/` et gardez `azure-static-web-apps.yml`, en adaptant le nom du secret.)*

### 3. Ajouter le jeton de déploiement dans GitHub

1. Dans Azure, ouvrir la Static Web App, puis **Vue d'ensemble** > **Gérer le jeton de déploiement**, et copier le jeton.
2. Dans GitHub : **Settings** > **Secrets and variables** > **Actions** > **New repository secret**.
   - **Name** : `AZURE_STATIC_WEB_APPS_API_TOKEN`
   - **Secret** : coller le jeton.

Le jeton ne doit jamais être écrit dans le code ni dans le README.

### 4. Bloquer la fusion si les tests échouent (protection de branche)

Dans GitHub : **Settings** > **Branches** > **Add branch protection rule** (ou **Rules** > **Rulesets**) pour `main` :
- cocher **Require a pull request before merging** ;
- cocher **Require status checks to pass before merging** et ajouter le check **Tests** (il apparaît après une première exécution du workflow).

Sans cette règle, le déploiement est quand même bloqué par `needs: test`, mais GitHub laisserait fusionner une PR en échec.

### 5. Premier déploiement

Pousser sur `main` (ou relancer le workflow dans l'onglet **Actions**). L'URL de production s'affiche dans la Vue d'ensemble de la Static Web App et dans les logs du job.

## Scénario de démonstration

1. **Préversion** : créer une branche, modifier `src/data/events.json` (ajouter un événement), ouvrir une PR vers `main`. Après les tests, le bot commente la PR avec une URL du type `https://<nom>-<n°PR>.<région>.azurestaticapps.net`.
2. **Test en échec** : sur une autre branche, retirer le `titre` d'un événement dans `events.json` (ou casser une fonction de `events.js`) et ouvrir une PR. Le job **Tests** échoue, le job de déploiement est marqué *skipped*, aucune préversion n'est créée, et le bouton de fusion est bloqué.
3. **Déploiement** : corriger, laisser les tests passer, fusionner la PR. Le push sur `main` relance les tests puis déploie en production. À la fermeture de la PR, son environnement de préversion est supprimé.

## Limites du plan Free (à vérifier sur la doc Azure, elles peuvent changer)

- 3 environnements de préversion au maximum en même temps : fermer les vieilles PR pour libérer de la place.
- Les PR venant d'un fork n'ont pas de préversion (le secret n'est pas accessible). Travailler avec des branches du même dépôt.
