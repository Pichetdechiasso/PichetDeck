# Relais V0.2

Le profil chargé en v1 conserve sa disposition automatique et est enregistré en v2 à la première sauvegarde. Board.tsx calcule les boîtes automatiques puis fige les positions de l’orientation éditée lors du premier déplacement. Coordonnées et taille en pourcentage. Les calques dépendent de l’ordre des pads. Auto réinitialise toute l’orientation. Design.tsx expose les couleurs, images et animations. Les images sont des JPEG privés sous %LOCALAPPDATA%/PichetDeck et les exports JSON n’incluent pas les médias.

La session Windows fournit la pochette. Controls conserve une miniature en mémoire, chargée par /art/{id} avec les mêmes contrôles d’accès que pour les fonds. Les captures GitHub doivent exclure les QR d’appairage et les données de connexion. Le dépôt GitHub Pichetdechiasso/PichetDeck doit rester privé.

Compiler après fermeture de release. Le SDK local est sous ~/.pichet-dotnet. Les tests isolent les données avec PICHET_DATA. La variable PICHET_BINARY du test Chrome peut désigner ../preview/PichetDeck.exe. Couverture et limites dans docs/validation.md. Restent l’essai sur appareil physique, le transport de médias dans les exports, la purge des images inutilisées et la gestion de plusieurs éditeurs concurrents.
