# Revue de PICHET DECK 0.6.4

## Ce que l’on peut vérifier

| Question | Constat et décision | Vérification |
| --- | --- | --- |
| Les touches restent-elles accessibles sur un petit écran ? | Le cadran utilise la taille de sa case. Les commandes de transport conservent une zone de contact plus grande sur les widgets étroits. | Chrome sur PC, 360 × 800, 390 × 844 et 430 × 932 dans les deux orientations. Contrôle du débordement horizontal et du zoom. |
| Peut-on placer un widget sans le glisser ? | Le sélecteur 5 × 4 désactive les départs qui débordent et surligne l’emprise choisie. | Glisser vers la case 20, annuler, rétablir, choisir la case 17 et vérifier la ligne sur le second client. |
| L’état du mix est-il compréhensible ? | Rouge réservé aux erreurs ou coupures. La source et la destination sont explicites. Le micro physique demande un choix de l’utilisateur. | Signal synthétique de 973 Hz reçu sur le câble à 48 kHz. Test séparé du gain et de la coupure du retour local. |
| Que se passe-t-il après une interruption ? | Le serveur retente le routage après deux secondes, puis temporise les tentatives suivantes. Il conserve l’identifiant du micro choisi. | Revue de la logique et tests du pont audio. Débranchement USB et veille prolongée à valider sur matériel. |
| Deux clients peuvent-ils écraser les préférences ? | Les mises à jour partielles sont fusionnées sous verrou. Deux écritures du même réglage restent départagées par ordre de réception. | Test de conservation du niveau et de la coupure lors de la modification des animations. |
| Qui peut piloter le PC ? | L’administration reste sur le bouclage. L’appairage est temporaire, approuvé et révocable. Les actions sont validées sur le serveur. | Tests des refus anonymes, de la relecture du jeton, des commandes inconnues et de l’accès aux ressources. |
| Quel est le coût du déclenchement ? | Une requête de pad a mesuré environ 22 ms sur ce PC. Les relevés du matériel restent conditionnés par les widgets actifs. | Temps HTTP sur la même machine. Cette valeur ne mesure ni le Wi-Fi réel, ni la sortie sonore, ni une cadence d’affichage. |
| Peut-on distribuer la mise à jour ? | Le nom du paquet standard et les identifiants de mise à niveau WiX sont conservés. Le téléchargement est plafonné à 256 Mio et les métadonnées à 2 Mio. | Comparaison du MSI embarqué, inventaire de 664 fichiers, raccourci et détection de la version 0.6.3. |
| Quelles dépendances restent nécessaires ? | Le logiciel est autonome pour l’usage local. Discord utilise un périphérique compatible. Le lanceur Perso peut télécharger VB-CABLE séparément. | Contrôle d’intégrité du paquet officiel et de son exécutable. Les audits NuGet et npm de production n’ont signalé aucune vulnérabilité connue au moment de la revue. |

## Risques à suivre

1. Les EXE ne portent pas de signature Authenticode. Le SHA-256 publié par GitHub contrôle l’intégrité du fichier, sans établir une identité indépendante de l’éditeur. Prévoir une signature de distribution et une mise à niveau automatisée en machine virtuelle.
2. Le réseau utilise HTTP local. Réserver le service à un réseau privé de confiance. Ajouter la prise en charge de certificats locaux avant usage sur un réseau partagé non fiable.
3. Un appel Discord réel, Safari sur iPhone, Chrome sur Android, la sortie de veille et le débit sur Wi-Fi congestionné restent à mesurer. Vérifier en priorité la taille tactile des widgets 1 × 1 en portrait.
4. Le pilote maison reste en laboratoire. Aucun pilote noyau PICHET DECK n’est installé. La mise à jour intégrée utilise uniquement le paquet standard.

Cette revue couvre les chemins de fonctionnement indiqués. Elle ne constitue pas un audit de sécurité indépendant.
