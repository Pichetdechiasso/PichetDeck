# 0.8.0 · Industrial Premium

Version Windows x64 locale. Tests dans docs/validation.md. Le schéma 6 est conservé avec les champs facultatifs Style et Strips. Tester la personnalisation et la reconnexion avec PICHET_MIX_BINARY=dist/0.8.0/release/PichetDeck.exe et node tests/mixer.mjs. Les scénarios multi-pages doivent cibler la feuille visible. À valider sur téléphone physique, Wi-Fi et OBS avec caméra réelle. Ne pas remplacer les liens publics tant que la version correspondante n’est pas publiée.

# 0.7.1 · Twitch et mixeur OBS

OBS se reconnecte avec obs.dpapi, protégé par compte Windows. Le partage vidéo se réactive sur opt-in dans le navigateur hôte. Tester la réduction avec PICHET_TEST_TRAY=1 et le flux avec node tests/studio70.mjs. Le JPEG se limite à une requête toutes les 84 ms par tuile.

Lancer dotnet build tests -c Release puis node tests/mixer.mjs. PICHET_LIVE_TWITCH=1 remplace le chat simulé par une connexion en lecture seule. La seconde connexion OBS écoute InputVolumeMeters lorsque le profil contient obsMixer. Les gains sont relus toutes les 1,5 s sur les 96 premières entrées. Pour le suivi matériel, mesurer OBS Studio réel, téléphone Wi-Fi et WebView2 réduit. Voir docs/validation.md.

# 0.7.0 · Studio

Lire docs/validation.md pour les benchmarks et les limites. La suite tests/studio70.mjs lance un serveur isolé, un simulateur OBS et une caméra synthétique. Le script utilise la DLL des tests compilée en Release. Ne pas publier de capture contenant une vraie session média. Les nouvelles captures docs/studio70.png et docs/remote70.png utilisent la mire générée.

Suite à prioriser : isoler le retard du premier rendu sur un téléphone physique, valider la caméra virtuelle OBS depuis WebView2 et Safari, puis contrôler le comportement lors d’un changement réel de casque. Les exécutables ne sont pas signés. La grille par profil reste dans le schéma 6, avec copie deck.json.pre-0.7 au premier lancement. Éviter de rouvrir les grilles étendues dans un ancien éditeur.

# 0.6.9 · OBS Studio et transitions

Dans Paramètres → Général → OBS Studio, connectez le serveur WebSocket local d’OBS. Ajoutez les widgets depuis Médias et chat.

- OBS Studio commande la scène, le direct, l’enregistrement, la pause, la caméra virtuelle et la sauvegarde du replay actif.
- Retour OBS affiche la scène Programme en images successives, sans son, avec indicateurs de direct et d’enregistrement. L’aperçu est accessible aux appareils associés lorsque le widget figure dans le profil actif.
- Le changement de page suit le sens du balayage pendant 180 ms et respecte la réduction des animations.

Le mot de passe OBS reste en mémoire pour la session. Version Windows x64 publiée sans tests. Installateurs non signés. L’installateur Perso propose le téléchargement officiel de VB-CABLE si nécessaire.

## Intégration initiale · OBS Studio et transitions

Widget OBS Studio dans Médias et chat. Connexion WebSocket locale volontaire dans Paramètres → Général. Transition directionnelle de 180 ms avec respect de la réduction des animations.

PICHET_TEST_OBS=1 avec dotnet run --project tests -c Release lance un serveur simulé isolé. Authentification et commandes vérifiées en simulation. Chrome 844 × 390 vérifié avec état simulé. Reste à valider sur téléphone et OBS réels.

# 0.6.8 · Opacité des widgets

Dans **Fond de page**, réglez **Opacité du fond des widgets** de 0 à 100 % sans atténuer les textes et icônes. Réglage enregistré par page. Version sans tests.

# 0.6.7 · Fonds vidéo

Import MP4 et WebM par page, lecture muette en boucle, voile ajustable et accès authentifié avec requêtes partielles. Version publiée sans tests.

# 0.6.6 · Stable

Bridge.RefreshReturn prépare le retour local par défaut. Les sorties numérotées utilisent WaveOut. Voir docs/validation.md pour poursuivre les mesures sous 100 ms sur VB-CABLE. Vérifier ensuite les changements de casque physique et le trajet téléphone vers Discord.

# 0.6.5 · Stable

Voir docs/validation.md et docs/guide.md. Mesurer la latence avec PICHET_LATENCY=1 sur un câble dédié, puis effacer la variable avant la suite habituelle. Le scénario docs/upgrade-workflow.yml reste inactif faute de droit workflow sur GitHub. Les EXE restent non signés.

# 0.6.4 · Stable

Interface dans console.css, sélection 5 × 4 dans Editor, réglages partiels dans Preferences, reconnexion dans Engine, thème WiX Console.xml et choix du pilote dans Options.cs. Consulter docs/audit-064.md pour les vérifications et risques résiduels. Publier le Setup en conservant son nom pour les clients précédents. Générer Perso avec scripts/personal.ps1.

# 0.6.3 · Personnelle

Le profil Studio s’ouvre sur Cockpit à la première installation. Glissez un widget vers une case ou choisissez sa case de départ dans Placement et actions. En cas de chevauchement, le widget déplacé garde sa place et les autres repassent en placement automatique. Le redimensionnement réactive le placement automatique. Le mode portrait à deux colonnes ignore les positions fixes.

