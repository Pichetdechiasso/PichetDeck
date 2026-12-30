# V0.2 · 30 décembre 2026

La suite .NET et le scénario Chrome passent sur la publication Windows x64. La pochette réelle de la session Windows est visible sur les captures portrait, paysage et PC. Les tests exercent les quatre poignées, un déplacement, les deux orientations, annuler et rétablir, la synchronisation des couleurs et du choix d’animation, l’ajout et le retrait d’une image, le refus d’accès anonyme, la persistance et la reconnexion. La dernière mesure HTTP locale isolée était de 19,232 ms. Les tests de navigateur ne remplacent pas un essai Wi-Fi sur téléphone physique.

## Archives V0.1

# Vérifications du 30 décembre 2026

## Automatisé

- Compilation TypeScript stricte, publication .NET 10 Windows autonome. Vite signale des directives « use client » de Lucide ignorées pendant le regroupement côté navigateur.
- Checks valide expiration, non-réutilisation, autorisation, persistance, schéma, refus des commandes inattendues, transport simulé et perte puis retour du micro simulé.
- Deux contextes Chrome isolés sur le PC utilisent le bouclage et l’adresse du réseau. Le test utilise le lien contenu dans le QR. Autorisation, demande illégitime, accès admin refusé, code déjà utilisé, volume invalide, fichier invalide, import WAV, lecture, arrêt, deuxième page, redémarrage, reconnexion, révocation et refus ultérieur vérifiés.
- Captures et contrôle de largeur à 360 × 800, 390 × 844, 430 × 932, 800 × 360, 844 × 390, 932 × 430, 1280 × 720 et 1920 × 1080. Aucun débordement horizontal du document relevé. Aucun défilement vertical sur la grille d’accueil aux six tailles mobiles. Inspection visuelle d’un sous-ensemble portrait, paysage et PC.

## PC réel

Sept sorties énumérées pendant les tests. WAV de test envoyé à WaveOut et progression active observée. Volume Windows passé de 100 à 98 puis revenu à 100. Micro actif coupé puis réactivé. À la dernière exécution après ajout du cache, la réponse HTTP de déclenchement a pris 24,053 ms sur la même machine, mesure isolée. Aucun chronométrage acoustique ou Wi-Fi déductible de ce résultat.

## À confirmer

Scan physique, Chrome Android, Safari iOS, franchissement du pare-feu depuis un autre appareil, réseau instable, session multimédia Windows active, décodage sur chaque format, niveaux acoustiques, changement de sortie physique, HTTPS et performances prolongées restent à tester.
