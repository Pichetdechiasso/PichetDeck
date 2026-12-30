# PICHET DECK 0.3

## Première utilisation

1. Extrayez tout le ZIP dans un dossier utilisateur. Conservez les fichiers ensemble. Lancez PichetDeck.exe sur Windows 10 2004 ou plus récent, x64. Le runtime .NET est inclus. Chrome ouvre une fenêtre dédiée si disponible, sinon utilisez le navigateur par défaut.
2. Sur le PC, ouvrez **Connecter**. Choisissez l’adresse du réseau commun et scannez le QR sous trois minutes. Le lien affiché sous le QR est aussi copiable. N’envoyez ce lien à personne.
3. Sur le téléphone, saisissez un nom puis touchez **Demander l’accès**. Sur le PC, vérifiez le nom et cliquez sur **Autoriser** dans les deux minutes. Le code est à usage unique. Gardez la page en favori après autorisation. Le cookie de cet appareil reste valable un an sauf révocation ou effacement.
4. Cliquez sur **Soundboard** dans les pages du PC puis **Importer un son**. Vous pouvez aussi déposer un fichier sur l’éditeur. Un pad apparaît sur la page courante. Sélectionnez-le pour ajuster son volume, sa couleur et son mode. Faites défiler si la grille est pleine.
5. Touchez ce pad sur le téléphone. Sur le PC, **Tester** rend l’aperçu interactif. **Modifier** revient à l’édition. Le bouton carré d’un pad actif arrête le son. **Tout arrêter** interrompt les sons du deck. Modifiez la sortie dans les paramètres au besoin.
6. Fermer la fenêtre conserve le serveur. Dans la zone de notification, double-cliquez sur Pichet Deck pour rouvrir ou utilisez le menu **Quitter** pour arrêter le serveur. Le lancement automatique n’est pas activé.

## Studio

Studio est le profil par défaut sur une installation neuve. Après une mise à niveau, choisissez Studio en haut à gauche. Le profil actif précédent est conservé. Une copie deck.json.pre-0.3 est créée avant migration. Pour le placement, les bords et les centres s’alignent à cinq pixels près. Alt suspend cette aide. Maj choisit une grille de 5 %.

**Mixeur** regroupe les sessions Windows par nom de processus sur les sorties actives. Une action règle toutes les sessions portant ce nom. Lorsqu’elles diffèrent, le premier niveau détecté est affiché. La page permet de changer le périphérique Windows par défaut pour les rôles console, multimédia et communications. Une application avec sa propre sélection peut conserver son choix. Les pads possèdent aussi leur propre sortie via la roue dentée. Sélectionnez Tester pour agir sur les widgets depuis le PC.

**Sons** contient les fichiers importés. Cliquez sur les ciseaux, réglez début et fin en secondes et écoutez la sélection. Créer le pad produit un nouveau WAV 16 bits et conserve le fichier source. La découpe requiert un format décodable par le navigateur PC. Le tracé est normalisé pour la lisibilité et ne change pas le niveau du son.

## Micro virtuel et Discord

1. Dans l’éditeur PC, cliquez sur **Micro virtuel**. Le pilote Windows VB-CABLE standard est fourni dans l’archive. Si le pilote manque, le bouton d’installation ouvre son installateur x64 avec la demande d’élévation Windows. Redémarrez si demandé. Aucun téléchargement supplémentaire pour le pilote.
2. Choisissez un vrai micro dans PICHET DECK. Pour envoyer uniquement les sons, choisissez Pads seuls. La case de retour local sert à écouter également les pads sur le casque. Dans les réglages, laissez la sortie locale des pads sur vos écouteurs, pas sur le câble.
3. Cliquez sur **Activer le mix**. PICHET DECK réunit la voix et les pads à 48 kHz stéréo, puis écrit le mix dans CABLE Input. Dans Discord, sous Voix et vidéo, choisissez **CABLE Output (VB-Audio Virtual Cable)** comme entrée, et votre casque comme sortie. Cette entrée est partagée avec les autres logiciels utilisant le même câble. Évitez de régler toute la sortie Windows sur le câble.
4. Vérifiez le niveau dans le test micro Discord. Si des effets disparaissent, vérifiez la suppression de bruit, le seuil d’activation et le mode appuyer pour parler. **Micro** sur le tableau contrôle le micro physique choisi quand le mix voix est actif. La commande Micro du bloc Discord bascule le micro dans Discord et coupe aussi les pads pour cet appel.
5. Pour changer de source, arrêtez le mix puis activez-le de nouveau. Gardez l’éditeur ouvert. La fermeture du dernier éditeur ou l’arrêt du serveur désactive le mix. Le choix du micro reste local au navigateur et l’activation n’est jamais automatique. Après arrêt, resélectionnez votre micro physique dans Discord si nécessaire.

