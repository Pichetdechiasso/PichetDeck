# PICHET DECK

Lire AI_HANDOFF.md et docs/architecture.md. Projet distinct des jeux voisins. Respecter les consignes Graphify du dossier parent. Conserver les ressources locales, les commandes explicitement autorisées et l’administration sur le bouclage. Ne jamais journaliser de code d’appairage.

Le schéma du domaine vit dans src/core et src/web/src/model.ts. Valider chaque nouveau type côté serveur et dans le rendu tactile. Windows et audio sont isolés dans src/windows et src/audio. Conserver TypeScript strict. Formater avec Prettier et dotnet format whitespace.

Quitter l’instance release avant publication. Compiler avec ./scripts/build.ps1 puis valider avec dotnet run --project tests et node tests/smoke.mjs. Mettre à jour le journal et le relais après modification.
