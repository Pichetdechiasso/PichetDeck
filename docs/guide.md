# PICHET DECK 0.8.0 · Windows x64

## Prise en main de la 0.8.0

Dans la bibliothèque, ouvrez **Style global du deck** pour régler les bordures, le relief, les espacements et l’onde tactile. Chaque touche garde ses personnalisations. Dans **Style et animation**, les finitions permettent de changer la marge, la lueur et le titre.

Sur un mixeur, ouvrez **Style et animation → Sources et ordre**. Les flèches déplacent la piste, l’épingle garde son emplacement même hors ligne, l’œil la masque. Renommer une piste ne renomme pas la source dans OBS. La commande d’unité permet de choisir le pourcentage ou les dB. Le curseur OBS va du silence à +6 dB. Les segments vert, jaune et rouge indiquent le signal et le trait blanc retient le maximum pendant une seconde. Une piste hachurée signale une mesure indisponible.

Sur le téléphone, touchez le point de connexion puis l’icône d’activité pour suivre le délai HTTP, les images par seconde, le dernier changement de page et la mémoire JavaScript si disponible. Balayez hors des curseurs. Les fonds restent distincts et les vidéos inactives se mettent en pause. L’animation en cascade est désactivée pendant les gestes rapprochés.

Pour changer la résolution OBS, arrêtez le partage et ouvrez **Paramètres → Général → OBS Studio → Qualité vidéo**. Choisissez Auto ou un plafond de 360p à 720p. Les modes 60 i/s sont expérimentaux. Relancez le partage puis recochez la reprise automatique si nécessaire. Le mode JPEG de secours conserve sa limite.

L’installateur standard fonctionne hors ligne. Si VB-CABLE est absent, la version Perso propose son téléchargement depuis le site de VB-Audio. Décochez cette option pour installer uniquement PICHET DECK. L’installateur est non signé.

Dans Placement et actions, cliquez sur la case de départ. Le contour indique la surface occupée. Les cases grisées évitent les débordements. Le mode portrait à deux colonnes conserve son placement automatique.

## Balayer pour changer de page

Sur le téléphone, faites glisser le doigt vers la gauche pour avancer ou vers la droite pour revenir, depuis une touche ordinaire ou le fond. Le tutoriel disparaît après le premier changement ou huit secondes. Pour le revoir, touchez le point vert puis la main. Les potentiomètres et les curseurs conservent leurs gestes.

## HTTPS local

Vous pouvez utiliser un certificat de serveur avec clé privée dans le magasin Personnel du compte Windows courant. Définissez PICHET_CERT_THUMBPRINT avec son empreinte et relancez le logiciel. L’adresse IPv4 utilisée doit figurer dans les noms alternatifs du certificat (SAN IP) et le téléphone doit reconnaître son autorité. PICHET_PFX reste prioritaire si défini. Seules les adresses couvertes sont proposées en HTTPS. En cas d’échec, vérifiez l’empreinte, la date et l’adresse réseau. Aucun certificat de confiance n’est installé automatiquement.

## Placement et mixeur

Le profil Studio s’ouvre sur Cockpit à la première installation. Glissez un widget vers une case ou choisissez sa case de départ dans Placement et actions. En cas de chevauchement, le widget déplacé garde sa place et les autres repassent en placement automatique. Le redimensionnement réactive le placement automatique. Le mode portrait à deux colonnes ignore les positions fixes.

Choisissez Horizontal ou Vertical dans les dimensions du mixeur d’applications. En mode vertical, balayez les pistes latéralement. Activez le retour des sons dans Micro virtuel pour régler son niveau depuis le mixeur. Ce niveau contrôle uniquement votre écoute locale pendant le routage virtuel. Évitez de choisir le câble comme sortie locale. La vague tactile passe sous les touches à 45 % d’opacité.

## Gestes sur téléphone

Détection automatique de VB-CABLE, onde tactile et bulle de valeur sur les curseurs. Demande de plein écran au premier geste compatible. Dans Micro virtuel, choisissez votre micro pour transmettre votre voix. Dans Discord, sélectionnez CABLE Output. Le navigateur peut refuser le plein écran. Utilisez alors le bouton dédié si disponible. L’onde respecte la réduction des animations.

## Première utilisation

