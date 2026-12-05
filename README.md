# Portail d'événements – CI/CD avec Azure Storage (site web statique) et GitHub Actions

Portail statique (HTML, CSS, JavaScript) qui liste des événements, avec une chaîne CI/CD :

| Ce qu'on démontre | Comment |
|---|---|
| Une pull request crée une URL de préversion | Le job `deploy` publie la PR dans le dossier `pr-<n°>/` du site statique ; l'URL est commentée automatiquement sur la PR. |
| Un test en échec bloque la publication | `deploy` a `needs: test` : si `npm test` échoue, le déploiement ne s'exécute pas. La protection de branche empêche aussi la fusion. |
| La fusion d'une version validée déclenche le déploiement | La fusion dans `main` produit un `push` sur `main`, qui relance tests puis déploiement en production. |

## Structure

```
src/                        site publié tel quel (aucune étape de build)
  index.html
  css/style.css
  js/events.js              logique métier (tri, filtres, recherche, validation)
  js/app.js                 affichage dans la page
  data/events.json          les événements (à modifier pour ajouter un événement)
tests/                      tests automatisés (runner intégré à Node, aucune dépendance)
.github/workflows/ci-cd.yml   pipeline CI/CD
```

## En local

Prérequis : Node.js 20 ou plus.

```bash
npm test     # lance les 12 tests
npm start    # sert le site sur http://localhost:3000
```

Ouvrir `index.html` directement (file://) ne fonctionne pas, car le navigateur bloque le chargement de `events.json` : il faut passer par un petit serveur comme `npm start`.

## Pourquoi Azure Storage et pas Azure Static Web Apps

Le sujet propose Azure Static Web Apps (plan Free). Sur notre abonnement **Azure for Students**, une stratégie imposée par Microsoft (*Allowed resource deployment regions*) refuse la création d'une Static Web App dans toutes les régions proposées. Nous utilisons donc l'option équivalente et gratuite (ou presque) : le **site web statique d'un compte de stockage Azure**, dans une région autorisée (`francecentral`). La chaîne CI/CD reste la même :

| Static Web Apps | Ici (Azure Storage) |
|---|---|
| Environnement de préversion par PR | Dossier `pr-<n°>/` dans le conteneur `$web` |
| Jeton de déploiement | Connexion OIDC GitHub → Azure (aucun secret de mot de passe) |
| Suppression à la fermeture de la PR | Job `close_pull_request` qui supprime `pr-<n°>/` |

## Mise en place sur Azure

Toutes les commandes se lancent dans **Azure Cloud Shell** (Bash) depuis le portail.

### 1. Compte de stockage avec site web statique

```bash
RG=rg-portail-evenements; LOC=francecentral; SA=portailevt$RANDOM
az group create -n $RG -l $LOC
az storage account create -n $SA -g $RG -l $LOC --sku Standard_LRS --kind StorageV2
az storage blob service-properties update --account-name $SA --static-website   --index-document index.html --404-document index.html --auth-mode key
az storage account show -n $SA -g $RG --query primaryEndpoints.web -o tsv   # URL du site
```

### 2. Identité GitHub (OIDC, sans mot de passe)

```bash
REPO=<organisation>/<dépôt>
APP=$(az ad app create --display-name gh-portail-evenements --query appId -o tsv)
az ad sp create --id $APP
az ad app federated-credential create --id $APP --parameters "{\"name\":\"gh-main\",\"issuer\":\"https://token.actions.githubusercontent.com\",\"subject\":\"repo:$REPO:ref:refs/heads/main\",\"audiences\":[\"api://AzureADTokenExchange\"]}"
az ad app federated-credential create --id $APP --parameters "{\"name\":\"gh-pr\",\"issuer\":\"https://token.actions.githubusercontent.com\",\"subject\":\"repo:$REPO:pull_request\",\"audiences\":[\"api://AzureADTokenExchange\"]}"
az role assignment create --assignee $APP --role "Storage Blob Data Contributor"   --scope $(az storage account show -n $SA -g $RG --query id -o tsv)
az role assignment create --assignee $APP --role Reader --scope $(az group show -n $RG --query id -o tsv)
```

### 3. Secrets et variable dans GitHub

**Settings** > **Secrets and variables** > **Actions** :

| Type | Nom | Valeur |
|---|---|---|
| Secret | `AZURE_CLIENT_ID` | `$APP` |
| Secret | `AZURE_TENANT_ID` | `az account show --query tenantId -o tsv` |
| Secret | `AZURE_SUBSCRIPTION_ID` | `az account show --query id -o tsv` |
| Variable | `AZURE_STORAGE_ACCOUNT` | `$SA` |

Aucun mot de passe ni clé n'est stocké : GitHub obtient un jeton temporaire auprès d'Azure à chaque exécution.

### 4. Bloquer la fusion si les tests échouent (protection de branche)

Dans GitHub : **Settings** > **Branches** pour `main` :
- **Require a pull request before merging** ;
- **Require status checks to pass before merging** avec le check **Tests**.

Sans cette règle, le déploiement est quand même bloqué par `needs: test`, mais GitHub laisserait fusionner une PR en échec.

### 5. Premier déploiement

Pousser sur `main` (ou relancer le workflow dans l'onglet **Actions**). L'URL de production s'affiche dans le résumé du job.

## Scénario de démonstration

1. **Préversion** : créer une branche, modifier `src/data/events.json` (ajouter un événement), ouvrir une PR vers `main`. Après les tests, le bot commente la PR avec une URL du type `https://<compte>.z28.web.core.windows.net/pr-<n°PR>/`.
2. **Test en échec** : sur une autre branche, retirer le `titre` d'un événement dans `events.json` (ou casser une fonction de `events.js`) et ouvrir une PR. Le job **Tests** échoue, le job de déploiement est marqué *skipped*, aucune préversion n'est créée, et le bouton de fusion est bloqué.
3. **Déploiement** : corriger, laisser les tests passer, fusionner la PR. Le push sur `main` relance les tests puis déploie en production. À la fermeture de la PR, son dossier de préversion est supprimé.

## Coût et limites

- Stockage LRS de quelques Ko : quelques centimes par mois au plus, pris sur le crédit Azure for Students.
- Pas de HTTPS sur un domaine personnalisé sans Azure CDN/Front Door (l'URL `*.web.core.windows.net` est déjà en HTTPS).
- Les PR venant d'un fork n'ont pas de préversion (pas d'accès aux secrets). Travailler avec des branches du même dépôt.
