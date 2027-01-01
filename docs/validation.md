# 0.8.0 · Vérifications locales

Windows x64, Chrome sur le même PC, téléphone simulé utilisant l’adresse LAN. Sur 16 balayages au seuil dans tests/studio70.mjs, délai médian de 4,7 ms et maximum de 16 ms entre le mouvement synthétique et la première frame où la nouvelle disposition est observée. Le même élément vidéo de fond reprend après avoir été mis en pause et le même flux WebRTC reste attaché. Ce test ne mesure ni la dalle ni le délai doigt-écran. Le premier lot de pressions après démarrage reste plus lent (p95 de 138,5 ms entre pointerdown synthétique et animation frame, contre 4,4 ms au second passage).

Mire synthétique et serveur OBS simulé, sur 6,5 s en mode automatique, 29,5 i/s à 480 × 270. Essai séparé avec une mire à 60 i/s et plafond 720p60, 53,7 i/s à 640 × 360. Les résultats dépendent du débit, de la caméra et de l’encodeur. La résolution configurée est un plafond souhaité. Tests physiques Wi-Fi, caméra OBS et changement de piste sur un lecteur tiers encore nécessaires.

# 0.7.1 · Régie OBS et Twitch

Sur le même PC, deux pages Chrome reliées par l’adresse LAN, avec une mire animée et un serveur OBS simulé, ont donné 29,7 i/s en WebRTC sur 6,5 secondes à 480 × 270. L’indicateur de la tuile affichait 30 i/s. La reprise du partage après rechargement et la révocation ont été contrôlées. La cadence sur téléphone physique, la caméra virtuelle réelle, le Wi-Fi et le mode JPEG restent à mesurer.

Le test mixer.mjs a validé la connexion anonyme à Twitch et la reconnexion OBS après redémarrage du serveur sur un profil temporaire. Les tests isolés couvrent aussi la lecture d’un message simulé, les crêtes stéréo, le gain, la coupure, la suppression des identifiants et la restauration WinForms depuis les états normal et maximisé.

# 0.7.0 · Mesures sur Windows x64

Comparaison des exécutables Windows autonomes 0.6.9 (97beab2) et 0.7.0, même PC à 16 processeurs logiques, même profil de test. Chrome sans interface, éditeur et contrôleur sur le même PC, un client associé, sans appel Discord. Le contrôleur utilise l’adresse LAN. Le trafic ne traverse donc pas de Wi-Fi physique. Mesures ponctuelles, sans garantie sur un autre appareil.

| Indicateur | 0.6.9 | 0.7.0 |
|---|---:|---:|
| CPU serveur au repos, hors flux et mix virtuel | 5,97 % | 0,26 % |
| Arrêt des sons, requête HTTP p50 / p95 | 1,0 / 1,9 ms | 1,0 / 1,4 ms |
| Retour après fermeture volontaire du WebSocket | 1 318 ms | 311 ms |
| Traitement synchrone d’un appui simulé, p95 | 0,8 ms | 0,4 ms |
| Prochain rappel de rendu, première série p95 | 4,4 ms | 86,6 ms |
| Prochain rappel de rendu, seconde série p95 | 4,3 ms | 4,3 ms |
| Appel Play avec retour p50 / p95 | 0,35 / 0,51 ms | 0,33 / 0,66 ms |
| Première lecture du retour local p50 / p95 | 4,98 / 9,46 ms | 5,68 / 9,62 ms |
| Détection sur CABLE Output p50 / p95 | 107,48 / 114,67 ms | 109,72 / 121,52 ms |

### Interprétation

