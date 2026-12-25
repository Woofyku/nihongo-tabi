# Mettre Nihongo Tabi sur ton serveur

Le site n'est fait que de fichiers : ni base de données, ni compte. Chaque ami garde sa propre progression dans son téléphone.

L'accès se fait par un **lien d'invitation** qui contient une clé. Sans elle, on ne voit qu'une page vide. Tes leçons viennent d'un cours payant : garde le lien pour tes proches.

Il te faut :

- un VPS sous Debian ou Ubuntu, avec un accès SSH ;
- une adresse, par exemple `nihongo.exemple.fr`, dont l'enregistrement DNS de type A pointe vers l'IP du VPS. HTTPS est obligatoire pour installer le site sur un téléphone et l'utiliser hors ligne, et HTTPS demande une adresse.

Dans les commandes, remplace `nihongo.exemple.fr` et `utilisateur@IP` par les tiens.

## 1. Envoyer les fichiers

Depuis l'ordinateur où se trouve l'archive :

```sh
scp nihongo-tabi-serveur.tar.gz utilisateur@IP:
ssh utilisateur@IP
```

Puis sur le serveur :

```sh
tar -xzf nihongo-tabi-serveur.tar.gz
sudo mkdir -p /srv/nihongo-tabi
sudo cp -r nihongo-tabi/site/. /srv/nihongo-tabi/
```

## 2. Choisir la clé

```sh
CLE=$(openssl rand -hex 12)
SITE=nihongo.exemple.fr
sed -i "s/CHANGE-MOI/$CLE/g; s/nihongo\.exemple\.fr/$SITE/g" nihongo-tabi/Caddyfile nihongo-tabi/nginx.conf
echo "Lien d'invitation : https://$SITE/entrer?cle=$CLE"
```

Garde le lien affiché : c'est celui que tu enverras.

## 3. Servir le site

Regarde d'abord si un serveur web tourne déjà : `sudo ss -tlnp | grep -E ':(80|443) '`

### Rien ne tourne : Caddy

Il obtient et renouvelle le certificat HTTPS tout seul. Sur Debian 12, Ubuntu 24.04 ou plus récent :

```sh
sudo apt update && sudo apt install -y caddy
cat nihongo-tabi/Caddyfile | sudo tee /etc/caddy/Caddyfile > /dev/null
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

### nginx tourne déjà

```sh
sudo cp nihongo-tabi/nginx.conf /etc/nginx/conf.d/nihongo-tabi.conf
sudo nginx -t && sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d nihongo.exemple.fr --redirect
```

### Caddy tourne déjà

Ajoute le contenu de `nihongo-tabi/Caddyfile` à la fin de ton fichier au lieu de le remplacer, puis recharge Caddy.

Si un pare-feu est actif : `sudo ufw allow 80,443/tcp`

## 4. Inviter

Envoie le lien d'invitation. On l'ouvre une fois dans Chrome (Safari sur iPhone), puis menu > Ajouter à l'écran d'accueil. Le site marche ensuite sans connexion.

## Mettre à jour, avec une nouvelle leçon

Refais l'étape 1 avec la nouvelle archive. Les téléphones se mettent à jour à la visite suivante, sans perdre la progression.

## Retirer l'accès

Change la clé dans la configuration, recharge le serveur et envoie le nouveau lien. Un téléphone qui a déjà le site garde sa copie, mais ne reçoit plus les mises à jour.
