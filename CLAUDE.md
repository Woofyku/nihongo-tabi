# Nihongo Tabi

Site PWA (TypeScript, Vite, sans framework) qui résume des cours de japonais N5. L'idée de jeu d'aventure a été abandonnée à la demande de l'utilisateur. Interface et échanges en français.

- `src/domain` : logique pure, écrite en TDD. `src/storage` : IndexedDB. `src/ui` : écrans DOM.
- Direction artistique choisie par l'utilisateur : mélange clair et doux. Accueil centré sur la recherche, pastels et bloc base + terminaison (bleu / lilas), tuiles rondes à grands kanji. Épuré, jamais agressif. Maquettes : claude.ai/artifact/4Ae7S8mmnUYDcqhSCdoTXK
- Chaque leçon peut avoir un `emblem` (un kanji) et des `points` (l'essentiel).
- Le dépôt est **public** : ne jamais y committer photos, cours transcrits ou sauvegardes. Les leçons privées vont dans `/private` (ignoré par git) et sont remises à l'utilisateur comme fichier à importer.
- Transcription d'un lot de photos : montrer d'abord la transcription avec les doutes, attendre la validation, puis produire le `.tabi.json` et le valider avec `parseFile`. Synthétiser, ne pas recopier le manuel.
- Tout texte de leçon passe par `h()`, `jp()` ou `mixed()`, jamais par du HTML brut.
- Tout bug corrigé ajoute un test de régression. Avant de pousser : `npm run test:all`.
- `@playwright/test` est épinglé sur la version du navigateur préinstallé dans l'environnement cloud.