- Le processus serveur consomme 41,97 ms de CPU par seconde contre 955,02 ms sur environ huit secondes, hors Chrome et WebView2. Le profilage a relevé des lectures répétées du magasin de propriétés Core Audio. Les noms sont désormais mis en cache et la liste des équipements actifs est toujours actualisée. Aucun paquet de synchronisation reçu au repos dans les deux cas.
- 25 requêtes Stop sur une soundboard au repos. Deux séries de 24 événements PointerEvent synthétiques. La première série présente une régression dans Chrome sans interface. La cible de 16 ms au premier toucher reste ouverte. Le rappel requestAnimationFrame précède l’affichage réel. La boucle sans interface a délivré environ 242 rappels/s sur 90 rappels, ce qui ne démontre pas 60 images/s sur téléphone.
- Flux direct avec caméra simulée sur canevas 1280 × 720, serveur OBS de test et vraie liaison WebRTC entre deux pages Chrome. 28,9 images/s sur 6,5 secondes au compteur vidéo. Les captures JPEG restent le mode de secours. Le choix du codec et l’accélération dépendent du navigateur. Pas de validation matérielle OBS, Android ou iOS.
- Même protocole audio qu’en 0.6.6, 20 impulsions après échauffement avec retour activé. La cible de 5 ms sur la commande interne est tenue. Le trajet complet VB-CABLE reste supérieur à 100 ms. Aucun réglage du pilote modifié.

### Reproduction

Compiler avec scripts/build.ps1 et dotnet build tests -c Release. Lancer node tests/studio70.mjs 0.6.9 puis node tests/studio70.mjs pour la comparaison. Les fichiers de configuration et la vidéo de test sont générés dans un dossier temporaire. Ces tests nécessitent Chrome, PowerShell Windows, .NET et une IPv4 privée. L’éditeur utilise le port 18759. Les mesures audio utilisent séparément PICHET_LATENCY=1 et PICHET_TEST_RETURN=1 sur un câble dédié.

Tests réussis sur le schéma, la copie avant migration, les commandes OBS simulées, la révocation, la grille par profil, les raccourcis, le repli des panneaux, les favoris, la conversion du fond vidéo, les diagnostics, le retour audio et les restrictions HTTPS. Les résolutions 360 × 800, 390 × 844, 430 × 932, 800 × 360, 844 × 390, 932 × 430, 1280 × 720 et 1920 × 1080 ont été exercées dans Chrome. Les connexions refusées pendant le redémarrage volontaire du serveur sont attendues.

# 0.6.6 · Retour des sons activé

| Durée en ms | Médiane | p95 | Maximum |
|---|---:|---:|---:|
| Commande 0.6.5 | 13,45 | 15,23 | — |
| Commande 0.6.6 | 0,40 | 0,67 | — |
| Première lecture locale 0.6.6 | 4,94 | 9,47 | 9,53 |
| CABLE Output 0.6.5 | 115,16 | 127,23 | 127,82 |
| CABLE Output 0.6.6 | 110,24 | 115,02 | 120,66 |

Même protocole sur PC Windows, 20 impulsions après échauffement, retour à 15 %, sortie par défaut, micro physique désactivé. Lancer dotnet run --project tests -c Release avec PICHET_LATENCY=1 et PICHET_TEST_RETURN=1 sur un câble silencieux hors appel. Le son est audible localement. Chaque mesure commence avant Player.Play. La première lecture locale correspond au premier bloc lu par le moteur WASAPI et exclut le délai des enceintes. La détection virtuelle inclut la capture WASAPI à 48 kHz. Les mesures excluent le téléphone, le réseau et Discord.

Les 100 ms ne sont pas atteintes sur le câble. Avec 20 ms de tampon demandé en 0.6.6, le p95 du câble était de 130,29 ms. Deux séries avec 10 ms ont donné 123,34 et 115,02 ms. La variabilité interdit de garantir ce gain. Les essais temporaires de VB-CABLE à 3 072 puis 6 144 échantillons ont causé des impulsions manquantes ou une latence supérieure. La valeur initiale de 7 168 a été rétablie avant les mesures 0.6.6. L’application ne modifie aucun réglage du pilote.

# 0.6.5 · Audio et suivi de l’audit

| Temps en ms | 0.6.4 médiane | 0.6.5 médiane | 0.6.4 p95 | 0.6.5 p95 |
|---|---:|---:|---:|---:|
| Durée de l’appel Player.Play | 11,48 | 0,23 | 13,47 | 0,29 |
| Commande à détection sur CABLE Output | 160,32 | 124,65 | 174,42 | 129,93 |

