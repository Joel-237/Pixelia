# THE PRIVATE PROTOCOL — White Edition

*A story written especially for you.*

Une expérience web romantique en six séquences, 100 % statique (HTML + CSS + JavaScript), sans backend, sans compte, sans collecte de données. Elle s'ouvre depuis un simple lien WhatsApp et se termine par une réponse que **elle** envoie elle-même, préremplie, sur ton WhatsApp.

---

## 1. Ce qu'il te reste à faire (3 étapes)

1. **Ajouter tes 4 photos** → dossier `assets/images/` (§ 3)
2. **Ajouter tes musiques** → dossiers `assets/music/…` puis les lister dans `js/config.js` (§ 4)
3. **Relire/ajuster les textes et les légendes** → `js/config.js` (§ 5)

Puis tester (§ 6) et publier (§ 7).

Sans photos ni musiques, le site fonctionne déjà : un cadre rose discret remplace chaque photo manquante, et le silence reste total (aucun message d'erreur).

---

## 2. Structure du projet

```
THE-PRIVATE-PROTOCOL/
├── index.html              Les 5 séquences (squelette + fonds SVG dessinés à la main)
├── css/
│   ├── style.css           Palette, typographie, composants, compositions d'arrière-plan
│   ├── animations.css      Transitions de séquence, apparitions, micro-animations
│   └── responsive.css      Petits écrans, tablettes, ordinateurs (recomposés, pas étirés)
├── js/
│   ├── config.js           ★ LE fichier à modifier : textes, photos, musiques, WhatsApp
│   ├── audio.js            Gestionnaire audio indépendant (musiques, fondus, effets)
│   ├── interactions.js     Galerie, formulaire final, commandes du son, lien WhatsApp
│   └── app.js              Chef d'orchestre : enchaînement des séquences
└── assets/
    ├── images/             photo-01.jpg … photo-04.jpg   (à fournir)
    ├── music/              intro/ access/ memories/ message/ birthday/ finale/   (à fournir)
    └── sounds/             effets sonores optionnels (sinon générés automatiquement)
```

Les six séquences : **01 The Invitation** → **02 Private Access** → **03 Our Little Memories** → **04 A Message For You** → **05 Joyeux anniversaire** (montage des 4 photos, confettis doux, signé de toi) → **06 Our Next Chapter**.

---

## 3. Ajouter les quatre photos

1. Nomme-les exactement `photo-01.jpg`, `photo-02.jpg`, `photo-03.jpg`, `photo-04.jpg`.
2. Dépose-les dans `assets/images/` (elles remplacent les emplacements vides).
3. Conseils :
   - Format **JPG**, **1200 à 1800 px** sur le grand côté, **moins de 400 Ko** chacune (le site sera ouvert sur téléphone, en 4G).
   - Portrait **ou** paysage : les photos ne sont **jamais déformées ni recadrées**, elles s'affichent dans leur proportion d'origine.
   - Redresse-les avant (une photo prise au téléphone peut contenir une rotation EXIF ; les navigateurs modernes la respectent).
4. Légendes et descriptions d'accessibilité : dans `js/config.js`, section `photos` (champs `caption` et `alt`).
   Les légendes par défaut sont volontairement neutres (« Un instant à nous. »…) — **remplace-les par de vrais détails que vous seuls connaissez**, c'est ce qui fera la différence.

Pour changer un nom de fichier ou de dossier, modifie simplement `src` dans `config.js`.

---

## 4. Ajouter les musiques

Chaque séquence a **sa propre catégorie** (la 05 « anniversaire » a la sienne ; si tu ne mets rien dedans, c'est la musique de la séquence 04 qui continue — rien à faire) :

| Séquence | Dossier | Ambiance conseillée |
|---|---|---|
| 01 Invitation | `assets/music/intro/` | mystérieuse, douce, élégante |
| 02 Private Access | `assets/music/access/` | légère, un peu électronique, amusante |
| 03 Memories | `assets/music/memories/` | chaleureuse, émotionnelle |
| 04 Message | `assets/music/message/` | douce, romantique |
| 05 Anniversaire | `assets/music/birthday/` | joyeuse, lumineuse, tendre |
| 06 Final | `assets/music/finale/` | cinématique, chaleureuse |

**Étapes**
1. Dépose tes fichiers (`.mp3` conseillé, `.m4a` possible) dans les dossiers.
2. Ouvre `js/config.js`, section `audio.music`, et écris leurs noms **exacts** :
   ```js
   intro: [
     "assets/music/intro/mon-morceau-1.mp3",
     "assets/music/intro/mon-morceau-2.mp3"
   ],
   ```
   Tu peux en mettre 1, 3, 10 par catégorie. Les noms sans espaces ni accents évitent les soucis.
3. Poids conseillé : mp3 **128 kbps**, soit environ 1 Mo par minute. Reste sous ~15 Mo au total pour que ça charge vite.

**Comportement**
- À chaque nouvelle séquence, un morceau de **sa** catégorie est tiré au hasard.
- Jamais deux fois de suite le même ; aucun ne revient avant que tous les autres de la catégorie aient été joués.
- Fondu de sortie complet, puis fondu d'entrée : **jamais deux morceaux en même temps**.
- Volume de départ **25 %**, réglable dans `config.js` (`initialVolume`) et par elle (curseur, mute, musique on/off, effets on/off).
- Le son démarre seulement après son **premier clic** (règle des navigateurs) : le bouton DÉCOUVRIR lance la musique d'intro, pendant une courte « ouverture de l'espace privé ».
- Un fichier introuvable est ignoré **silencieusement**.

**Effets sonores** : cinq petits sons **très doux** (ouverture, changement de séquence, validation, carillon d'anniversaire, révélation finale) sont **générés par le navigateur** — rien à fournir. Pour utiliser les tiens : dépose-les dans `assets/sounds/` et renseigne `audio.sfx` dans `config.js`.

> Les morceaux sont soumis au droit d'auteur : pour un cadeau privé envoyé à une seule personne, ça ne pose pas de problème pratique ; évite simplement de rendre le lien public.

---

## 5. Modifier les textes

**Tout** est dans `js/config.js`, section `texts` : accueil, accès privé, galerie, message, proposition, boutons, messages d'erreur, interface du son.

- `names.me` / `names.her` : prénoms. `me` est déjà réglé sur **Joël** : il signe l'écran anniversaire (« De la part de Joël »). Si tu remplis `her`, son prénom apparaît sur l'écran d'accueil (« Pour … ») et sous « Joyeux anniversaire ». `{me}` et `{her}` sont aussi remplacés dans tous les textes.
- Écran anniversaire : `texts.birthday` (titre, message court, signature, bouton). Il réutilise **les mêmes 4 photos** que la galerie.
- Message de la séquence 04 : une liste de paragraphes, révélés un à un (`{ text: "...", emphasis: true }` pour la grande ligne en italique).
- Les trois réponses de la séquence 05 sont **strictement identiques** visuellement. Le champ `whatsapp` de chacune est la phrase qui apparaîtra dans le message.
- Message WhatsApp : `whatsapp.template` (variables `{choice}`, `{message}`, `{me}`, `{her}`). Numéro : `whatsapp.number` (sans le `+`, déjà réglé sur `237690350936`).

Si tu modifies les textes des deux anecdotes (maths, photo de profil), garde leur ton affectueux : elles sont dans `texts.access.items`.

**Couleurs** : variables en haut de `css/style.css` (`--rose`, `--coral`, `--peach`, …).

---

## 6. Tester

### En local (le plus simple)
- Double-clic sur `index.html` : ça fonctionne (la musique joue ; sur ce mode, le volume est appliqué par une méthode de repli).
- **Recommandé** (comportement identique à la mise en ligne) — dans le dossier du projet :
  ```
  python3 -m http.server 8000
  ```
  puis ouvre `http://localhost:8000`. Pour la voir comme sur téléphone : outils de développement du navigateur (F12) → mode appareil mobile. Idéalement, teste aussi sur ton vrai téléphone une fois publié.

### Raccourcis de test
- `index.html?seq=5` saute directement à la séquence 5 (de 2 à 6). Utile pour relire un texte ; elle ne verra jamais ce paramètre.
- Les réglages de son sont mémorisés **sur l'appareil**. Pour repartir de zéro : navigation privée, ou vider les données du site.

### Check-list avant d'envoyer
- [ ] Les 4 photos s'affichent, dans le bon ordre, avec leurs légendes (galerie **et** montage de l'écran anniversaire)
- [ ] Chaque séquence joue une musique de **sa** catégorie
- [ ] Le curseur de volume, le mute et les interrupteurs musique/effets fonctionnent
- [ ] Les trois réponses ouvrent WhatsApp avec le bon texte (teste avec ton propre téléphone ; **n'envoie pas** le message de test)
- [ ] Le clic sur « Envoyer ma réponse » sans choix affiche la petite invitation à choisir
- [ ] Aucun texte coupé sur ton téléphone, en vertical

---

## 7. Publier en ligne (gratuit, sans backend)

Le site est un dossier de fichiers statiques : n'importe quel hébergeur convient.

### Netlify Drop (le plus rapide, ~1 minute)
1. Va sur `app.netlify.com/drop`.
2. Glisse-dépose **le dossier `THE-PRIVATE-PROTOCOL`** entier.
3. Tu obtiens un lien en `https://….netlify.app`. Dans *Site settings → Change site name* tu peux le renommer (évite un nom devinable).

### Cloudflare Pages / Vercel / GitHub Pages
- **GitHub Pages** : crée un dépôt, envoie le contenu du dossier à la racine, puis *Settings → Pages → Deploy from branch*.
- **Cloudflare Pages / Vercel** : « Upload / Deploy » du dossier, sans commande de build.

### Après la mise en ligne
- Ouvre le lien **sur ton téléphone**, en 4G, et fais tout le parcours une fois.
- Envoie le lien sur WhatsApp. La page contient `noindex` : elle n'apparaîtra pas dans Google.
- Si tu modifies un fichier après publication, republie le dossier ; si elle avait déjà ouvert le lien, un rechargement complet suffit.

---

## 8. Confidentialité

- Aucun serveur, aucune base de données, aucun traceur, aucun compte.
- Sa réponse n'est transmise **que** si elle appuie sur « Envoyer ma réponse » : WhatsApp s'ouvre avec le message **prérempli**, et c'est **elle** qui confirme l'envoi dans WhatsApp. Le site n'envoie rien tout seul et ne le prétend jamais.
- Seule connexion externe : les polices Google Fonts (sans compte). Hors ligne, des polices système élégantes prennent le relais.
- Seul stockage local : ses réglages de son (volume / mute), sur son appareil.

---

## 9. Dépannage

| Problème | Cause probable / solution |
|---|---|
| Pas de musique | Elle n'a pas encore cliqué (normal) ; ou noms de fichiers différents entre le dossier et `config.js` ; ou son coupé (icône haut-parleur). |
| Photo remplacée par un cadre rose | Le fichier est absent, mal nommé, ou son chemin dans `config.js` est faux (majuscules : `Photo-01.JPG` ≠ `photo-01.jpg` sur un hébergeur). |
| Les textes ne changent pas | Rechargement forcé (Ctrl+Maj+R) ; vérifie les guillemets et les virgules dans `config.js`. |
| WhatsApp ne s'ouvre pas | Vérifie `whatsapp.number` (chiffres seulement, indicatif inclus). Un bouton « Rouvrir WhatsApp » apparaît après l'envoi. |
| Polices différentes de celles prévues | Pas de connexion à Google Fonts : le rendu reste correct, avec des polices de secours. |

---

## 10. Choix de conception

- **Fonds** : uniquement des compositions SVG dessinées (cercles pastel partiels, anneaux fins, fleur au trait), une par écran, aucune forme aléatoire. 85 % blanc / 10 % rose / 5 % orange.
- **Animations** : opacité et transformations seulement (fluides sur mobile milieu de gamme), aucune animation permanente superflue ; `prefers-reduced-motion` respecté.
- **Accessibilité** : navigation clavier complète (flèches dans la galerie et dans les trois réponses), focus visible, labels, textes alternatifs, séquences inactives rendues inertes.
- **Photos jamais recadrées** : dans la galerie comme dans le montage, chaque cadre prend la proportion exacte de la photo (portrait, paysage, carré, panorama). Seule une légère inclinaison décorative est appliquée dans le montage.
- **Confettis** : petits, lents, un seul passage de quelques secondes, puis retirés de la page ; désactivés si son téléphone est réglé sur « réduire les animations ».
- **Tap/clic sur le texte** pendant les séquences 02, 04, 05 et 06 : passe directement à la ligne suivante si elle trouve que ça traîne.
