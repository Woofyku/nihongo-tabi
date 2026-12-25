# Mettre Hiori sur ton serveur

Le site n'est fait que de fichiers : ni base de données, ni compte. Chaque ami garde sa propre progression dans son téléphone.

L'accès se fait par un **lien d'invitation** qui contient une clé. Sans elle, on ne voit qu'une page qui la demande. Les leçons viennent d'un vrai cours : garde le lien pour tes proches.

Il te faut :

- un VPS sous Debian ou Ubuntu, avec un accès SSH ;
- une adresse, par exemple `hiori.exemple.fr`, dont l'enregistrement DNS de type A pointe vers l'IP du VPS. HTTPS est obligatoire pour installer le site sur un téléphone et l'utiliser hors ligne, et HTTPS demande une adresse.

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

- `docker-proxy` : un conteneur tient déjà les ports. Si c'est un Caddy, suis la partie A.
- Rien : partie B. `nginx` : partie C.

## A. Un Caddy tourne déjà dans Docker

Hiori a son propre conteneur, sans port ouvert, dans le réseau de ce Caddy. `sudo docker ps` donne le nom du conteneur Caddy, et `sudo docker network ls` celui de son réseau.

```sh
SITE=hiori.exemple.fr
CADDY=nom-du-conteneur-caddy
RESEAU=nom-du-reseau

cd ~
tar -xzf hiori-serveur.tar.gz
sudo mkdir -p /srv/hiori
sudo cp -r hiori/. /srv/hiori/
CLE=$(openssl rand -hex 12)
printf 'HIORI_CLE=%s\nHIORI_RESEAU=%s\n' "$CLE" "$RESEAU" | sudo tee /srv/hiori/.env > /dev/null
sudo chmod 600 /srv/hiori/.env
sudo docker compose --project-directory /srv/hiori up -d
```

Ce Caddy doit ensuite connaître la nouvelle adresse. On garde une copie de sa configuration, et on la remet si la nouvelle n'est pas valable :

```sh
CF=$(sudo docker inspect "$CADDY" --format '{{range .Mounts}}{{if eq .Destination "/etc/caddy/Caddyfile"}}{{.Source}}{{end}}{{if eq .Destination "/etc/caddy"}}{{.Source}}/Caddyfile{{end}}{{end}}')
echo "Configuration : $CF"
sudo cp "$CF" ~/Caddyfile.avant-hiori
printf '\n%s {\n\treverse_proxy hiori:80\n}\n' "$SITE" | sudo tee -a "$CF" > /dev/null
if sudo docker exec "$CADDY" caddy validate --config /etc/caddy/Caddyfile && sudo docker exec "$CADDY" caddy reload --config /etc/caddy/Caddyfile
then echo "C'est en ligne : https://$SITE/entrer?cle=$CLE"
else sudo tee "$CF" < ~/Caddyfile.avant-hiori > /dev/null; echo "Rien n'a changé, l'ancienne configuration est remise."
fi
```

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

Une seule des deux lignes `cp`, selon la partie suivie. Les téléphones se mettent à jour à la visite suivante, sans perdre la progression.

## Retirer l'accès

Change la clé et envoie le nouveau lien. Partie A : dans `/srv/hiori/.env`, puis `sudo docker compose --project-directory /srv/hiori up -d`. Parties B et C : dans la configuration, puis recharge le serveur. Un téléphone qui a déjà le site garde sa copie, mais ne reçoit plus les mises à jour.
