# PICHET DECK Audio · candidat 0.6.1

Pilote WaveRT PortCls pour Windows 11 x64 (build 22000 ou supérieur). Le rendu PICHET DECK Mix alimente la capture PICHET DECK Microphone. Un seul adaptateur ROOT\PichetAudio et un flux par sens. PCM stéréo 16 bits, 48 kHz. Le tampon circulaire de 100 ms écarte les données les plus anciennes en cas de saturation et sert du silence en cas de manque. La voix et les pads sont mélangés en espace utilisateur. La préversion publique 0.6.0 ne contient pas le pilote.

**Développement uniquement.** Le catalogue est non signé. Il faut une [signature Microsoft](https://learn.microsoft.com/en-us/windows-hardware/drivers/install/kernel-mode-code-signing-policy--windows-vista-and-later-) pour la distribution normale. Conserver les protections Windows. L’installateur public ne charge aucun pilote. Aucun essai noyau sur la machine de travail.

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

## Intégration en préparation

1. Depuis la racine, lancer ./scripts/driver.ps1 sur la machine de compilation. Le pilote et le programme natif PichetDevice.exe sont compilés séparément. Le test hôte couvre aussi la reprise de capture après un arrêt de lecture supérieur à 100 ms pendant que le rendu continue.
2. ./scripts/audio-cab.ps1 prépare driver/out/PichetAudio.cab avec INF, SYS et PDB. Ajouter -Thumbprint suivi de l’empreinte publique du certificat autorisé disponible dans le magasin personnel pour signer le CAB. Ne jamais déposer de clé dans le dépôt. Ce CAB sert à la préparation des essais. Sa signature éditeur seule ne valide pas le pilote.
3. Effectuer les essais sur machine dédiée, préparer les résultats HLK et suivre le [parcours de signature Microsoft](https://learn.microsoft.com/windows-hardware/drivers/dashboard/driver-signing-offerings). Conserver le paquet retourné dans un dossier de compilation contrôlé.
4. Après validation, lancer ./scripts/installer.ps1 -AudioPackage C:\Build\Signed\PichetAudio avec les fichiers INF, SYS et CAT retournés. La compilation contrôle le catalogue via SignTool /kp pour les deux fichiers et compare l’INF avec la source. Sans ce paramètre, la compilation reste applicative.
5. Le chemin conditionnel WiX prévoit une élévation Windows sur x64 build 22000 ou supérieur, la création du périphérique ROOT, puis le retrait de cette instance à la désinstallation. Le paquet peut rester dans le magasin Windows. La détection d’une instance existante ne met pas à niveau son pilote. Vérifier la première installation, le refus UAC, le redémarrage, la réparation et la suppression avant publication.

Le composant WiX a été compilé en bibliothèque uniquement. Aucun essai noyau ou installation réelle. Ne pas redistribuer le CAB de préparation.

## Origine et licence

Adaptation de [Microsoft SimpleAudioSample](https://github.com/microsoft/Windows-driver-samples/tree/bc620750290b6bd463a8168ade5e54255ab9cac7/audio/simpleaudiosample). Les fichiers du pilote, y compris les adaptations PICHET DECK, sont distribués sous [MS-PL](LICENSE-MS-PL.txt). Les notices d’origine sont conservées. Les changements portent notamment sur les noms et le paquet INF, les formats, le transport PCM en mémoire et le remplacement de la génération du signal et de l’écriture de fichiers.

