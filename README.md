![Pichet Deck · Télécommande tactile Windows](docs/banner.svg)

<div align="center">

**Le son du PC, au bout des doigts.**  
Composez votre écran sur Windows. Scannez le QR code. Pilotez le PC depuis le navigateur du téléphone.

[**↓ Installer PICHET DECK 0.8.0 · Perso · Windows x64**](https://github.com/Pichetdechiasso/PichetDeck/releases/download/v0.8.0/PichetDeck-0.8.0-Perso.exe)　·　[Guide](docs/guide.md)　·　[Changements](CHANGELOG.md)　·　[Tests](docs/validation.md)

</div>

## V0.8.0 · Industrial Premium

- Mixeurs Windows et OBS unifiés. Les segments indiquent le signal, le trait blanc retient la crête une seconde et le curseur règle le gain. Les pistes peuvent être renommées, épinglées, masquées et déplacées.
- Vumètres sur les applications, le volume principal, le microphone, les retours actifs et la soundboard. Les niveaux de la soundboard correspondent au maximum des voix actives.
- Changement de page au seuil du geste. Conservation des tableaux du profil, pause des vidéos hors écran, apparition aléatoire sur 180 ms et points de navigation temporaires. Une succession rapide de gestes interrompt les effets.
- Style global, réglages par touche, onde tactile réglable, indicateurs actifs et progression lumineuse des pads. Le lecteur affiche la position et autorise le déplacement lorsque Windows le permet.
- Mesures en direct dans les options du téléphone. Choix de la qualité du flux OBS sur le PC, adaptation par appareil et mode 60 i/s expérimental.

![Quatre tableaux 0.8.0 avec données de démonstration](docs/tableaux80.png)

*Captures du rendu Chrome avec des sources simulées. Les mesures réelles des essais se trouvent dans le [journal de validation](docs/validation.md).*

**Agrandir une capture**　[Studio](docs/studio80.png) · [Streaming](docs/streaming80.png) · [Gaming](docs/gaming80.png) · [Soundboard](docs/soundboard80.png)

## Régie OBS et Twitch

Le **Mixeur OBS** affiche la crête et le gain de chaque source. Le chat Twitch s’ouvre sur fond sombre. Réduisez la fenêtre pour laisser le deck tourner dans la zone de notification.

Connectez OBS une fois après la mise à jour. Pour privilégier la fluidité, activez la caméra virtuelle OBS puis **Partager la caméra OBS** et cochez la reprise du partage. La tuile indique le mode actif et sa cadence. [Guide OBS](docs/guide.md#obs-studio)

### Studio

![PICHET DECK 0.8.0 · éditeur et régie](docs/editeur80.png)

### Éditeur Industrial Pro

- Déplacez, redimensionnez ou repliez la bibliothèque et l’inspecteur. Les panneaux s’alignent près des bords et retrouvent leur position à la prochaine ouverture sur ce PC.
- Personnalisez chaque profil avec 3 à 8 colonnes et 2 à 6 lignes. Les anciens profils gardent leur grille 5 × 4.
- Sélectionnez plusieurs widgets avec Ctrl + clic. Utilisez Ctrl+C, Ctrl+V, Ctrl+D, Ctrl+Z et Ctrl+Y pour copier, coller, dupliquer, annuler et rétablir.
- Ajoutez vos widgets favoris à la bibliothèque et enregistrez des styles réutilisables. Opacité, bordure, arrondi et ombre sont réglables.

### Vidéo et performances

Le retour OBS propose un flux WebRTC local sans son depuis la caméra virtuelle OBS, avec un mode automatique à 30 i/s et des modes expérimentaux à 60 i/s. La résolution peut atteindre 720p selon le matériel et le réseau. Les captures JPEG restent disponibles en secours. Les fonds vidéo disposent d’une conversion locale facultative.

La synchronisation sépare les données audio, les médias, les capteurs et OBS. Le serveur réutilise les noms de périphériques Windows et surveille les branchements. Les diagnostics sont accessibles dans Paramètres → Avancé.

Une copie de deck.json est créée avant migration. Les installateurs Windows x64 sont non signés. La version Perso propose le téléchargement officiel de VB-CABLE si nécessaire.

![Télécommande 0.8.0 avec retour de la régie](docs/regie80.png)

*Captures sur Chrome avec un signal vidéo synthétique et un serveur OBS simulé. Les voyants de diffusion sont ceux du scénario de démonstration.*

### Installation

L’**EXE Perso** contient PICHET DECK. Si VB-CABLE manque, il propose de télécharger le programme officiel depuis [VB-Audio](https://vb-audio.com/Cable/). Décochez cette option pour continuer hors ligne. Pour installer uniquement PICHET DECK, utilisez [l’EXE standard](https://github.com/Pichetdechiasso/PichetDeck/releases/download/v0.8.0/PichetDeck-0.8.0-Setup.exe). Les deux fichiers sont non signés.

Après installation de VB-CABLE, redémarrez Windows. Dans **Micro virtuel**, choisissez votre micro pour transmettre votre voix. Dans Discord, sélectionnez **CABLE Output**.

[Notes de version et téléchargements](https://github.com/Pichetdechiasso/PichetDeck/releases/tag/v0.8.0)

| Choix du routage dans Perso | Installation standard |
| --- | --- |
| ![Choix du pilote](docs/perso064.png) | ![Installation Windows](docs/install064.png) |

[Vérifications de la V0.8.0 et limites connues](docs/validation.md)

## Personnalisation

Ajustez la grille de chaque profil à partir du format initial de cinq colonnes et quatre lignes. Importez vos icônes PNG ou GIF depuis l’inspecteur. La roue dentée regroupe les périphériques, le retour casque, les options tactiles et les mises à jour. La première configuration vérifie votre installation et vous permet de tester le son.

![Vérifications de départ](docs/setup064.png)

Le programme d’installation EXE ajoute un raccourci au menu Démarrer de votre compte. Il ne contient aucun pilote non signé. Le pilote expérimental PICHET DECK reste en développement. L’installateur lui-même ne porte pas de signature Authenticode.

## Autres widgets

![Courbes de performance, calendrier, chrono et état de la connexion](docs/widgets05.png)

| Usage | Widgets |
| --- | --- |
| Suivre le PC | Courbes CPU, RAM et GPU · Ping du téléphone vers le PC |
| Gérer son bureau | Lanceur local · Bannières Windows expérimentales |
| Organiser sa journée | Calendrier mensuel · Chronomètre synchronisé · Météo |
| Regarder et lire | YouTube · Chat Twitch · Page web HTTPS · Mixeur OBS |

Le nouvel éditeur Windows utilise WebView2 et affiche le même logo que le fichier exécutable et la zone de notification. Le lanceur et le partage des notifications sont configurés sur le PC. Les widgets Internet sont facultatifs. [Configurer les dix widgets](docs/guide.md#widgets-05).

## Le studio audio

La capture Studio utilise un profil de démonstration. Les courbes et le délai HTTP proviennent d’un essai local sur PC. Météo fournie par [Open-Meteo](https://open-meteo.com/). Changez de page par grand balayage horizontal.

| Page | Commandes |
| --- | --- |
| Cockpit | Lecteur, volume général, micro et raccourcis Discord |
| Mixeur | Niveau et sourdine par application, choix des périphériques Windows |
| Soundboard | Pads, volume des sons et arrêt général |

### Retour micro et Discord

La V0.5 propose un **retour micro au casque**, réglable depuis le mixeur. Le [pilote WaveRT 0.6.1](driver/README.md) et son intégration Windows sont en cours de validation. Le pilote reste absent de l’installateur public.

### Nouveaux widgets

Affichez la charge CPU, la RAM et les mesures de votre GPU NVIDIA dans **Performances**. Avec **Fenêtre**, choisissez sur le PC une application à partager avec vos appareils autorisés. Certaines applications réduites ne fournissent que leur dernière image. [Voir les 23 idées de widgets inspirées du XENEON EDGE](docs/xeneon.md).

### Découper un son

Dans **Sons**, cliquez sur les ciseaux, écoutez la sélection et créez un pad. Le fichier d’origine est conservé.

![Découpe WAV dans la bibliothèque](docs/trim.png)

## Un écran à votre mesure

<table>
<tr><td width="33%" valign="top"><img src="docs/portrait.png" alt="Disposition portrait sur téléphone"></td>
<td valign="top">

### 01　Musique

La pochette, le titre et l’artiste suivent la session multimédia Windows, y compris Spotify. Touchez les commandes pour changer de piste. Si la session ne fournit pas de visuel, un disque prend le relais.

### 02　Soundboard

Déposez un fichier audio sur l’éditeur. Un pad apparaît sur le téléphone. Réglez son niveau, choisissez une lecture simple, en boucle, par maintien ou par interrupteur. Jusqu’à 16 pads peuvent jouer ensemble.

### 03　Contrôle audio

Réglez le volume Windows par glissement, coupez le micro ou changez la sortie des pads depuis le PC. Les états se synchronisent entre les appareils autorisés.

</td></tr>
</table>

## Dans l’éditeur

Les catégories de l’inspecteur dépendent du widget sélectionné.

| Geste | Résultat |
| --- | --- |
| Glisser sur un autre widget | Changer l’ordre de placement |
| Colonnes et lignes | Ajuster la taille de 1 × 1 à 5 × 4 |
| Grand balayage horizontal | Changer de page |
| Passer en portrait | Conserver les cinq colonnes ou choisir deux colonnes dans Général |
| Choisir un fond et un accent | Couleur, photo, voile et texte adaptés à chaque touche |
| Choisir une animation | Pression, pulsation, lueur, rebond, onde ou aucune |


## Mises à jour

Au démarrage et depuis la roue dentée, le logiciel peut rechercher une nouvelle version stable sur GitHub. Consultez les notes puis confirmez pour lancer l’installation. [Accès et fonctionnement](docs/guide.md#mises-à-jour).

## En trois étapes

1. **PC** — Lancez [l’installateur Windows](https://github.com/Pichetdechiasso/PichetDeck/releases/download/v0.8.0/PichetDeck-0.8.0-Perso.exe) puis ouvrez PICHET DECK dans le menu Démarrer.
2. **Téléphone** — Sur le même réseau, scannez le code affiché par **Connecter**, nommez votre appareil et demandez l’accès.
3. **PC** — Autorisez la demande. Ouvrez la page **Soundboard**, puis importez votre premier son.

> [!IMPORTANT]
> Les fichiers audio et les profils restent sur le PC. L’éditeur est limité à la machine locale. Le mode HTTP convient uniquement à un réseau de confiance. La [configuration HTTPS](docs/guide.md#réseau-et-accès) utilise un certificat local.

<details>
<summary><b>Développement et architecture</b></summary>

Le serveur ASP.NET Core héberge le client React et TypeScript. NAudio lit les sons et Windows Media Control fournit les métadonnées. Le téléphone reçoit les changements par WebSocket. Aucune connexion à un service Spotify externe n’est nécessaire.

```powershell
./scripts/build.ps1 -Clean
./scripts/installer.ps1 -SkipBuild
./scripts/personal.ps1
dotnet run --project tests
node tests/smoke.mjs
./scripts/run.ps1
```

[Architecture](docs/architecture.md) · [Feuille de route](ROADMAP.md) · [Détails de compilation](docs/guide.md#développement)

</details>