Sur la même machine, 20 impulsions de 973 Hz à 48 kHz après échauffement, fichier préchargé, sans retour local ni micro physique. Temps mesuré jusqu’au premier bloc capturé dépassant le seuil, y compris les tampons du câble et de la capture. Essai isolé par version, sans Wi-Fi ni appel Discord. La cible de 100 ms n’est pas atteinte sur ce trajet. Le tampon retenu est de 20 ms. Avec 10 ms, le premier essai donnait un p95 de 127,86 ms contre 123,73 ms à 20 ms. Les résultats varient selon la charge.

Pour reproduire, réserver VB-CABLE silencieux au test et lancer la suite .NET avec PICHET_LATENCY=1. Les tests émettent de faibles impulsions sur le câble. Fermer tout appel avant la mesure. Lancer séparément la suite courante avec PICHET_TEST_CABLE=1 et PICHET_TEST_WINDOW=1.

### Suivi de la revue

- Chrome sur PC, huit formats, tutoriel au premier affichage, balayage gauche et droite, fermeture et réouverture. Câble, gains indépendants, appairage, révocation, fenêtres réduites et notifications synthétiques contrôlés.
- tests/https.ps1 utilise un certificat temporaire avec IP dans le SAN. Le client vérifie le certificat et le serveur refuse l’administration via le réseau. Aucun certificat ajouté au magasin. Le chemin PFX a été testé, le choix dans le magasin Windows reste à vérifier avec un certificat adapté.
- La variable de compilation PICHET_SIGN_THUMBPRINT active SignTool pour l’application, le MSI, le bundle et Perso. Pas de certificat disponible pour cette publication. Les fichiers ne sont pas signés.
- docs/upgrade-workflow.yml décrit une validation sur machine Windows jetable. Le jeton GitHub actuel ne permet pas de publier des workflows. Ce scénario n’a pas été exécuté.
- À vérifier sur matériel réel : iOS, Android, Discord, veille, reconnexion USB et Wi-Fi congestionné. Le pilote expérimental reste exclu.

# 0.6.4 · Stable

Voir la [revue de version](audit-064.md). Les suites .NET et Chrome passent avec les contrôles du câble, de la fenêtre minimisée et des notifications synthétiques. Les deux installateurs ont été inspectés sans appliquer de mise à niveau sur le PC.

# 0.6.3

Tests locaux avec compte temporaire de navigateur et configuration isolée. Vérification du profil Studio initial, du déplacement vers la case 20, du retour arrière, du sens des curseurs et des deux gains indépendants. Signal de test détecté à 973 Hz via VB-CABLE. Le lanceur personnel contient le setup PICHET DECK et demande le téléchargement du paquet officiel uniquement en absence de VB-CABLE. Une installation physique complète sur PC vierge reste à tester.

# 0.6.2

PICHET_TEST_CABLE=1 active un essai du pont local par signal de 973 Hz sans ouvrir de micro physique. Vérifié sur VB-CABLE stéréo 48 kHz. PICHET_TEST_DRIVER=1 vérifie le mix actif dans Chrome. La suite teste les positions de la bulle et la présence de l’onde. Plein écran observé dans Chrome après appairage. Téléphones réels et Discord à vérifier.

# V0.6 · Préversion

Tests .NET et scénario Chrome sur PC avec données temporaires. Formats 360 × 800, 390 × 844 et 430 × 932 dans les deux orientations, puis 1280 × 720 et 1920 × 1080. Vérification du premier lancement, du retour après redémarrage, du contrôle des icônes PNG et GIF, du refus de lecture anonyme et du statut réel GitHub. Version supérieure simulée pour vérifier les notes, le report et la confirmation sans lancer de programme. La validation du son de test automatisée ne garantit pas son audibilité.