Choisissez Horizontal ou Vertical dans les dimensions du mixeur d’applications. En mode vertical, balayez les pistes latéralement. Activez le retour des sons dans Micro virtuel pour régler son niveau depuis le mixeur. Ce niveau contrôle uniquement votre écoute locale pendant le routage virtuel. Évitez de choisir le câble comme sortie locale. La vague tactile passe sous les touches à 45 % d’opacité.

# 0.6.2 · Préversion

Détection automatique de VB-CABLE, onde tactile et bulle de valeur sur les curseurs. Demande de plein écran au premier geste compatible. Dans Micro virtuel, choisissez votre micro pour transmettre votre voix. Dans Discord, sélectionnez CABLE Output. Le pilote de laboratoire reste exclu de la distribution.

# Pilote 0.6.1 en développement

Voir driver/README.md. CAB local non signé. Essais noyau, signature Microsoft et validation du bundle complet en attente. Application publique inchangée.

# Relais 0.6.0

Schéma 6, préférences PC séparées, assistant et grille 5 × 4. Voir docs/guide.md. Générer avec ./scripts/installer.ps1 puis contrôler via ./tests/package.ps1. Conserver les deux UpgradeCode WiX pour les mises à niveau. GitHub latest ne distribue que les versions stables. Tester la migration EXE sur une VM et le pilote signé sur machine dédiée avant diffusion stable.

# Relais 0.5.0

Version publique de test dans dist/0.5.0/release. Le profil passe au schéma 5 avec copie deck.json.pre-0.5. L’éditeur utilise WebView2 dans Tray.cs. Voir docs/guide.md et docs/validation.md. Le pilote reste un prototype de laboratoire. Priorités suivantes, vérifier les bannières sur des versions différentes de Windows, tester les lecteurs distants sur téléphone HTTPS et valider le pilote sur machine dédiée.

# Relais 0.4.0

Dépôt public confirmé par le propriétaire. Préversion Windows dans dist/release. Voir docs/validation.md pour les vérifications, docs/guide.md pour le déploiement, driver/README.md pour le WDK. Serveur au port 8750 et test isolé sur 18750. Le bouton GitHub regarde uniquement la dernière stable et fonctionne sans CLI.

La grille v4 remplace le canevas libre. Sauvegarde deck.json.pre-0.4 avant migration. Les nouveaux widgets sont dans Extras.tsx, les sources dans Performance.cs et Sharing.cs. Le retour casque utilise une instance Bridge séparée et ne démarre que depuis le PC. Les pilotes tiers ne sont plus livrés. Le pilote WaveRT maison reste un prototype non signé à tester en laboratoire. Aucun résultat de conversation Discord ou d’écoute physique revendiqué. La priorité suivante est la validation noyau puis la distribution signée.

## Historique antérieur

# Relais V0.3

Lire docs/guide.md et docs/validation.md. Le dépôt privé conserve le code et publie le ZIP Windows autonome. Ne pas inclure les données locales. Le script de build vérifie et incorpore le paquet standard VB-CABLE sans modification, avec les mentions de donationware. Aucun mode Discord Web. La fenêtre Discord Windows doit être ouverte pour les raccourcis.

Les profils 1 et 2 migrent vers 3 par upgrade dans model.ts, avec sauvegarde préalable du JSON dans Program.cs. Ne pas activer un microphone réel dans les tests. PICHET_TEST_CABLE=1 ouvre une sortie silencieuse et PICHET_TEST_GITHUB=1 contrôle la dernière release. Les futures archives doivent s’appeler PichetDeck-X.Y.Z-win-x64.zip et être publiées sous un tag vX.Y.Z. L’outil de mise à jour compare les versions et l’empreinte fournie par GitHub et extrait dans un dossier utilisateur distinct. Attention aux anciennes fenêtres d’éditeur encore ouvertes.

# Relais V0.2

Le profil chargé en v1 conserve sa disposition automatique et est enregistré en v2 à la première sauvegarde. Board.tsx calcule les boîtes automatiques puis fige les positions de l’orientation éditée lors du premier déplacement. Coordonnées et taille en pourcentage. Les calques dépendent de l’ordre des pads. Auto réinitialise toute l’orientation. Design.tsx expose les couleurs, images et animations. Les images sont des JPEG privés sous %LOCALAPPDATA%/PichetDeck et les exports JSON n’incluent pas les médias.

La session Windows fournit la pochette. Controls conserve une miniature en mémoire, chargée par /art/{id} avec les mêmes contrôles d’accès que pour les fonds. Les captures GitHub doivent exclure les QR d’appairage et les données de connexion. Le dépôt GitHub Pichetdechiasso/PichetDeck doit rester privé.

Compiler après fermeture de release. Le SDK local est sous ~/.pichet-dotnet. Les tests isolent les données avec PICHET_DATA. La variable PICHET_BINARY du test Chrome peut désigner ../preview/PichetDeck.exe. Couverture et limites dans docs/validation.md. Restent l’essai sur appareil physique, le transport de médias dans les exports, la purge des images inutilisées et la gestion de plusieurs éditeurs concurrents.
