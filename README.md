# Hiori ひおり

Mes cours de japonais (niveau N5), résumés pour ne rien oublier. Site installable sur Android, utilisable hors ligne.

Le nom fond 日 (ひ, le jour) dans しおり, le marque-page. Le logo aussi : 日 coupé en ruban (`src/logo.svg`, les icônes s'en tirent avec `node tools/icones.mjs`).

Trois onglets, et le détail se déplie sur demande. La couleur dit où l'on est : chaque groupe de quatre leçons et chaque famille de repères a la sienne, en haut de la page et sur le japonais. Le reste est neutre.

- **Cours** : la recherche (français, kanji ou kana, même à partir d'une forme conjuguée ; le mot cherché vient en premier), la lecture à reprendre, puis toutes les leçons sur un écran, quatre par ligne. Une leçon s'ouvre sur son plan : une tuile par point de grammaire (ce que l'on saura dire, avec son signe), puis les dialogues (ceux du cours, et d'autres écrits pour s'entraîner, signalés comme tels), les mots, les kanji et les tableaux. Chacun a sa page et se coche une fois compris ; le plan montre où reprendre, et une leçon entièrement lue reçoit une fleur はなまる.
- **Repères** : ce qui sert dans toutes les leçons. Grammaire, verbes (une liste classée par groupe et par son, dont on peut cacher une colonne) et leurs formes (une page par forme, avec toutes ses idées : て います pour une action en cours, un état ou une habitude), adjectifs en dessins, kanji (lectures ON et KUN, mots, ordre des traits, zone où les dessiner au doigt), kana (le son et le tracé de chaque signe), classificateurs, heure, calendrier, corps et habits en 3D, fêtes et culture, nuances. « De A à Z » range tous les mots des leçons d'après leur sens en français, avec les lettres au bord de l'écran ; un bouton + les ajoute à « Mes mots », où l'on écrit aussi les siens, qui rejoignent la recherche et les cartes.
- **Réviser** : les cartes du jour (répétition espacée, 10 nouvelles par jour), du japonais au français et dans l'autre sens, une série mélangée ou sur les leçons de son choix, un seul thème, et les points à retravailler : le site retient ce qui est manqué, propose la leçon à relire et une série sur ce seul point.

À deux, le défi pose les mêmes questions au même moment sur deux téléphones : on partage un code ou un lien, et le plus rapide marque double. Il lui faut une connexion et le relais de `deploy/defi`, donc un serveur ; il ne marche pas sur GitHub Pages.

Douze animations se jouent dans la règle ou le repère qu'elles expliquent : on déplace un chat, on fait passer le temps, on transforme un verbe, et la phrase change. La voix japonaise du téléphone lit les mots, les phrases, les dialogues et les kana ; sans elle, les boutons d'écoute disparaissent.

Les réglages, en haut à droite : export et restauration, import de leçons, furigana (tous, sauf ceux des kanji connus, aucun), vitesse de la voix.

Un kanji appris depuis trois leçons perd ses furigana dans les phrases, les dialogues et les exercices. Toucher le mot montre sa lecture, et une erreur à un exercice les fait revenir. Les listes de mots et les fiches les gardent.

## Vie privée

Le dépôt et le site ne contiennent qu'une leçon d'essai originale. Les vrais cours s'importent depuis un fichier et restent sur le téléphone. **Ne jamais ajouter ici de photo de cours, de fichier de leçon ou de sauvegarde** : `.gitignore` et un test l'empêchent.

Trois thèmes au choix dans Réglages : Pastel (celui d'origine), Indigo et Café rétro. Les deux derniers ne sont chargés que par qui les choisit, puis gardés hors ligne.

Polices : Plus Jakarta Sans, Shippori Mincho et Figtree (Indigo), Zen Maru Gothic (Café rétro), toutes sous licence OFL (voir `public/licence-police.txt`) et servies par le site lui-même. `tools/polices.py` les réduit aux signes utiles (`tools/signes.txt`).

Tracés des kanji et des kana : [KanjiVG](https://kanjivg.tagaini.net), © Ulrich Apel, licence [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), coordonnées arrondies au dixième. Ceux de `content/demo.tabi.json` et de `src/domain/kana-strokes.ts` restent sous cette licence.

## Développement

```sh
npm ci
npm run dev        # site en local
npm test           # unitaires, intégration, régression, sécurité
npm run build && npm run test:browser   # fumée, bout en bout, sécurité, régression, performance
npm run test:all   # tout
```

Chaque bug corrigé ajoute un test dans `tests/regression` ou `tests/browser/regression.spec.ts`.

## Mise en ligne

Dans GitHub : Settings > Pages > Source : **GitHub Actions**, puis relancer le workflow (Actions > Tests et mise en ligne > Run workflow). Sur Android, ouvrir le site dans Chrome, puis menu > Ajouter à l'écran d'accueil.

### Sur un serveur, avec les vraies leçons

`tools/serveur.sh` construit le site avec un fichier de leçons privé et prépare une archive dans `/private`. L'accès se fait par un lien d'invitation. Tout est expliqué dans [`deploy/LISEZ-MOI.md`](deploy/LISEZ-MOI.md) (Docker, Caddy ou nginx).

## Format des leçons

Un fichier JSON décrit par `src/domain/pack.ts` ; `goals` contient les points du plan (un but, une phrase modèle, sa traduction, et `sign`, facultatif, le japonais de la tuile) ; `content/demo.tabi.json` sert d'exemple. Les furigana s'écrivent `飲[の]む`. Réimporter un fichier avec le même `id` corrige la leçon sans perdre la progression.
