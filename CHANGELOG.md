# PICHET DECK 0.8.0 · Industrial Premium

- Mixeurs Windows et OBS unifiés. Les segments indiquent le signal, le trait blanc retient la crête une seconde et le curseur règle le gain. Les pistes peuvent être renommées, épinglées, masquées et déplacées.
- Vumètres sur les applications, le volume principal, le microphone, les retours actifs et la soundboard. Les niveaux de la soundboard correspondent au maximum des voix actives.
- Changement de page au seuil du geste. Conservation des tableaux du profil, pause des vidéos hors écran, apparition aléatoire sur 180 ms et points de navigation temporaires. Une succession rapide de gestes interrompt les effets.
- Style global, réglages par touche, onde tactile réglable, indicateurs actifs et progression lumineuse des pads. Le lecteur affiche la position et autorise le déplacement lorsque Windows le permet.
- Mesures en direct dans les options du téléphone. Choix de la qualité du flux OBS sur le PC, adaptation par appareil et mode 60 i/s expérimental.

[Notes de publication et installateurs Windows x64](https://github.com/Pichetdechiasso/PichetDeck/releases/tag/v0.8.0) · [Captures des quatre tableaux](docs/tableaux80.png)

# PICHET DECK 0.7.1 · Twitch et régie OBS

- Chat Twitch sombre en lecture seule avec reconnexion et lien pour écrire sur Twitch.
- Nouveau Mixeur OBS par source avec volume, coupure, vumètre et crête en dBFS.
- Retour OBS avec cadence mesurée, priorité à la fluidité en vidéo et captures JPEG plus fréquentes. Commandes compactes sur téléphone.
- Reconnexion automatique à OBS au démarrage. Après mise à jour, connectez OBS une fois. Windows protège les identifiants pour votre compte. Déconnecter les efface.
- Réduire masque la fenêtre. Un double-clic sur l’icône dans la zone de notification la restaure.

Pour viser 30 i/s, activez la caméra virtuelle dans OBS, puis choisissez **Paramètres → Général → OBS Studio → Partager la caméra OBS**. Cochez la reprise du partage pour les prochains lancements. Le mode JPEG de secours reste limité à environ 12 i/s au mieux. La cadence dépend du matériel et du réseau.

Quittez la version en cours via la zone de notification avant une installation manuelle. L’installateur Perso propose le téléchargement officiel de VB-CABLE si nécessaire. L’installateur standard est utilisé pour les mises à jour intégrées. Les deux exécutables Windows x64 sont non signés.

# 0.7.0 · Studio

### Éditeur Industrial Pro

- Déplacez, redimensionnez ou repliez la bibliothèque et l’inspecteur. Les panneaux s’alignent près des bords et retrouvent leur position à la prochaine ouverture sur ce PC.
- Personnalisez chaque profil avec 3 à 8 colonnes et 2 à 6 lignes. Les anciens profils gardent leur grille 5 × 4.
- Sélectionnez plusieurs widgets avec Ctrl + clic. Utilisez Ctrl+C, Ctrl+V, Ctrl+D, Ctrl+Z et Ctrl+Y pour copier, coller, dupliquer, annuler et rétablir.
- Ajoutez vos widgets favoris à la bibliothèque et enregistrez des styles réutilisables. Opacité, bordure, arrondi et ombre sont réglables.

### Vidéo et performances

Le retour OBS propose un flux WebRTC local sans son depuis la caméra virtuelle OBS, jusqu’à 720p et 30 i/s selon le matériel et le réseau. Les captures JPEG restent disponibles en secours. Les fonds vidéo disposent d’une conversion locale facultative.

La synchronisation sépare les données audio, les médias, les capteurs et OBS. Le serveur réutilise les noms de périphériques Windows et surveille les branchements. Les diagnostics sont accessibles dans Paramètres → Avancé.

Une copie de deck.json est créée avant migration. Les installateurs Windows x64 sont non signés. La version Perso propose le téléchargement officiel de VB-CABLE si nécessaire.

# 0.6.9 · OBS Studio et transitions

Dans Paramètres → Général → OBS Studio, connectez le serveur WebSocket local d’OBS. Ajoutez les widgets depuis Médias et chat.

- OBS Studio commande la scène, le direct, l’enregistrement, la pause, la caméra virtuelle et la sauvegarde du replay actif.
- Retour OBS affiche la scène Programme en images successives, sans son, avec indicateurs de direct et d’enregistrement. L’aperçu est accessible aux appareils associés lorsque le widget figure dans le profil actif.
- Le changement de page suit le sens du balayage pendant 180 ms et respecte la réduction des animations.

Le mot de passe OBS reste en mémoire pour la session. Version Windows x64 publiée sans tests. Installateurs non signés. L’installateur Perso propose le téléchargement officiel de VB-CABLE si nécessaire.

## Intégration initiale · OBS Studio et transitions

Widget OBS Studio dans Médias et chat. Connexion WebSocket locale volontaire dans Paramètres → Général. Transition directionnelle de 180 ms avec respect de la réduction des animations.

# 0.6.8 · Opacité des widgets

Dans **Fond de page**, réglez **Opacité du fond des widgets** de 0 à 100 % sans atténuer les textes et icônes. Réglage enregistré par page. Version sans tests.

# 0.6.7 · Fonds vidéo

Import MP4 et WebM par page, lecture muette en boucle, voile ajustable et accès authentifié avec requêtes partielles. Version publiée sans tests.

# 0.6.6 · Stable

Le retour des sons garde la sortie Windows par défaut ouverte lorsque le mix virtuel est actif. Les pads partagent un flux WASAPI et conservent un volume de retour indépendant. La sortie virtuelle demande un tampon de 10 ms avec repli à 20 ou 55 ms.

Sur 20 déclenchements préchargés avec retour activé, la durée médiane de la commande passe de 13,45 à 0,40 ms. Première lecture du retour local par le moteur en 4,94 ms en médiane. Sur CABLE Output, la médiane passe de 115,16 à 110,24 ms et le 95ᵉ percentile de 127,23 à 115,02 ms. La cible de 100 ms reste à atteindre sur le câble. Mesures hors Wi-Fi, casque physique et Discord.

Choisissez la sortie par défaut et activez le retour des sons pour utiliser le nouveau mixeur. L’EXE Perso propose le téléchargement officiel de VB-CABLE si nécessaire. Setup sert également aux mises à jour intégrées. Les deux installateurs Windows x64 sont non signés.

# 0.6.5 · Stable

PICHET DECK 0.6.5 · Windows x64

- Sur le téléphone, balayez vers la gauche ou la droite pour changer de page. Le tutoriel animé se ferme après le premier changement ou huit secondes. Pour le revoir, touchez le point vert puis la main.
- Les sons préchargés démarrent plus vite sur la sortie virtuelle. Avec le retour local désactivé, le moteur évite une seconde lecture et l’ouverture de la sortie locale.
- Envoi plus léger de la configuration aux téléphones associés. Les gestes sont adaptés aux petits écrans.
- HTTPS local via certificat Windows ou PFX. Le QR indique le mode de connexion. HTTP reste réservé aux réseaux de confiance.

Mesure sur ce PC avec 20 déclenchements préchargés sans retour local. La médiane de la commande à la détection sur VB-CABLE passe de 160 à 125 ms. Le réseau Wi-Fi et Discord ne sont pas inclus.

Installation
Setup installe PICHET DECK hors ligne et sert pour les mises à jour intégrées. Perso propose VB-CABLE si nécessaire. Les deux installateurs restent non signés. Les tests sur téléphone physique et sur Windows vierge restent à faire.

# 0.6.4 · Stable

PICHET DECK 0.6.4 · Windows x64

Nouveautés
- Éditeur graphite, touches en relief, cadran gradué et curseurs horizontaux ou verticaux inspirés des consoles de mixage.
- Dans Placement et actions, choisissez directement la case d’un widget sur la grille 5 × 4.
- Le mix actif est repéré en vert. Le panneau Micro virtuel distingue la voix et les sons de la soundboard.
- Au premier lancement, les vérifications s’affichent en direct. Le lanceur Perso permet de continuer sans télécharger VB-CABLE.

Corrections
- Le mix retente la connexion après la perte du périphérique, avec la source choisie.
- Modifier un réglage depuis le PC préserve les autres réglages modifiés sur le téléphone.
- Les téléchargements de mise à jour sont limités en taille et contrôlés par empreinte SHA-256.

Installation
Fermez PICHET DECK avant une installation manuelle. Setup fonctionne hors ligne et sert aux mises à jour intégrées. Perso propose le téléchargement officiel de VB-CABLE si nécessaire. Pour Discord, choisissez votre microphone physique dans Micro virtuel, puis CABLE Output comme entrée dans Discord.

Les deux EXE sont non signés. Le pilote expérimental PICHET DECK reste exclu. Les tests ont été réalisés sur Windows et dans Chrome, sans téléphone physique ni installation complète sur un PC vierge.

# 0.6.3 · Préversion

## Nouveautés

- **Studio** s’ouvre sur Cockpit pour les nouvelles installations. Les profils existants sont conservés.
- **Grille 5 × 4** — glissez chaque widget sur une case ou choisissez sa position dans l’inspecteur. Un redimensionnement réactive le placement automatique.
- **Mixeur** — choisissez des curseurs horizontaux ou verticaux. Balayez les pistes verticales pour parcourir les applications.
- **Retour sons** — ajustez ou coupez le volume local de la soundboard sans modifier le niveau envoyé au micro virtuel.
- L’onde tactile passe sous les touches avec une opacité de 45 %.

## Quel fichier télécharger ?

Fermez PICHET DECK depuis la zone de notification avant de lancer un des deux EXE Windows x64, non signés.

- **PichetDeck-0.6.3-Perso.exe** fonctionne seul. Si VB-CABLE manque, il propose de télécharger et lancer le programme officiel de [VB-Audio](https://vb-audio.com/Cable/). Internet et une autorisation Windows sont alors nécessaires. Annuler cette étape interrompt le lanceur. Redémarrez Windows après installation du pilote.
- **PichetDeck-0.6.3-Setup.exe** installe uniquement PICHET DECK. Choisissez-le pour une installation hors ligne ou sans VB-CABLE.

Pour transmettre votre voix, choisissez votre microphone dans **Micro virtuel**, puis **CABLE Output** comme entrée dans Discord.

Les vérifications ont couvert le téléchargement, les empreintes des fichiers et le routage sur un PC déjà équipé de VB-CABLE. L’installation complète sur un PC vierge reste à valider.

# 0.6.2 · Préversion

Détection automatique de VB-CABLE, onde tactile et bulle de valeur sur les curseurs. Demande de plein écran au premier geste compatible. Dans Micro virtuel, choisissez votre micro pour transmettre votre voix. Dans Discord, sélectionnez CABLE Output. Le pilote de laboratoire reste exclu de la distribution.

# En développement · pilote 0.6.1

Purge audio après interruption de capture, utilitaire Windows natif et préparation de la chaîne de signature et d’installation conditionnelle. Pilote non distribué.

# 0.6.0 · Préversion

Grille 5 × 4, bibliothèque et inspecteur repliables, icônes PNG et GIF. Assistant initial, paramètres audio et généraux, retour micro en option. Activation automatique du mix virtuel si le pilote est disponible. Installation EXE par utilisateur et confirmation des mises à jour avec notes de version.

# 0.5.0 · Préversion

Dix widgets supplémentaires, éditeur natif WebView2 avec icônes Windows et favicon, lectures audio asynchrones. Horloge du pilote WaveRT à la trame près. La capture des bannières reste expérimentale et le pilote non signé.

# 0.4.0 · Préversion

Retour à la grille, migration avec copie de sécurité, pochette en 1 × 1, fond Studio animé, balayage et icône Windows. Retour micro local, Performances, partage de fenêtre et accès GitHub public. Suppression du composant VB-CABLE dans cette version. Pilote propre en développement, non signé et non installé.

# 0.3.0 · 30 décembre 2026

Profil Studio, alignement doux, mixeur par application, sélection des endpoints audio, interface Discord, mix voix et pads via VB-CABLE fourni, découpe WAV, onglet Sons et mises à jour privées à la demande.

# 0.2.0 · 30 décembre 2026

Pochettes de la session Windows, glissement libre, quatre poignées, placement chiffré, calques et double disposition. Personnalisation des boutons et des pages avec images et couleurs. Cinq animations tactiles et un mode sans effet. Compatibilité en lecture avec les profils v1.

# 0.1.0 · 30 décembre 2026

Première publication portable Windows x64. Contrôleur tactile local, éditeur React, appairage et révocation, profils Essential, Soundboard, Multimedia et Custom. Lecture audio avec cache, réglages Windows, progression, modes de pads et sortie configurable. Tests de domaine et intégration Chrome.