1. Quittez toute ancienne instance dans la zone de notification. Lancez PichetDeck-0.8.0-Setup.exe puis choisissez Installer. Le raccourci PICHET DECK apparaît dans le menu Démarrer. Le logiciel est prévu pour fonctionner sur Windows 10 2004 ou plus récent, x64. Le runtime .NET est inclus. L’éditeur s’ouvre dans une fenêtre Windows avec le runtime Edge WebView2. Si celui-ci manque, le navigateur par défaut prend le relais. Un raccourci Chrome épinglé conserve sa propre icône.
2. Sur le PC, ouvrez **Connecter**. Choisissez l’adresse du réseau commun et scannez le QR sous trois minutes. Le lien affiché sous le QR est aussi copiable. N’envoyez ce lien à personne.
3. Sur le téléphone, saisissez un nom puis touchez **Demander l’accès**. Sur le PC, vérifiez le nom et cliquez sur **Autoriser** dans les deux minutes. Le code est à usage unique. Gardez la page en favori après autorisation. Le cookie de cet appareil reste valable un an sauf révocation ou effacement.
4. Cliquez sur **Soundboard** dans les pages du PC puis **Importer un son**. Vous pouvez aussi déposer un fichier sur l’éditeur. Un pad apparaît sur la page courante. Sélectionnez-le pour ajuster son volume, sa couleur et son mode. Faites défiler si la grille est pleine.
5. Touchez ce pad sur le téléphone. Sur le PC, **Tester** rend l’aperçu interactif. **Modifier** revient à l’édition. Le bouton carré d’un pad actif arrête le son. **Tout arrêter** interrompt les sons du deck. Modifiez la sortie dans les paramètres au besoin.
6. Fermer la fenêtre conserve le serveur. Dans la zone de notification, double-cliquez sur Pichet Deck pour rouvrir ou utilisez le menu **Quitter** pour arrêter le serveur. Le lancement automatique n’est pas activé.

## Première configuration et préférences

L’installation Windows x64 est destinée à votre compte. Le paquet EXE contient le MSI et le runtime .NET. L’installateur n’est pas signé, Windows peut afficher un avertissement. La désinstallation se fait dans Applications installées. Les données restent dans %LOCALAPPDATA%/PichetDeck pour une réinstallation.

La liste Vérifications s’ouvre au premier lancement. Elle vérifie la connexion au serveur, la configuration, le réseau et les entrées et sorties détectées. Cliquez sur **Tester le son**, puis indiquez si le bref signal vous parvient. La détection d’un micro ne prouve pas qu’il capte votre voix. Pour le tester, utilisez un casque dans Audio. Associer affiche le QR code. Les contrôles facultatifs peuvent rester inactifs. **Terminer la configuration** mémorise la fin de l’assistant. Rouvrez-le depuis la roue dentée.

Dans **Général**, vous pouvez désactiver les animations, les vibrations et la recherche automatique de mises à jour. Dans **Audio**, le changement de périphérique Windows concerne aussi les communications et les autres applications. La sortie des pads reste indépendante.

## Widgets 0.5

Ajoutez le widget dans la colonne de gauche, puis réglez-le dans l’inspecteur. **Tester** rend les commandes interactives sur PC.

