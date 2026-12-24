# Nihongo Tabi 日本語の旅

Mes cours de japonais (niveau N5), résumés pour ne rien oublier. Site installable sur Android, utilisable hors ligne.

- **Cours** : une fiche par leçon (à retenir, grammaire, vocabulaire, kanji, phrases) et une recherche en français, kanji ou kana, même à partir d'une forme conjuguée
- **Verbes** : une base, 19 formes avec leur règle, le tableau de la forme en て, les trois groupes et leurs exceptions, un dessin par verbe
- **Adjectifs** : un dessin chacun, rangés par contraires, avec leurs quatre formes (en い et en な)
- **Repères** : le corps en 3D à faire tourner, les nuances (très, un peu, pas du tout), une horloge à régler et les kana
- **Exercices** : assembler base + terminaison, remettre une phrase en ordre, trouver la particule
- **Cartes** : répétition espacée, 10 nouvelles cartes par jour
- **Réglages** : export et restauration, import de leçons, furigana

## Vie privée

Le dépôt et le site ne contiennent qu'une leçon d'essai originale. Les vrais cours s'importent depuis un fichier et restent sur le téléphone. **Ne jamais ajouter ici de photo de cours, de fichier de leçon ou de sauvegarde** : `.gitignore` et un test l'empêchent.

Police : Plus Jakarta Sans (licence OFL, voir `public/licence-police.txt`), servie par le site lui-même.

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

## Format des leçons

Un fichier JSON décrit par `src/domain/pack.ts` ; `points` contient l'essentiel de la leçon ; `content/demo.tabi.json` sert d'exemple. Les furigana s'écrivent `飲[の]む`. Réimporter un fichier avec le même `id` corrige la leçon sans perdre la progression.
