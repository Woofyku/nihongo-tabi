# Mettre Hiori sur ton serveur

Le site n'est fait que de fichiers : ni base de données, ni compte. Seul le défi à deux demande un petit programme de plus, le relais, qui garde les parties en mémoire le temps de les jouer. Chaque ami garde sa propre progression dans son téléphone.

L'accès se fait par un **lien d'invitation** qui contient une clé. Sans elle, on ne voit qu'une page qui la demande. Les leçons viennent d'un vrai cours : garde le lien pour tes proches.

Il te faut :

- un VPS sous Debian ou Ubuntu, avec un accès SSH ;
- une adresse, par exemple `hiori.exemple.fr`, dont l'enregistrement DNS de type A pointe vers l'IP du VPS (inutile avec un tunnel Cloudflare). HTTPS est obligatoire pour installer le site sur un téléphone et l'utiliser hors ligne, et HTTPS demande une adresse.

Dans les commandes, remplace `hiori.exemple.fr` et `utilisateur@IP` par les tiens.

## 1. Envoyer l'archive

Depuis l'ordinateur où elle se trouve :

```sh
scp hiori-serveur.tar.gz utilisateur@IP:
ssh utilisateur@IP
```

Puis, sur le serveur, regarde ce qui reçoit déjà les visites :

```sh
sudo ss -tlnp | grep -E ':(80|443) '
```

- `docker-proxy` : un conteneur tient déjà les ports. Avec un tunnel Cloudflare, suis la partie A.
- Rien : partie B. `nginx` : partie C.

## A. Docker et un tunnel Cloudflare

Hiori a son propre conteneur, et le relais du défi le sien, sans aucun port ouvert. Hiori écoute sur un port que seuls la machine et ses conteneurs peuvent joindre, donc rien ne s'ouvre sur Internet et rien d'autre n'est modifié. Le tunnel y mène.

```sh
SITE=hiori.exemple.fr

cd ~
tar -xzf hiori-serveur.tar.gz
sudo mkdir -p /srv/hiori
sudo cp -r hiori/. /srv/hiori/
PONT=$(sudo docker network inspect bridge --format '{{(index .IPAM.Config 0).Gateway}}')
CLE=$(openssl rand -hex 12)
printf 'HIORI_CLE=%s\nHIORI_ECOUTE=%s:8090\n' "$CLE" "$PONT" | sudo tee /srv/hiori/.env > /dev/null
sudo chmod 600 /srv/hiori/.env
sudo docker compose --project-directory /srv/hiori up -d
echo "Adresse pour Cloudflare : http://$PONT:8090"
echo "Lien d'invitation : https://$SITE/entrer?cle=$CLE"
```

Pour vérifier que le tunnel voit bien Hiori, avec le nom du conteneur `cloudflared` (la réponse attendue est `401 Unauthorized`) :

```sh
sudo docker run --rm --network container:NOM_DU_TUNNEL caddy:2.11.9-alpine wget -O /dev/null http://$PONT:8090/
```

Puis, dans le tableau de bord Cloudflare, ouvre le tunnel et ajoute une route « Published application » : le sous-domaine, le domaine, et l'adresse affichée plus haut comme service HTTP. Cloudflare crée le DNS lui-même : s'il existe déjà un enregistrement à ce nom, supprime-le d'abord.

## B. Rien ne tourne : Caddy

Il obtient et renouvelle le certificat HTTPS tout seul. Sur Debian 12, Ubuntu 24.04 ou plus récent :

```sh
SITE=hiori.exemple.fr
tar -xzf hiori-serveur.tar.gz
sudo mkdir -p /srv/hiori
sudo cp -r hiori/site/. /srv/hiori/
CLE=$(openssl rand -hex 12)
sed -i "s/CHANGE-MOI/$CLE/g; s/hiori\.exemple\.fr/$SITE/g" hiori/Caddyfile
sudo apt update && sudo apt install -y caddy
sudo tee /etc/caddy/Caddyfile < hiori/Caddyfile > /dev/null
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
echo "Lien d'invitation : https://$SITE/entrer?cle=$CLE"
```

## C. nginx tourne déjà

```sh
SITE=hiori.exemple.fr
tar -xzf hiori-serveur.tar.gz
sudo mkdir -p /srv/hiori
sudo cp -r hiori/site/. /srv/hiori/
CLE=$(openssl rand -hex 12)
sed -i "s/CHANGE-MOI/$CLE/g; s/hiori\.exemple\.fr/$SITE/g" hiori/nginx.conf
sudo cp hiori/nginx.conf /etc/nginx/conf.d/hiori.conf
sudo nginx -t && sudo systemctl reload nginx
sudo apt update && sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d $SITE --redirect
echo "Lien d'invitation : https://$SITE/entrer?cle=$CLE"
```

## Le défi à deux, pour les parties B et C

Avec Docker (partie A), il est déjà en place. Sinon, une seule fois :

```sh
sudo apt install -y nodejs
sudo mkdir -p /srv/hiori-defi
sudo cp hiori/defi/relais.mjs /srv/hiori-defi/
sudo cp hiori/defi/hiori-defi.service /etc/systemd/system/
sudo systemctl enable --now hiori-defi
```

Sans lui, tout le reste du site marche ; seul l'écran « Défi à deux » dit qu'il ne peut pas jouer.

## Vérifier

`curl -sI https://hiori.exemple.fr | head -1` doit répondre `401` : le site est en ligne, et fermé à qui n'a pas la clé.

Sans réponse : le DNS n'est peut-être pas à jour, ou un pare-feu bloque les ports 80 et 443.

## Inviter

Envoie le lien d'invitation. On l'ouvre une fois dans Chrome (Safari sur iPhone), puis menu > Ajouter à l'écran d'accueil. Le site marche ensuite sans connexion.

## Mettre à jour, avec une nouvelle leçon

Envoie la nouvelle archive, puis, sur le serveur :

```sh
tar -xzf hiori-serveur.tar.gz
sudo cp -r hiori/site/. /srv/hiori/site/   # partie A
sudo cp -r hiori/site/. /srv/hiori/        # parties B et C
```

Hiori installé avant le défi à deux ? Une fois, à la place de la ligne de la partie A, pour mettre aussi à jour la configuration et lancer le relais (le fichier `.env`, avec la clé, ne change pas) :

```sh
sudo cp -r hiori/. /srv/hiori/
sudo docker compose --project-directory /srv/hiori up -d --force-recreate
```

Une seule des deux lignes `cp`, selon la partie suivie. Les téléphones se mettent à jour à la visite suivante, sans perdre la progression.

## Retirer l'accès

Change la clé et envoie le nouveau lien. Partie A : dans `/srv/hiori/.env`, puis `sudo docker compose --project-directory /srv/hiori up -d`. Parties B et C : dans la configuration, puis recharge le serveur. Un téléphone qui a déjà le site garde sa copie, mais ne reçoit plus les mises à jour.
