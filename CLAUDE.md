# Nihongo Tabi

Jeu PWA (TypeScript, Vite, Phaser en rendu Canvas) pour réviser des cours de japonais N5. Interface et échanges en français.

- `src/domain` : logique pure, écrite en TDD. `src/storage` : IndexedDB. `src/game` : carte et Phaser. `src/ui` : écrans DOM.
- Le dépôt est **public** : ne jamais y committer photos, cours transcrits ou sauvegardes. Les leçons privées vont dans `/private` (ignoré par git) et sont remises à l'utilisateur comme fichier à importer.
- Transcription d'un lot de photos : montrer d'abord la transcription avec les doutes, attendre la validation, puis produire le `.tabi.json` et le valider avec `parseFile`. Synthétiser, ne pas recopier le manuel.
- Tout texte de leçon passe par `h()`, `jp()` ou `mixed()`, jamais par du HTML brut.
- Tout bug corrigé ajoute un test de régression. Avant de pousser : `npm run test:all`.
- `@playwright/test` est épinglé sur la version du navigateur préinstallé dans l'environnement cloud.
