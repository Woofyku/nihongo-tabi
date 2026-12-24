# Nihongo Tabi

Site PWA (TypeScript, Vite, sans framework) qui résume des cours de japonais N5. L'idée de jeu d'aventure a été abandonnée à la demande de l'utilisateur. Interface et échanges en français.

- `src/domain` : logique pure, écrite en TDD. `src/storage` : IndexedDB. `src/ui` : écrans DOM.
- Direction artistique choisie par l'utilisateur : mélange clair et doux. Accueil centré sur la recherche, pastels et bloc base + terminaison (bleu / lilas), tuiles rondes à grands kanji. Épuré, jamais agressif. Maquettes : claude.ai/artifact/4Ae7S8mmnUYDcqhSCdoTXK
- Organisation (demande forte de l'utilisateur : « trop d'infos devant moi », rester épuré) : trois onglets seulement, Cours, Repères, Réviser ; Réglages en haut à droite. Une nouveauté va dans une leçon ou dans la grille de Repères, jamais dans un nouvel onglet ni sur l'accueil. Le détail est replié avec `fold()` (`src/ui/dom.ts`), qui retient ce qui est ouvert. Un seul lien de retour, dans la barre du haut.
- Leçon (`src/ui/lesson.ts`) : parties Essentiel, Grammaire, Mots, Kanji (`#cours/<fichier>/<leçon>/<partie>`). Exercices par thème : `#exercices/theme/<id>`.
- Kanji (`#kanji`, `src/ui/kanji.ts`) : une fiche par kanji, avec les rubriques de la feuille du cours : lectures ON et KUN, mots, écriture. `strokes` : tracés de KanjiVG (CC BY-SA 3.0, crédités dans Réglages et le README), ajoutés par `private/build.py`. `sheets` : les kanji d'un chapitre, dans l'ordre du cours, même s'ils viennent d'une autre leçon. `label` remplace « Leçon N » (chapitre « Kanji »). `title` sur une réplique ouvre un nouveau dialogue.
- Chaque leçon peut avoir un `emblem` (un kanji) et des `points` (l'essentiel).
- Rubriques facultatives d'une leçon : `kana` (lien vers les tableaux), `dialogue`, `tables` (paires, pays), et par mot `theme` et `card: false` (mot consultable sans carte). Le japonais garde les espaces entre groupes de mots, comme le cours.
- Le cours compte 16 leçons, envoyées une par une. Un seul fichier privé `cours` les réunit : `lessons` `l01` à `l16` et `kanji` (introduction aux kanji), identifiants stables pour garder la progression.
- Version d'essai privée en une page : `PACK=private/cours.tabi.json npx vite build --config vite.apercu.config.ts`.
- Priorités de l'utilisateur : grammaire et vocabulaire, surtout ceux des dernières leçons (plus dures). Les cartes nouvelles et les exercices favorisent donc les leçons récentes. Exercices photographiés et images : facultatifs.
- Furigana sur **tous** les kanji (vérifié par `withoutFurigana` à chaque version d'essai).
- Classificateurs : rubrique `counters` d'une leçon, réunis dans l'écran « Compter » (`#compter` : une vignette chacun, `#compter/<fichier>/<leçon>/<id>` : sa fiche). `scene` : un dessin par classificateur (`COUNTER_SCENES`, `src/ui/tallies.ts`). `things` : ce que l'on compte ainsi, pour l'exercice « quel mot pour compter ? » ; préciser le contenant en français (tasse, bouteille), sinon 本 et 杯 seraient justes tous les deux. Un classificateur vu plus tôt se complète par `COMPTER` dans le fichier Python de la leçon. `also` liste les autres lectures correctes, pour ne pas les compter fausses.
- `quiz` : questions à choix tirées des exercices du cours (`＿＿` pour le trou). `scene` : dessin fourni par `src/ui/scene.ts` (positions, これ/それ/あれ). `numbers` : maximum pour l'exercice de nombres.
- Verbes : `jp` à la forme neutre avec `group`. `polite: true` tant que le cours n'enseigne que ます : le site affiche alors いきます partout. L'écran Verbes s'ouvre sur les formes déjà vues (`form` dans `grammar`).
- Adjectifs (demande forte de l'utilisateur) : `adj` `i` ou `na` (écrit sans な, le site affiche `しずか [な]`), `opposite` (id du contraire, un seul côté suffit), `about` (précision d'un homonyme : 高い prix / taille), `scene` (un dessin par adjectif dans `src/ui/drawings.ts` ; un nouvel adjectif demande un nouveau dessin et son id dans `ADJ_SCENES`). Dessins ambigus : liste `ALIKE` de `src/domain/adjectives.ts`.
- Rōmaji : supprimés de tout le site à la demande de l'utilisateur, y compris dans les règles, les leçons et les dessins (écrire « み devient ん »). Ils servent seulement à la recherche, sans jamais s'afficher (`src/domain/romaji.ts`).
- Écran Verbes : quatre vues, « Conjuguer », « En て » (`#verbes/forme-te`), « En ない » (`#verbes/forme-nai`) et « Groupes » (`#verbes/groupes`). Les exceptions du groupe 2 (い devant ます, 8 dans la liste du cours, plus 足りる vu en leçon 12) sont trouvées par `isException` ; elles valent pour toutes les formes à venir (négation, neutre…).
- Dessins de verbes : `src/ui/actions.ts`, un id par verbe dans `ACTION_SCENES` ; les verbes contraires partagent la même scène. Outils communs (têtes, couleurs, objets) : `src/ui/brush.ts`. `phrase` : le verbe avec sa particule (電車に 乗ります), affichée sous le dessin.
- `clock: true` dans une leçon ouvre l'horloge (`#heure`) et l'exercice de lecture de l'heure (`src/domain/clock.ts`).
- `part` relie un mot au personnage en 3D (`#corps`). Le personnage est calculé dans `src/figure/shape.ts` (volumes fondus, sans bibliothèque) et dessiné en WebGL dans `src/figure/viewer.ts` ; sans WebGL, liste de mots.
- `scales` : échelles de nuance (degré, quantité, fréquence), de la plus forte à la plus faible, `word` absent pour la phrase sans adverbe. Page `#nuances`.
- Tableaux de sons du groupe 1 : `SOUND_ROWS` dans `src/domain/verbs.ts` ; une nouvelle forme de ce type (た, ば…) y ajoute ses lignes et son texte dans `SOUND_TEXT` (`src/ui/verbs.ts`).
- L'écran Réviser, les dessins et la 3D sont des modules chargés à la demande : ne pas les importer depuis le code de démarrage (budget vérifié par `perf.spec.ts`).
- Fin de leçon, partie kanji : lectures, sens, explication du cours dans `note`, mots dans `words`.
- Pages manquantes ou note manuscrite illisible : ignorer, sans redemander.
- Le dépôt est **public** : ne jamais y committer photos, cours transcrits ou sauvegardes. Les leçons privées vont dans `/private` (ignoré par git) et sont remises à l'utilisateur comme fichier à importer.
- Transcription d'un lot de photos : montrer d'abord la transcription avec les doutes, attendre la validation, puis produire le `.tabi.json` et le valider avec `parseFile`. Synthétiser, ne pas recopier le manuel.
- Tout texte de leçon passe par `h()`, `jp()` ou `mixed()`, jamais par du HTML brut.
- Tout bug corrigé ajoute un test de régression. Avant de pousser : `npm run test:all`.
- `@playwright/test` est épinglé sur la version du navigateur préinstallé dans l'environnement cloud.
