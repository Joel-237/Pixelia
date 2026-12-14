/* =============================================================================
   THE PRIVATE PROTOCOL — WHITE EDITION
   config.js  ·  LE SEUL FICHIER À MODIFIER pour personnaliser l'expérience.

   Tout ce que tu peux vouloir changer est ici : prénoms, textes, photos,
   légendes, musiques, effets sonores, numéro et message WhatsApp.

   Astuces
   - Garde les guillemets "..." autour des textes.
   - Pour un retour à la ligne dans un message WhatsApp, utilise \n.
   - {me} et {her} sont remplacés par les prénoms définis dans "names".
     Si un prénom est vide, la mention correspondante est simplement retirée.
   ============================================================================= */

window.PROTOCOL_CONFIG = {

  /* ───────────────────────────── 1. PRÉNOMS ───────────────────────────── */
  names: {
    me:  "Joël",   // Ton prénom — il signe l'écran « Joyeux anniversaire »
    her: ""    // Son prénom   (optionnel — s'il est rempli, « Pour {her} » s'affiche sur l'écran d'accueil)
  },

  /* ───────────────────────────── 2. WHATSAPP ───────────────────────────── */
  whatsapp: {
    // Numéro au format international, SANS le signe +  (ex. +237690350936 → "237690350936")
    number: "237690350936",

    // Modèle du message prérempli. Variables : {choice} {message} {me} {her}
    // Si elle n'écrit pas de texte libre, la ligne {message} est retirée proprement.
    template:
      "Coucou ❤️\n\n" +
      "J'ai découvert ton petit projet et voici ma réponse :\n\n" +
      "{choice}\n\n" +
      "{message}\n\n" +
      "Joyeux anniversaire à nous et à la suite de notre histoire. ❤️"
  },

  /* ───────────────────────────── 3. AUDIO ─────────────────────────────── */
  audio: {
    initialVolume: 0.25,   // 25 % au départ (0 à 1)
    fadeInMs:  2200,       // durée du fondu d'entrée
    fadeOutMs: 1100,       // durée du fondu de sortie
    sfxEnabled: true,      // effets sonores actifs par défaut (désactivables par elle)

    /* Musiques : une liste par séquence. Dépose tes fichiers dans le dossier
       indiqué puis écris leurs NOMS EXACTS ici. Tu peux en mettre 1, 3, 10…
       - Une musique est choisie au hasard à chaque séquence.
       - Jamais deux fois de suite la même, et aucune ne revient avant que
         toutes les autres de la catégorie aient été jouées.
       - Un fichier introuvable est ignoré silencieusement.
       Formats conseillés : .mp3 ou .m4a (le plus compatible sur téléphone).   */
    music: {
      intro: [     // Séquence 01 — mystérieuses, douces, élégantes
        "assets/music/intro/audio1.mp3",
      ],
      access: [    // Séquence 02 — légères, un peu électroniques, amusantes
        "assets/music/access/audio2.mp3",
      ],
      memories: [  // Séquence 03 — chaleureuses et émotionnelles
        "assets/music/memories/audio1.mp3",
      ],
      message: [   // Séquence 04 — douces et romantiques
        "assets/music/message/audio2.mp3",
      ],
      birthday: [  // Séquence 05 — Joyeux anniversaire : joyeuses, lumineuses, tendres
        "assets/music/birthday/audio3.mp3",
      ],
      finale: [    // Séquence 06 — cinématiques et chaleureuses
        "assets/music/finale/audio2.mp3",
      ]
    },

    /* Si une catégorie n'a aucun morceau lisible, on joue celle-ci à la place
       (ex. tu n'as pas encore de musique « birthday » → on garde l'ambiance « message »). */
    fallback: { birthday: "message" },

    /* Effets sonores. Par défaut ils sont GÉNÉRÉS par le navigateur (rien à
       fournir). Pour utiliser tes propres sons, mets un chemin entre guillemets
       (ex. "assets/sounds/confirm.mp3") ; laisse null pour le son intégré.     */
    sfx: {
      open:       null,   // ouverture de l'espace privé (clic sur DÉCOUVRIR)
      transition: null,   // changement de séquence
      confirm:    null,   // validation d'une réponse
      celebrate:  null,   // écran « Joyeux anniversaire » (carillon très doux)
      reveal:     null    // révélation finale (proposition)
    }
  },

  /* ───────────────────────────── 4. PHOTOS ────────────────────────────── */
  /* Exactement quatre. Remplace les fichiers dans assets/images/ (mêmes noms)
     ou change les chemins. Les photos ne sont jamais déformées ni recadrées.
     "alt"     : description pour l'accessibilité.
     "caption" : légende affichée sous/à côté de la photo (à personnaliser !).  */
  photos: [
    { src: "assets/images/photo-01.jpg", alt: "Première photo de nous",  caption: "Un instant à nous." },
    { src: "assets/images/photo-02.jpg", alt: "Deuxième photo de nous",  caption: "Un sourire de plus." },
    { src: "assets/images/photo-03.jpg", alt: "Troisième photo de nous", caption: "Un souvenir que j'aime." },
    { src: "assets/images/photo-04.jpg", alt: "Quatrième photo de nous", caption: "Et ce n'est que le début." }
  ],

  /* ───────────────────────────── 5. TEXTES ────────────────────────────── */
  texts: {

    /* —— SÉQUENCE 01 · THE INVITATION —— */
    invitation: {
      for:     "Pour {her}",                    // affiché seulement si names.her est rempli
      title:   ["THE", "PRIVATE", "PROTOCOL"],  // 3 lignes
      tagline: "A STORY WRITTEN ESPECIALLY FOR YOU.",
      status:  "PRIVATE ACCESS DETECTED.",
      quote:   "« Une petite expérience vient d'être préparée spécialement pour toi... »",
      button:  "DÉCOUVRIR",
      hint:    "Plus beau avec le son",
      opening: "Ouverture de l'espace privé…"
    },

    /* —— SÉQUENCE 02 · PRIVATE ACCESS —— */
    /* Phrases courtes, simples, affectueuses (jamais moqueuses). */
    access: {
      heading: "PRIVATE ACCESS",
      status:  "Accès accordé",
      intro:   "Certaines personnes rendent les journées plus intéressantes. Toi, tu viens de débloquer un accès spécial.",

      /* Les deux petites références à vos conversations.
         type "analysis"     : petit message système avec chargement
         type "notification" : petite notification                              */
      items: [
        {
          type:  "analysis",
          title: "Analyse en cours...",
          lines: [
            "Résultat : les maths et toi, ce n'est pas le grand amour.",
            "Pas de panique : ici, aucun calcul à faire."
          ]
        },
        {
          type:  "notification",
          title: "Nouvelle notification",
          lines: [
            "Ta photo de profil WhatsApp a enfin changé. Il a juste fallu que je te le demande !",
            "Temps d'attente : un peu long."
          ]
        }
      ],
      button: "CONTINUER"
    },

    /* —— SÉQUENCE 03 · OUR LITTLE MEMORIES —— */
    memories: {
      heading:  "OUR LITTLE MEMORIES",
      next:     "SUIVANT",
      last:     "CONTINUER",
      prevAria: "Photo précédente",
      nextAria: "Photo suivante",
      dotAria:  "Photo {n} sur {total}"
    },

    /* —— SÉQUENCE 04 · A MESSAGE FOR YOU —— */
    message: {
      heading: "A MESSAGE FOR YOU",
      /* Chaque entrée = un paragraphe révélé l'un après l'autre.
         Une entrée peut être un texte simple, ou { text: "...", emphasis: true }
         pour la mettre en valeur (grande typographie).                         */
      paragraphs: [
        "Tu sais, il y a des personnes qui rendent certaines choses plus belles simplement par leur présence.",
        { text: "Et puis il y a toi.", emphasis: true },
        "Je voulais profiter de cette journée pour te rappeler à quel point ta présence compte pour moi.",
        "Je ne voulais pas simplement te souhaiter un joyeux anniversaire avec quelques mots.",
        "J'avais envie de créer quelque chose de différent, quelque chose que tu pourrais découvrir à ton rythme et qui te ferait sourire.",
        "Parce que tu mérites une attention qui ne ressemble pas à toutes les autres."
      ],
      button: "DÉCOUVRIR LA SUITE"
    },

    /* —— SÉQUENCE 05 · JOYEUX ANNIVERSAIRE —— */
    birthday: {
      eyebrow: "HAPPY BIRTHDAY",
      title:   ["Joyeux", "anniversaire"],       // 2 lignes
      for:     "{her}",                          // affiché seulement si names.her est rempli
      message: "Aujourd'hui, c'est ton jour. Je te souhaite une journée aussi belle que ton sourire.",
      from:    "De la part de {me}",             // masqué si names.me est vide
      button:  "CONTINUER"
    },

    /* —— SÉQUENCE 06 · OUR NEXT CHAPTER —— */
    final: {
      heading:  "OUR NEXT CHAPTER",
      title:    "A NEW CHAPTER?",
      subtitle: "Et si on écrivait la suite autrement ?",
      paragraphs: [
        "Pour ton anniversaire, j'aimerais aussi te proposer quelque chose.",
        "J'aime ce que nous construisons ensemble et j'aimerais découvrir encore davantage de choses avec toi.",
        "J'aimerais qu'on puisse franchir une nouvelle étape dans notre intimité, nous rapprocher encore davantage et découvrir cette nouvelle dimension de notre relation, à notre rythme, avec confiance et sans pression."
      ],
      question: "Alors, est-ce que toi aussi tu aurais envie qu'on découvre ensemble cette nouvelle étape ? ❤️",

      /* Les trois réponses ont exactement la même présentation.
         "label"    : texte du bouton
         "whatsapp" : phrase insérée dans le message WhatsApp                    */
      choicesAria: "Ta réponse",
      choices: [
        { id: "yes",  label: "OUI, J'EN AI ENVIE ❤️",               whatsapp: "Oui, j'en ai envie ❤️" },
        { id: "talk", label: "J'AIMERAIS EN PARLER AVEC TOI",        whatsapp: "J'aimerais qu'on en parle ensemble." },
        { id: "time", label: "JE PRÉFÈRE QU'ON PRENNE NOTRE TEMPS",  whatsapp: "Je préfère qu'on prenne notre temps." }
      ],

      freeTextLabel: "Tu peux aussi me dire librement ce que tu en penses...",
      placeholder:   "Écris ici, à ton rythme…",
      send:          "ENVOYER MA RÉPONSE",
      errorNoChoice: "Choisis d'abord la réponse qui te ressemble, puis tu pourras m'écrire quelques mots si tu le souhaites.",
      note:          "Rien n'est envoyé automatiquement : tu confirmeras toi-même l'envoi dans WhatsApp.",

      doneTitle: "WhatsApp s'ouvre…",
      doneText:  "Il ne te reste qu'à appuyer sur « envoyer » dans WhatsApp. Si rien ne s'ouvre, utilise le bouton ci-dessous.",
      reopen:    "ROUVRIR WHATSAPP"
    },

    /* —— Interface son —— */
    sound: {
      toggleOn:  "Couper le son",
      toggleOff: "Activer le son",
      settings:  "Réglages du son",
      volume:    "Volume",
      music:     "Musique",
      effects:   "Effets sonores"
    },

    noscript: "Cette petite expérience a besoin de JavaScript pour s'afficher. Réessaie depuis ton navigateur habituel."
  },

  /* ───────────────────────────── 6. RYTHME ────────────────────────────── */
  /* Délais (en millisecondes) avant l'apparition de chaque élément. */
  timing: {
    openingMs:        3600,  // durée de l'ouverture de l'espace privé (séquence 01 → 02)
    analysisLoadMs:   1700,  // durée du « chargement » de l'analyse (séquence 02)
    readBaseMs:       900,   // pause minimale entre deux paragraphes
    readPerCharMs:    22,    // temps de lecture ajouté par caractère
    readMaxMs:        3600   // plafond de la pause
  }
};
