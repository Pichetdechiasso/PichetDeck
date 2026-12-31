# PICHET DECK Audio · prototype 0.5

Pilote WaveRT PortCls pour Windows 11 x64 (build 22000 ou supérieur). Le rendu PICHET DECK Mix alimente la capture PICHET DECK Microphone. Un seul adaptateur ROOT\PichetAudio et un flux par sens. PCM stéréo 16 bits, 48 kHz. Le tampon circulaire de 100 ms écarte les données les plus anciennes en cas de saturation et sert du silence en cas de manque. La voix et les pads sont mélangés en espace utilisateur. Aucune installation automatique.

**Développement uniquement.** Le catalogue est non signé. Il faut une [signature Microsoft](https://learn.microsoft.com/en-us/windows-hardware/drivers/install/kernel-mode-code-signing-policy--windows-vista-and-later-) pour la distribution normale. Conserver les protections Windows. Le ZIP applicatif ne charge aucun pilote. Aucun essai noyau sur la machine de travail.

## Horloge WaveRT 0.5

Le compteur conserve la fraction de trame entre deux mesures du compteur de performance Windows. Les déplacements restent des multiples de quatre octets. L’arrêt réinitialise le reste. Une interruption exceptionnelle est plafonnée à dix minutes pour borner les calculs. Le test hôte vérifie 100 000 intervalles de durée variable et deux longues interruptions. Ces contrôles ne valident pas encore la cadence du noyau en temps réel.

## Reconstruction

Windows x64, Visual Studio Build Tools avec MSVC x64 et SDK Windows 10.0.26100.0. Extraire le paquet NuGet [Microsoft.Windows.WDK.x64 10.0.26100.6584](https://www.nuget.org/packages/Microsoft.Windows.WDK.x64/10.0.26100.6584) comme archive puis, depuis la racine du dépôt, exécuter dans PowerShell.

~~~powershell
./scripts/driver.ps1 -Kit "C:\chemin\vers\wdk\c"
~~~

Le script teste la file PCM et le bus sur l’hôte, compile le .sys en x64, contrôle l’INF avec InfVerif /w et produit le catalogue avec Inf2Cat dans driver/out/pkg. Le test du tampon ne mesure pas la latence de bout en bout.

## Avant distribution

Valider sur une machine de laboratoire Windows 11 avec paquet approuvé. Vérifier création et suppression du nœud racine, énumération des deux broches, droits, silence après arrêt, protections de contenu, dérive d’horloge, reprise après veille et désinstallation. Tester l’entrée dans Discord avec le micro physique et les pads, puis réaliser les validations HLK, la signature et l’installateur. Les autres applications qui écrivent sur la sortie virtuelle sont aussi audibles sur cette entrée.

## Origine et licence

Adaptation de [Microsoft SimpleAudioSample](https://github.com/microsoft/Windows-driver-samples/tree/bc620750290b6bd463a8168ade5e54255ab9cac7/audio/simpleaudiosample). Les fichiers du pilote, y compris les adaptations PICHET DECK, sont distribués sous [MS-PL](LICENSE-MS-PL.txt). Les notices d’origine sont conservées. Les changements portent notamment sur les noms et le paquet INF, les formats, le transport PCM en mémoire et le remplacement de la génération du signal et de l’écriture de fichiers.

