![Pichet Deck · Télécommande tactile Windows](docs/banner.svg)

<div align="center">

**Le son du PC, au bout des doigts.**  
Composez votre écran sur Windows. Scannez le QR code. Pilotez le PC depuis le navigateur du téléphone.

[**↓ Télécharger la V0.3 pour Windows x64**](https://github.com/Pichetdechiasso/PichetDeck/releases/tag/v0.3.0)　·　[Guide](docs/guide.md)　·　[Changements](CHANGELOG.md)　·　[Tests](docs/validation.md)

</div>

![Télécommande en paysage avec la pochette de la session média Windows](docs/cockpit.png)

## Le studio audio

![Mixeur Windows et sélection des périphériques](docs/mixer.png)

| Page | Commandes |
| --- | --- |
| Cockpit | Lecteur, volume général, micro et raccourcis Discord |
| Mixeur | Niveau et sourdine par application, choix des périphériques Windows |
| Soundboard | Pads, volume des sons et arrêt général |

### Votre voix et vos sons dans la même entrée

Choisissez **Micro virtuel** sur le PC, sélectionnez votre micro et activez le mix. Dans Discord, choisissez **CABLE Output** en entrée. Le pilote Windows standard [VB-CABLE de VB-Audio](https://www.vb-cable.com/) est fourni dans l’archive. VB-CABLE est un donationware, toutes les participations sont bienvenues. [Configurer le micro virtuel](docs/guide.md#micro-virtuel-et-discord).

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

![Aperçu de l’éditeur Windows, de la bibliothèque et des poignées de taille](docs/studio.png)

| Geste | Résultat |
| --- | --- |
| Glisser le widget | Position libre sur la page |
| Tirer un coin | Redimensionnement dans les deux axes |
| Approcher un bord ou un centre | Alignement à 5 pixels près, désactivable avec Alt |
| Maintenir **Maj** | Alignement par pas de 5 % |
| Basculer entre portrait et paysage | Deux dispositions indépendantes |
| Choisir un fond et un accent | Couleur, photo, voile et texte adaptés à chaque touche |
| Choisir une animation | Pression, pulsation, lueur, rebond, onde ou aucune |

![Exemple de couleurs et de placement personnalisés](docs/styles.png)

## Mises à jour

La roue dentée permet de vérifier la dernière version privée sur GitHub puis de lancer sa mise à jour après confirmation. [Accès et fonctionnement](docs/guide.md#mises-à-jour).

## En trois étapes

1. **PC** — Décompressez [l’archive Windows](https://github.com/Pichetdechiasso/PichetDeck/releases/tag/v0.3.0) et ouvrez `PichetDeck.exe`. Gardez les fichiers du dossier ensemble.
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
