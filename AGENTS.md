# PICHET DECK

Lire AI_HANDOFF.md et docs/architecture.md. Projet distinct des jeux voisins. Respecter les consignes Graphify du dossier parent. Conserver les ressources locales, les commandes explicitement autorisées et l’administration sur le bouclage. Ne jamais journaliser de code d’appairage.

Le schéma du domaine vit dans src/core et src/web/src/model.ts. Valider chaque nouveau type côté serveur et dans le rendu tactile. Windows et audio sont isolés dans src/windows et src/audio. Conserver TypeScript strict. Formater avec Prettier et dotnet format whitespace.

Quitter l’instance dist/0.8.0/release avant publication. Compiler avec ./scripts/build.ps1 puis valider avec dotnet run --project tests et node tests/smoke.mjs. Mettre à jour le journal et le relais après modification.

Pilote source sous driver, compilation séparée via ./scripts/driver.ps1. Conserver les notices MS-PL. Ne pas installer de paquet non signé. Pour les tests de capture, PICHET_TEST_WINDOW=1 crée uniquement une fenêtre de test.

Conserver le chemin de lancement synchronisé entre scripts/build.ps1, scripts/run.ps1 et tests/smoke.mjs. Les widgets connectés et les sources sont dans Tools.tsx et Online.tsx. Ne pas publier de chemin de programme ni de notification utilisateur.

Installateur WiX par utilisateur sous installer. Générer avec ./scripts/installer.ps1 et vérifier le paquet embarqué. Ne pas modifier les deux UpgradeCode pendant les mises à jour.

Pour les tests de régie, compiler tests en Release puis lancer node tests/studio70.mjs depuis la racine du dépôt. Le flux de démonstration est synthétique. Conserver la capture de caméra sur autorisation explicite et le contrôle de révocation côté serveur.
