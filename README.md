![Pichet Deck · Télécommande tactile Windows](docs/banner.svg)

<div align="center">

**Le son du PC, au bout des doigts.**  
Composez votre écran sur Windows. Scannez le QR code. Pilotez le PC depuis le navigateur du téléphone.

[**↓ Télécharger la préversion V0.5 pour Windows x64**](https://github.com/Pichetdechiasso/PichetDeck/releases/tag/v0.5.0)　·　[Guide](docs/guide.md)　·　[Changements](CHANGELOG.md)　·　[Tests](docs/validation.md)

</div>

![Télécommande en paysage du profil Studio](docs/cockpit.png)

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

La V0.5 propose un **retour micro au casque**, réglable depuis le mixeur. Notre [pilote WaveRT](driver/README.md) est en développement. La nouvelle entrée Discord nécessite un pilote signé et reste indisponible sur une installation standard. Si vous utilisez le routage de la V0.3, conservez cette version.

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

![Éditeur et grille automatique](docs/studio.png)

*Aperçu de la grille introduite en V0.4.*

| Geste | Résultat |
| --- | --- |
| Glisser sur un autre widget | Changer l’ordre de placement |
| Colonnes et lignes | Ajuster la taille de 1 × 1 à 4 × 3 |
| Grand balayage horizontal | Changer de page |
| Passer en portrait | Recomposer la grille sur deux colonnes |
| Choisir un fond et un accent | Couleur, photo, voile et texte adaptés à chaque touche |
| Choisir une animation | Pression, pulsation, lueur, rebond, onde ou aucune |


## Mises à jour

La roue dentée permet de vérifier la dernière version stable sur GitHub puis de lancer sa mise à jour après confirmation. [Accès et fonctionnement](docs/guide.md#mises-à-jour).

## En trois étapes

1. **PC** — Décompressez [l’archive Windows](https://github.com/Pichetdechiasso/PichetDeck/releases/tag/v0.5.0) et ouvrez `PichetDeck.exe`. Gardez les fichiers du dossier ensemble.
2. **Téléphone** — Sur le même réseau, scannez le code affiché par **Connecter**, nommez votre appareil et demandez l’accès.
3. **PC** — Autorisez la demande. Ouvrez la page **Soundboard**, puis importez votre premier son.

> [!IMPORTANT]
> Les fichiers audio et les profils restent sur le PC. L’éditeur est limité à la machine locale. Le mode HTTP convient uniquement à un réseau de confiance. La [configuration HTTPS](docs/guide.md#réseau-et-accès) utilise un certificat local.

<details>
<summary><b>Développement et architecture</b></summary>

Le serveur ASP.NET Core héberge le client React et TypeScript. NAudio lit les sons et Windows Media Control fournit les métadonnées. Le téléphone reçoit les changements par WebSocket. Aucune connexion à un service Spotify externe n’est nécessaire.

```powershell
./scripts/build.ps1 -Clean
dotnet run --project tests
node tests/smoke.mjs
./scripts/run.ps1
```

[Architecture](docs/architecture.md) · [Feuille de route](ROADMAP.md) · [Détails de compilation](docs/guide.md#développement)

</details>
