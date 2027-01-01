![Pichet Deck · Télécommande tactile Windows](docs/banner.svg)

<div align="center">

**Le son du PC, au bout des doigts.**  
Composez votre écran sur Windows. Scannez le QR code. Pilotez le PC depuis le navigateur du téléphone.

[**↓ Installer PICHET DECK 0.6.9 · Perso · Windows x64**](https://github.com/Pichetdechiasso/PichetDeck/releases/download/v0.6.9/PichetDeck-0.6.9-Perso.exe)　·　[Guide](docs/guide.md)　·　[Changements](CHANGELOG.md)　·　[Tests](docs/validation.md)

</div>

## V0.6.9 · OBS Studio et transitions

Dans Paramètres → Général → OBS Studio, connectez le serveur WebSocket local d’OBS. Ajoutez les widgets depuis Médias et chat.

- OBS Studio commande la scène, le direct, l’enregistrement, la pause, la caméra virtuelle et la sauvegarde du replay actif.
- Retour OBS affiche la scène Programme en images successives, sans son, avec indicateurs de direct et d’enregistrement. L’aperçu est accessible aux appareils associés lorsque le widget figure dans le profil actif.
- Le changement de page suit le sens du balayage pendant 180 ms et respecte la réduction des animations.

Le mot de passe OBS reste en mémoire pour la session. Version Windows x64 publiée sans tests. Installateurs non signés. L’installateur Perso propose le téléchargement officiel de VB-CABLE si nécessaire.

Dans **Fond de page**, réglez **Opacité du fond des widgets** de 0 à 100 % sans atténuer les textes et icônes. Réglage enregistré par page.

Dans **Fond de page → Image ou vidéo**, importez une boucle MP4 ou WebM de 32 Mo maximum. La vidéo reste muette derrière les widgets. Ajustez le voile pour garder les commandes lisibles. MP4 H.264 recommandé pour les téléphones. Version publiée sans tests.

![Tutoriel tactile de navigation](docs/swipe065.png)

Balayez vers la gauche ou la droite pour changer de page. Le point vert ouvre les options et permet de revoir le geste. Retrouvez les [mesures de latence et le suivi de l’audit](docs/validation.md).

### Console de contrôle

*Captures de la console et de l’installation réalisées en V0.6.4.*

![Cockpit Studio et réglage de la case de départ](docs/editor064.png)

Placez une touche en la glissant ou sélectionnez sa case dans l’inspecteur. Le cadran gradué suit le volume du PC. Les curseurs du mixeur règlent chaque application et le retour casque indépendamment du son transmis à Discord.

| Mixeur vertical | Mixeur horizontal |
| --- | --- |
| ![Pistes verticales](docs/mixer064.png) | ![Pistes horizontales](docs/rows064.png) |

*Les noms des applications et périphériques sont anonymisés.*

### Installation

L’**EXE Perso** contient PICHET DECK. Si VB-CABLE manque, il propose de télécharger le programme officiel depuis [VB-Audio](https://vb-audio.com/Cable/). Décochez cette option pour continuer hors ligne. Pour installer uniquement PICHET DECK, utilisez [l’EXE standard](https://github.com/Pichetdechiasso/PichetDeck/releases/download/v0.6.9/PichetDeck-0.6.9-Setup.exe). Les deux fichiers sont non signés.

Après installation de VB-CABLE, redémarrez Windows. Dans **Micro virtuel**, choisissez votre micro pour transmettre votre voix. Dans Discord, sélectionnez **CABLE Output**.

[Notes de version et téléchargements](https://github.com/Pichetdechiasso/PichetDeck/releases/tag/v0.6.9)

| Choix du routage dans Perso | Installation standard |
| --- | --- |
| ![Choix du pilote](docs/perso064.png) | ![Installation Windows](docs/install064.png) |

[Revue de la version et limites connues](docs/audit-064.md)

## Personnalisation

Réorganisez la grille sur cinq colonnes et quatre lignes. Importez vos icônes PNG ou GIF depuis l’inspecteur. La roue dentée regroupe les périphériques, le retour casque, les options tactiles et les mises à jour. La première configuration vérifie votre installation et vous permet de tester le son.

![Vérifications de départ](docs/setup064.png)

Le programme d’installation EXE ajoute un raccourci au menu Démarrer de votre compte. Il ne contient aucun pilote non signé. Le pilote expérimental PICHET DECK reste en développement. L’installateur lui-même ne porte pas de signature Authenticode.

## V0.5 · Dix nouveaux widgets

![Courbes de performance, calendrier, chrono et état de la connexion](docs/widgets05.png)

| Usage | Widgets |
| --- | --- |
| Suivre le PC | Courbes CPU, RAM et GPU · Ping du téléphone vers le PC |
| Gérer son bureau | Lanceur local · Bannières Windows expérimentales |
| Organiser sa journée | Calendrier mensuel · Chronomètre synchronisé · Météo |
| Regarder et lire | YouTube · Chat Twitch · Page web HTTPS |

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

1. **PC** — Lancez [l’installateur Windows](https://github.com/Pichetdechiasso/PichetDeck/releases/download/v0.6.9/PichetDeck-0.6.9-Perso.exe) puis ouvrez PICHET DECK dans le menu Démarrer.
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
