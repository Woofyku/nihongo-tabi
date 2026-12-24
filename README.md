# Nihongo Tabi 日本語の旅

Mes cours de japonais (niveau N5), résumés pour ne rien oublier. Site installable sur Android, utilisable hors ligne.

Trois onglets, et le détail se déplie sur demande :

- **Cours** : la recherche (français, kanji ou kana, même à partir d'une forme conjuguée), la lecture à reprendre, puis les autres leçons. Une leçon a quatre parties : Essentiel, Grammaire, Mots, Kanji Chaque partie lue se coche ; une leçon entièrement lue reçoit une fleur はなまる.
- **Repères** : ce qui sert dans toutes les leçons. Grammaire, verbes (19 formes, formes en て et en ない, groupes et exceptions), adjectifs en dessins, kanji (lectures ON et KUN, mots, ordre des traits), kana, classificateurs, heure, corps en 3D, nuances
- **Réviser** : les cartes du jour (répétition espacée, 10 nouvelles par jour), une série mélangée, ou un seul thème

Les réglages, en haut à droite : export et restauration, import de leçons, furigana.

## Vie privée

Le dépôt et le site ne contiennent qu'une leçon d'essai originale. Les vrais cours s'importent depuis un fichier et restent sur le téléphone. **Ne jamais ajouter ici de photo de cours, de fichier de leçon ou de sauvegarde** : `.gitignore` et un test l'empêchent.

Police : Plus Jakarta Sans (licence OFL, voir `public/licence-police.txt`), servie par le site lui-même.

Tracés des kanji : [KanjiVG](https://kanjivg.tagaini.net), © Ulrich Apel, licence [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), coordonnées arrondies au dixième. Ceux de `content/demo.tabi.json` restent sous cette licence.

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

Un fichier JSON décrit par `src/domain/pack.ts` ; `goals` contient le résumé (un but, une phrase modèle, sa traduction) ; `content/demo.tabi.json` sert d'exemple. Les furigana s'écrivent `飲[の]む`. Réimporter un fichier avec le même `id` corrige la leçon sans perdre la progression.