1. **Courbes de performance** garde jusqu’à 30 mesures espacées d’environ deux secondes. Cochez les séries à afficher. GPU et température nécessitent une carte NVIDIA compatible.
2. **Notifications Windows** est expérimental. Autorisez le partage sur le PC uniquement sur un réseau de confiance. Les cinq dernières bannières visibles reconnues par UI Automation sont partagées avec tous les appareils autorisés. Cela peut inclure des codes privés. Le mode silencieux, la version de Windows ou une bannière trop brève peuvent empêcher la détection. Aucun accès à l’historique du centre de notifications. Arrêter et effacer ou fermer le dernier éditeur pour couper la diffusion.
3. **Lanceur d’applications** ouvre le sélecteur Windows sur le PC. Choisissez un programme de confiance. Chaque appareil associé peut alors le démarrer sans arguments. Retirer annule ce droit. Les chemins restent dans applications.json sur le PC et ne sont pas inclus dans les profils.
4. **Chronomètre** synchronise départ, pause et remise à zéro. Le temps survit aux changements de page, puis se réinitialise à l’arrêt du serveur.
5. **YouTube** accepte un ID ou une URL de vidéo. Utilisez au moins 200 × 200 pixels pour le lecteur.
6. **Chat Twitch** accepte un nom de chaîne ou son lien. Touchez le nom de la chaîne sur le téléphone pour ouvrir le chat sombre. La lecture anonyme nécessite Internet. Les 80 derniers messages reçus restent visibles pendant la session. Utilisez la flèche pour écrire sur Twitch.
7. **Page web** accepte une adresse HTTPS. Pour ces trois widgets, cliquez sur Appliquer, puis touchez la tuile. En cas de blocage par le site ou d’authentification requise, utilisez la flèche d’ouverture externe. Pour changer de page, balayez hors du contenu intégré.
8. **Météo** envoie le nom de ville à [Open-Meteo](https://open-meteo.com/) depuis chaque navigateur affichant la tuile. Le premier résultat est retenu. La température et le pictogramme sont actualisés toutes les 15 minutes. Vérifiez les [conditions du service](https://open-meteo.com/en/terms) en cas d’usage commercial.
9. **Calendrier** affiche le mois local. Les flèches changent le mois et le titre revient à aujourd’hui. Aucune synchronisation avec un agenda privé.
10. **Ping réseau** mesure le temps aller-retour HTTP vers le PC toutes les trois secondes quand la page est visible. Il inclut le traitement du serveur. Aucun serveur de jeu ou site externe n’est interrogé.

## Studio

Studio est le profil par défaut. Au premier lancement sur une configuration existante, la version 0.7.1 enregistre une copie locale deck.json.pre-0.7 dans le dossier des données. Elle contient les autorisations des appareils et doit rester privée. Les sons et fonds restent en place. La migration conserve le profil actif et crée deck.json.pre-0.6 avant conversion. Les anciens cadres paysage sont arrondis en cases et, si la page entière en possède, triés de haut en bas puis de gauche à droite. Les coordonnées libres et le placement portrait distinct disparaissent. Exportez vos profils avant de changer de version.

Balayez sur plus de 20 % de la largeur (minimum 80 px) vers la gauche ou la droite, hors des curseurs et des boutons à maintien. Sur ordinateur, les flèches gauche et droite changent de page. Le point vert ouvre les options d’affichage disponibles.

**Mixeur** regroupe les sessions Windows par nom de processus sur les sorties actives. Une action règle toutes les sessions portant ce nom. Lorsqu’elles diffèrent, le premier niveau détecté est affiché. La page permet de changer le périphérique Windows par défaut pour les rôles console, multimédia et communications. Une application avec sa propre sélection peut conserver son choix. Les pads possèdent aussi leur propre sortie via la roue dentée. Sélectionnez Tester pour agir sur les widgets depuis le PC.

**Sons** contient les fichiers importés. Cliquez sur les ciseaux, réglez début et fin en secondes et écoutez la sélection. Créer le pad produit un nouveau WAV 16 bits et conserve le fichier source. La découpe requiert un format décodable par le navigateur PC. Le tracé est normalisé pour la lisibilité et ne change pas le niveau du son.

## Micro virtuel et Discord

Avec VB-CABLE de VB-Audio installé, PICHET DECK détecte CABLE Input et CABLE Output. Le pilote maison reste exclu.

Le mode automatique est activé par défaut avec les pads seuls. Il n’ouvre pas votre micro physique sans votre choix. Le panneau **Micro virtuel** vérifie les deux périphériques. Choisissez le micro physique ou les pads seuls. Le mix doit entrer dans CABLE Input et ressortir par CABLE Output dans Discord. Gardez le casque comme sortie et l’éditeur ouvert. Vérifiez le seuil d’activation et la suppression du bruit dans Discord.

Les boutons Discord utilisent les raccourcis Windows Ctrl+Maj+M et Ctrl+Maj+D et tentent d’activer la fenêtre Discord. Le client Discord doit avoir une fenêtre ouverte. En cas de refus de focus, affichez-la manuellement. Aucun état muet Discord n’est déduit. [Raccourcis Discord](https://support.discord.com/hc/en-us/articles/225977308--Windows-Discord-Hotkeys).

## Retour casque et nouveaux widgets

Dans **Paramètres → Audio**, choisissez le micro à écouter et le casque. **Activer le retour** démarre à 15 %. Le canal Retour micro permet de régler et couper ce retour depuis le téléphone. **Arrêter le retour** libère le micro. Évitez les enceintes. Le retour est local et indépendant du pilote virtuel.

**Performances** affiche une à quatre mesures à cocher dans l’inspecteur. Le processeur et la mémoire utilisent les compteurs Windows. La charge et la température du premier GPU NVIDIA utilisent nvidia-smi quand le pilote le fournit. N/D signifie qu’aucune valeur compatible n’est disponible.

**Fenêtre** partage une seule application à la fois, en lecture seule. Cliquez sur **Lister les fenêtres**, choisissez la source puis **Partager**. Tous les appareils autorisés pourront voir son contenu, y compris les informations confidentielles affichées ensuite. Réservez cette fonction à un réseau sûr. Gardez l’éditeur ouvert et utilisez **Arrêter le partage** dès que possible. L’image est actualisée environ une fois par seconde. Certaines fenêtres réduites, protégées ou accélérées peuvent rester noires ou figées. Ouvrez la fenêtre avant réduction pour conserver la dernière image disponible.

## Mises à jour

Le bouton **Vérifier la version** interroge le dépôt public GitHub depuis le PC, sans connexion à un compte. Seules les versions stables sont proposées. Le reste du logiciel fonctionne hors ligne.

Au démarrage de l’éditeur et sur demande, le logiciel compare sa version à la dernière version stable publiée sur GitHub. Si une version plus récente avec installateur est disponible, il affiche les notes de cette version. **Plus tard** ne télécharge rien. **Installer la mise à jour** télécharge l’EXE, contrôle sa version et son empreinte SHA-256 fournie par GitHub, ferme le serveur et ouvre l’assistant Windows. Gardez une copie de vos données avant toute mise à niveau. Les anciennes versions qui ne comprennent que les ZIP nécessitent une première installation manuelle.

## Commandes

Déplacez un widget sur un autre dans l’aperçu ou utilisez Reculer et Avancer. Choisissez la taille du widget dans les limites de la grille de son profil. L’option Touches larges en portrait regroupe les commandes sur deux colonnes. Les pages chargées restent défilables. Les widgets et réglages se déplient par catégorie. La recherche déplie les résultats. Sur les boutons, ouvrez Icône et choisissez un PNG ou GIF jusqu’à 4 Mo, 2048 pixels par côté, 300 images et 32 millions de pixels cumulés. Les GIF conservent leur animation. La pochette reste visible en 1 × 1 si la session Windows la fournit. Le fond Studio animé est appliqué aux pages sans personnalisation. Le bouton Défaut le rétablit.

Choisissez un fond de page à gauche, puis un fond par bouton à droite. Les images JPEG, PNG et BMP de moins de 8 Mo sont converties localement en JPEG. Le voile assombrit les photos. Réglez l’accent, le texte et l’animation tactile. Cliquez sur Tester pour essayer les commandes. Les préférences de réduction des animations du navigateur sont respectées.

Avec le profil Essential, l’accueil regroupe lecteur Windows, volume (glissement horizontal), micro, coupure audio, heure et arrêt des pads. Le lecteur nécessite une session média Windows compatible. La page Soundboard inclut le volume des pads. Le menu Profils en bas à gauche gère les copies et l’export JSON.

Les fichiers restent dans %LOCALAPPDATA%\PichetDeck avec deck.json et les autorisations. L’export des profils ne contient ni fichiers son, ni images, ni autorisations. Sauvegardez le dossier complet après avoir quitté le serveur. L’import JSON remplace tous les profils et accepte les schémas v1 à v6. La prochaine sauvegarde utilise la v6. Utilisez un seul éditeur à la fois.

## Réseau et accès

L’éditeur est sur http://127.0.0.1:8750. Le téléphone doit utiliser le QR ou le lien réseau et accepter les cookies. Les interfaces IPv4 privées actives sont détectées au démarrage. Après un changement de réseau, relancez le logiciel. Si la page reste inaccessible, vérifiez le réseau invité, l’isolation Wi-Fi et la règle entrante Windows associée à PichetDeck.exe pour votre réseau domestique. Ne désactivez pas le pare-feu. Aucun port de routeur à ouvrir. **Connecter** permet aussi de révoquer un appareil.

Le mode HTTP local transmet les données et le cookie sans chiffrement. Réservez-le à un réseau de confiance. Pour HTTPS, fournissez un certificat PFX valide pour l’adresse IP locale dont l’autorité est reconnue par le téléphone. L’éditeur de bouclage reste en HTTP. Certaines fonctions tactiles, veille et plein écran dépendent du navigateur. Sur iOS, utilisez la page classique si nécessaire.

Variables d’environnement facultatives à définir avant lancement

- PICHET_PORT choisit le port TCP, 8750 par défaut.
- PICHET_IP limite l’écoute réseau à une IPv4 privée précise.
- PICHET_PFX et PICHET_PASSWORD indiquent le certificat et son mot de passe.
- PICHET_CACHE_MB règle le préchargement entre 0 et 256 Mo, 32 par défaut. Les sons décodés de 4 Mo maximum sont chargés en priorité dans l’ordre d’import.
- PICHET_DATA change le dossier de données. Le journal de démarrage en cas d’erreur est error.log.

WAV et MP3 sont les formats à privilégier. FLAC et OGG dépendent des décodeurs installés. Taille maximale de 32 Mo par fichier et 16 pads simultanés. Sans périphérique disponible, revérifiez les réglages Windows puis choisissez à nouveau la sortie audio.

## Développement

Prérequis de compilation sous Windows x64, SDK .NET 10, Node.js et npm. Depuis PowerShell dans le dossier du projet, exécutez ces commandes.

~~~powershell
./scripts/build.ps1 -Clean
./scripts/installer.ps1 -SkipBuild
./scripts/run.ps1
~~~

Le build restaure les dépendances en ligne et produit dist/0.8.0/release. L’application compilée contient les polices et fonctionne hors ligne. Quittez la version en cours avant de reconstruire. Le test Chrome utilise le port 18750 et un dossier temporaire dédié.

~~~powershell
dotnet run --project tests
node tests/smoke.mjs
~~~

Si le SDK a été installé localement, ajoutez $HOME\.pichet-dotnet au PATH de la session. Le script build.ps1 le fait automatiquement. Le test émet un bref son faible. La variable PICHET_TEST_LEVELS=1 active en plus le test réel des niveaux et du micro.

## Retour local rapide

Activez le retour des sons et choisissez la sortie Windows par défaut pour les pads. Sélectionnez votre casque ou vos enceintes comme sortie Windows. Avec le micro virtuel actif, le moteur prépare une sortie WASAPI partagée. Une sortie choisie explicitement ou incompatible conserve le mode classique. Le délai entendu dans Discord dépend aussi du câble virtuel et du réseau.

## Fond vidéo

Dans Fond de page, choisissez Image ou vidéo. Importez un MP4 ou un WebM de 32 Mo maximum. Privilégiez un court MP4 H.264 compatible avec le téléphone. La vidéo remplit la page en boucle sans son. Ajustez le voile pour améliorer la lisibilité. Le navigateur peut bloquer la lecture automatique en mode économie d’énergie.

Dans **Fond de page**, réglez **Opacité du fond des widgets** de 0 à 100 % sans atténuer les textes et icônes. Réglage enregistré par page.

## OBS Studio

1. Dans OBS, ouvrez Outils → Paramètres du serveur WebSocket, activez le serveur et conservez l’authentification.
2. Sur le PC, dans PICHET DECK → Paramètres → Général → OBS Studio, saisissez le port (4455 par défaut) et le mot de passe OBS. Cliquez sur Connecter. La connexion cible uniquement ce PC. PICHET DECK enregistre le port et le mot de passe sous la protection de votre compte Windows. La connexion reprend au lancement, même si OBS démarre plus tard. Déconnecter supprime ces données.
3. Ajoutez OBS Studio depuis Médias et chat. Le widget occupe 3 colonnes sur 2 lignes par défaut. Les téléphones autorisés peuvent alors piloter OBS. Utilisez un réseau de confiance.
4. Le sélecteur change immédiatement la scène diffusée. Direct demande confirmation au démarrage et à l’arrêt. Enreg. permet de lancer ou arrêter un enregistrement. Pause devient Reprise. Caméra pilote la caméra virtuelle. Replay sauvegarde le tampon de relecture si vous l’avez activé dans OBS.

Les changements de page sur le contrôleur suivent le sens du geste. Coupez Animations du deck dans Général ou activez la réduction des animations du téléphone pour supprimer la transition.

### Mixeur OBS

Dans Médias et chat, ajoutez Mixeur OBS. Le haut-parleur coupe ou réactive la source. Le curseur règle le gain de −60 à +6 dB, avec silence à gauche. La barre colorée et la valeur en dBFS indiquent la crête du canal le plus fort. Un tiret indique une mesure indisponible. Faites défiler verticalement pour voir les autres sources.

### Retour OBS

Dans Médias et chat, ajoutez Retour OBS. La scène Programme est actualisée par captures JPEG sans son. Pour passer au flux vidéo, activez la caméra virtuelle dans OBS, puis cliquez sur Partager la caméra OBS dans Paramètres → Général → OBS Studio. Le navigateur peut demander une autorisation caméra. Si les noms sont masqués, un dialogue demande votre accord avant une brève ouverture de la caméra par défaut pour identifier les périphériques. Seule la caméra identifiée comme OBS Virtual Camera est transmise. Configurez sa sortie dans OBS pour choisir ce que vos appareils verront.

Vous pouvez réduire l’éditeur. Pour le restaurer, double-cliquez sur son icône dans la zone de notification. Pour reprendre automatiquement la vidéo, cochez la reprise du partage après la première connexion et laissez la caméra virtuelle OBS active. Une nouvelle autorisation peut être nécessaire si votre navigateur ne reconnaît plus la caméra. Le widget indique la cadence mesurée. Le mode Vidéo vise 30 i/s et le mode JPEG environ 12 i/s au maximum. Ce mode utilise le moteur WebRTC de WebView2 ou du navigateur, sans serveur externe. Les appareils autorisés du profil actif peuvent visualiser le flux. Jusqu’à six connexions simultanées sont admises. La résolution et la cadence dépendent du navigateur, de l’encodeur, du réseau et de la taille initiale du widget. Un échec de négociation conserve le retour JPEG. Cliquez sur Arrêter le flux direct pour revenir aux captures, ou déconnectez OBS pour couper les deux modes.

## Espace de travail 0.7

### Éditeur Industrial Pro

- Déplacez, redimensionnez ou repliez la bibliothèque et l’inspecteur. Les panneaux s’alignent près des bords et retrouvent leur position à la prochaine ouverture sur ce PC.
- Personnalisez chaque profil avec 3 à 8 colonnes et 2 à 6 lignes. Les anciens profils gardent leur grille 5 × 4.
- Sélectionnez plusieurs widgets avec Ctrl + clic. Utilisez Ctrl+C, Ctrl+V, Ctrl+D, Ctrl+Z et Ctrl+Y pour copier, coller, dupliquer, annuler et rétablir.
- Ajoutez vos widgets favoris à la bibliothèque et enregistrez des styles réutilisables. Opacité, bordure, arrondi et ombre sont réglables.

### Vidéo et performances

Le retour OBS propose un flux WebRTC local sans son depuis la caméra virtuelle OBS, jusqu’à 720p et 30 i/s selon le matériel et le réseau. Les captures JPEG restent disponibles en secours. Les fonds vidéo disposent d’une conversion locale facultative.

La synchronisation sépare les données audio, les médias, les capteurs et OBS. Le serveur réutilise les noms de périphériques Windows et surveille les branchements. Les diagnostics sont accessibles dans Paramètres → Avancé.

Une copie de deck.json est créée avant migration. Les installateurs Windows x64 sont non signés. La version Perso propose le téléchargement officiel de VB-CABLE si nécessaire.

Dans la bibliothèque, ouvrez Grille du profil. Réduire une grille demande confirmation si un widget doit être déplacé ou réduit. Le bouton de réinitialisation de chaque panneau le replace au bord. La poignée inférieure permet de le redimensionner. Favoris, styles et positions sont conservés dans le stockage local de l’éditeur, hors export JSON.

Dans Fond de page, cochez Convertir localement avant de choisir une vidéo de trois minutes maximum. Laissez l’onglet actif pendant la conversion en temps réel. Le navigateur crée une copie muette en MP4 ou WebM selon ses encodeurs, dans une enveloppe 720p à 24 i/s. La limite après conversion est de 32 Mio. Si le codec est incompatible, importez directement un MP4 H.264. Les vidéos invisibles sont suspendues. Le contrôleur réduit les effets et la vitesse des fonds si la cadence reste basse.