Les boutons Discord utilisent les raccourcis Windows Ctrl+Maj+M et Ctrl+Maj+D et tentent d’activer la fenêtre Discord. Le client Discord doit avoir une fenêtre ouverte. En cas de refus de focus, affichez-la manuellement. Aucun état muet Discord n’est déduit. [Raccourcis Discord](https://support.discord.com/hc/en-us/articles/225977308--Windows-Discord-Hotkeys).

Le pilote standard [VB-CABLE de VB-Audio](https://www.vb-cable.com/) est inclus sans modification. VB-CABLE est un donationware, toutes les participations sont bienvenues. [Soutenir le projet ou acheter une licence](https://shop.vb-audio.com/en/win-apps/11-vb-cable.html). Pour un déploiement professionnel, consulter les [conditions de distribution](https://vb-audio.com/Services/licensing.htm).

## Mises à jour

Dans la roue dentée, cliquez sur **Vérifier la version**. Cette action est réservée au PC et nécessite Internet et un accès au dépôt GitHub privé. Le serveur utilise la variable d’environnement PICHET_GITHUB_TOKEN si elle existe (jeton finement limité à la lecture du contenu de ce seul dépôt), sinon une session GitHub CLI locale déjà authentifiée. Ne mettez aucun jeton dans un profil ou dans le dépôt. Le reste du logiciel fonctionne hors ligne.

Si une version stable plus récente existe, **Mettre à jour** propose de la télécharger. Après confirmation, l’archive Windows x64 est comparée à l’empreinte SHA-256 fournie par GitHub et extraite dans %LOCALAPPDATA%/PichetDeck/versions. La version lancée précédemment reste à son emplacement. Rouvrez l’exécutable du nouveau dossier pour les lancements suivants. Les données utilisateur sont partagées entre versions. [Versions privées](https://github.com/Pichetdechiasso/PichetDeck/releases).

## Commandes

Déplacez un widget directement dans l’aperçu. Tirez un coin pour le redimensionner. Maintenez Maj pour aligner les positions par pas de 5 %. Les champs X, Y, largeur et hauteur acceptent des pourcentages. Auto remet toute la page en disposition automatique pour l’orientation active. Le bouton Portrait ou Paysage change l’orientation à modifier. Les deux dispositions sont indépendantes.

Un widget masqué reste accessible dans la liste de l’inspecteur. Arrière et Avant modifient l’ordre de superposition. Vérifiez la lisibilité et la taille tactile sur votre appareil, en particulier si vous superposez les boutons. Les commandes de transport remplacent les informations de lecture dans les petits formats.

Choisissez un fond de page à gauche, puis un fond par bouton à droite. Les images JPEG, PNG et BMP de moins de 8 Mo sont converties localement en JPEG. Le voile assombrit les photos. Réglez l’accent, le texte et l’animation tactile. Cliquez sur Tester pour essayer les commandes. Les préférences de réduction des animations du navigateur sont respectées.

Avec le profil Essential, l’accueil regroupe lecteur Windows, volume (glissement horizontal), micro, coupure audio, heure et arrêt des pads. Le lecteur nécessite une session média Windows compatible. La page Soundboard inclut le volume des pads. Le menu Profils en bas à gauche gère les copies et l’export JSON.

Les fichiers restent dans %LOCALAPPDATA%\PichetDeck avec deck.json et les autorisations. L’export des profils ne contient ni fichiers son, ni images, ni autorisations. Sauvegardez le dossier complet après avoir quitté le serveur. L’import JSON remplace tous les profils et accepte les schémas v1 à v3. La prochaine sauvegarde utilise la v3. Utilisez un seul éditeur à la fois.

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
./scripts/run.ps1
~~~

Le build restaure les dépendances en ligne et produit release. L’application compilée contient les polices et fonctionne hors ligne. Quittez la version en cours avant de reconstruire. Le test Chrome utilise le port 18750 et un dossier temporaire dédié.

~~~powershell
dotnet run --project tests
node tests/smoke.mjs
~~~

Si le SDK a été installé localement, ajoutez $HOME\.pichet-dotnet au PATH de la session. Le script build.ps1 le fait automatiquement. Le test émet un bref son faible. La variable PICHET_TEST_LEVELS=1 active en plus le test réel des niveaux et du micro.