Le script tests/package.ps1 extrait le programme WiX, compare le MSI et son inventaire avec le dossier publié et vérifie le raccourci. Restent à tester sur machine dédiée une installation neuve, la mise à niveau, la désinstallation, le pilote signé et les téléphones physiques.

# V0.5 · Préversion

Le scénario Chrome sur le réseau local de test passe pour les huit tailles de référence et les dix nouveaux widgets. La suite teste les contrôles du chrono sur deux clients, la navigation dans les mois, la mesure HTTP, les refus de configuration depuis le téléphone et les URL générées. Les réponses aux requêtes externes sont simulées dans cette suite. Une capture indépendante avec Open-Meteo en direct montre les valeurs du PC et de la météo pour Paris, avec un navigateur sur le PC. Le délai HTTP n’est pas une mesure Wi-Fi réelle.

Fenêtre WinForms lancée avec WebView2 et dossier temporaire. Les requêtes Windows WM_GETICON pour les deux tailles ont renvoyé le pixel orange #ff6321 du logo. Le profil de test est apparu sur disque. Le test de texte UI Automation fonctionne sur une fenêtre synthétique. Le shell de ce PC n’a pas affiché la bannière d’essai, la détection de vraies notifications reste à valider. Test d’association locale et refus d’arguments fourni, aucun programme utilisateur lancé par le test. YouTube, Twitch et les sites tiers restent à vérifier en conditions réelles sur téléphone.

Le pilote passe les tests du bus, 20 000 transferts et 100 000 intervalles de l’horloge, la compilation x64, InfVerif et Inf2Cat. Il reste non signé et non chargé. Aucune mesure de latence audio du pilote ni conversation Discord validée.

# V0.4 · Préversion

Windows x64, .NET 10 et Chrome avec port de test 18750. Les tests de domaine vérifient le mixage et le gain du retour micro sur des échantillons synthétiques, le schéma, les refus et les données persistées. Test de fenêtre WinForms dédiée ouverte puis réduite et retrait du partage. Observation sur ce PC de valeurs réelles CPU, RAM, GPU et 67 °C sur la première carte NVIDIA.

Playwright a exécuté le parcours QR par lien, autorisation, grille 1 × 1, réorganisation et historique, styles, import et lecture WAV, découpe, mixeur et restauration du volume de session, refus d’accès, choix des capteurs, balayage synthétique, redémarrage, reconnexion, révocation et vérification GitHub. Les six tailles mobiles Essential ne débordent pas (360 × 800, 390 × 844, 430 × 932 et inverses). PC contrôlé en 1280 × 720 et 1920 × 1080. Une requête de pad a pris environ 22 ms en local, sans mesure du délai acoustique.

Pilote compilé, tests PCM et outils WDK passés. Restent à valider le chargement noyau, la signature, Discord, l’écoute réelle au casque, les autres applications réduites et les téléphones physiques. Icône extraite du binaire, emplacement dans le menu des icônes cachées géré par Windows.

# V0.3 · 30 décembre 2026

Publication Windows autonome, tests .NET et scénario Chrome validés. Les contrôles automatisés vérifient le mélange mono vers stéréo avec deux entrées synthétiques, les versions de profils, l’interprétation d’une release future et les commandes refusées. Huit tailles contrôlées sur le profil Essential. Captures supplémentaires de Studio et du mixeur en paysage.

Le scénario Chrome a testé l’aimantation de proximité, la sauvegarde, la reconnexion, l’association et la révocation. Un WAV d’une seconde a été découpé entre 0,100 et 0,565 s. Le test vérifie la durée du nouvel extrait et la conservation des deux fichiers. Six applications détectées. Le volume de la session PichetDeck a été changé puis rétabli. VB-CABLE a été ouvert en mode pads seuls puis arrêté en silence. Vérification du dépôt GitHub privé effectuée sur le PC.

Restent à confirmer sur matériel réel : installation du pilote sur un PC vierge, changement de périphérique pendant une session, capture voix en direct avec les pads dans un appel Discord, bascule des raccourcis en appel, mise à niveau complète vers une release ultérieure et accès Wi-Fi depuis un téléphone physique.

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
