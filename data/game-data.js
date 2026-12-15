/*
 * FICHIER GÉNÉRÉ — ne pas modifier à la main.
 * Source : data/game-data.json
 * Commande : node tools/sync-data.mjs
 * Rôle : secours hors ligne quand index.html est ouvert avec file://
 */
window.PORT22_DATA = {
  "meta": {
    "title": "PORT 22 — Audit d'Urgence",
    "shortTitle": "PORT 22",
    "subtitle": "Audit d'Urgence",
    "company": "NovaLogis",
    "version": "1.0.0",
    "durationSeconds": 600,
    "wrongPenaltySeconds": 15,
    "timeBonusPerSecond": 1,
    "leaderboardKey": "port22_audit_urgence_scores_v1",
    "leaderboardLimit": 10
  },
  "accessPoints": [
    {
      "id": "pc",
      "kind": "pc",
      "label": "Terminal du poste",
      "shortLabel": "Terminal",
      "description": "Le poste de Léa donne accès au terminal et à sa boîte mail.",
      "hitbox": {
        "x": 61.17,
        "y": 50,
        "w": 5.5,
        "h": 8.42
      },
      "pin": "bottom-right",
      "tagPosition": "bottom",
      "aliases": [
        {
          "label": "Ouvrir le terminal du poste",
          "hitbox": {
            "x": 47.5,
            "y": 57.8,
            "w": 11.4,
            "h": 3.4
          }
        }
      ]
    },
    {
      "id": "door",
      "kind": "door",
      "label": "Porte blindée",
      "shortLabel": "Porte",
      "description": "La sortie de la salle serveur. Son digicode cache deux énigmes.",
      "hitbox": {
        "x": 75,
        "y": 11.58,
        "w": 22.67,
        "h": 69.74
      },
      "pin": "top-left",
      "tagPosition": "top",
      "aliases": []
    }
  ],
  "flaws": [
    {
      "id": "postit",
      "label": "Post-it sur l'écran",
      "shortLabel": "Post-it",
      "title": "Le mot de passe sur un post-it",
      "hitbox": {
        "x": 54.5,
        "y": 36.32,
        "w": 6.17,
        "h": 9.21
      },
      "pin": "top-right",
      "tagPosition": "top",
      "points": 100,
      "question": "Un post-it avec un mot de passe est collé sur l'écran. Que fais-tu ?",
      "options": [
        {
          "id": "a",
          "text": "Je le cache derrière l'écran : il sera moins visible."
        },
        {
          "id": "b",
          "text": "Je le retire, je change le mot de passe et je le range dans un gestionnaire de mots de passe."
        },
        {
          "id": "c",
          "text": "Je recopie le mot de passe dans un fichier nommé « mots de passe » sur le bureau."
        }
      ],
      "answer": "b",
      "explanation": "Toute personne qui passe devant l'écran peut lire le post-it. Le mot de passe est donc exposé.",
      "practice": "Retire le post-it, change le mot de passe et range-le dans un gestionnaire de mots de passe."
    },
    {
      "id": "session",
      "label": "Session Windows ouverte",
      "shortLabel": "Session",
      "title": "La session restée ouverte",
      "hitbox": {
        "x": 45.5,
        "y": 38.42,
        "w": 15,
        "h": 18.16
      },
      "pin": "bottom-left",
      "tagPosition": "bottom",
      "points": 100,
      "question": "La session Windows de Léa est restée ouverte sur le PC. Quelle est la bonne pratique ?",
      "options": [
        {
          "id": "a",
          "text": "Je verrouille la session en partant, avec Windows + L."
        },
        {
          "id": "b",
          "text": "Je laisse la session ouverte : l'écran s'éteindra tout seul."
        },
        {
          "id": "c",
          "text": "Je note le mot de passe de Léa pour pouvoir la déverrouiller plus tard."
        }
      ],
      "answer": "a",
      "explanation": "Une session ouverte permet à n'importe qui d'accéder aux fichiers et aux mails de Léa.",
      "practice": "Verrouille le poste dès que tu t'éloignes, avec Windows + L ou en quittant ta session."
    },
    {
      "id": "usb",
      "label": "Clé USB inconnue",
      "shortLabel": "Clé USB",
      "title": "La clé USB inconnue",
      "hitbox": {
        "x": 65.67,
        "y": 43.68,
        "w": 6.5,
        "h": 6.05
      },
      "pin": "top-right",
      "tagPosition": "top",
      "points": 100,
      "question": "Une clé USB inconnue est branchée sur l'ordinateur. Que fais-tu ?",
      "options": [
        {
          "id": "a",
          "text": "J'ouvre ses fichiers pour voir à qui elle appartient."
        },
        {
          "id": "b",
          "text": "Je la rebranche sur mon ordinateur personnel pour la tester."
        },
        {
          "id": "c",
          "text": "Je la débranche et je la remets au service informatique pour vérification."
        }
      ],
      "answer": "c",
      "explanation": "Une clé inconnue peut contenir un virus ou un faux périphérique qui vole des données.",
      "practice": "Ne l'ouvre pas. Débranche-la et remets-la au service informatique."
    },
    {
      "id": "rack",
      "label": "Baie serveur ouverte",
      "shortLabel": "Baie",
      "title": "La baie serveur grande ouverte",
      "hitbox": {
        "x": 19.5,
        "y": 16.05,
        "w": 13.83,
        "h": 65.26
      },
      "pin": "top-left",
      "tagPosition": "top",
      "points": 100,
      "question": "La baie serveur est grande ouverte et sa porte n'est pas verrouillée. Quelle est la bonne pratique ?",
      "options": [
        {
          "id": "a",
          "text": "Je referme la baie à clé et je vérifie qui a ouvert l'accès."
        },
        {
          "id": "b",
          "text": "Je la laisse ouverte : les serveurs seront mieux refroidis."
        },
        {
          "id": "c",
          "text": "J'en profite pour brancher mon téléphone sur un port USB libre."
        }
      ],
      "answer": "a",
      "explanation": "Une baie ouverte expose les disques, les câbles et les ports USB. N'importe qui peut y brancher un appareil.",
      "practice": "Referme la baie à clé et signale l'incident pour savoir qui a ouvert l'accès."
    },
    {
      "id": "whiteboard",
      "label": "Mot de passe sur le tableau",
      "shortLabel": "Tableau",
      "title": "Le mot de passe affiché au tableau",
      "hitbox": {
        "x": 34.83,
        "y": 13.68,
        "w": 21.83,
        "h": 23.16
      },
      "pin": "top-right",
      "tagPosition": "top",
      "points": 100,
      "question": "Le mot de passe « admin123 » est écrit sur le tableau. Que fais-tu ?",
      "options": [
        {
          "id": "a",
          "text": "Je le garde : il est facile à retenir pour toute l'équipe."
        },
        {
          "id": "b",
          "text": "J'efface le tableau et je change le mot de passe pour un mot de passe long et unique."
        },
        {
          "id": "c",
          "text": "Je le remplace par « Admin1234 » : il est plus long, donc plus sûr."
        }
      ],
      "answer": "b",
      "explanation": "« admin123 » est court et très courant. Un pirate peut le deviner en quelques secondes.",
      "practice": "Efface le tableau et remplace-le par un mot de passe long, unique et gardé secret."
    }
  ],
  "puzzles": [
    {
      "id": "binary",
      "access": "pc",
      "category": "Décodage",
      "title": "Le message binaire",
      "points": 150,
      "type": "text",
      "question": "Un message codé en binaire s'affiche sur le moniteur. Décode-le pour continuer.",
      "display": {
        "kind": "code",
        "label": "Message intercepté",
        "value": "01010011 01000101 01010010 01010110 01000101 01010101 01010010"
      },
      "placeholder": "Écris le mot décodé",
      "answers": [
        "SERVEUR"
      ],
      "hints": [
        {
          "cost": 30,
          "text": "Chaque groupe de 8 chiffres est une lettre. Convertis-le en nombre décimal, puis utilise le code ASCII : A = 65, B = 66, C = 67…"
        },
        {
          "cost": 25,
          "text": "Le message commence par S et se termine par R. C'est le mot qui désigne la salle où tu te trouves."
        }
      ],
      "explanation": "01010011 = 83 = S, 01000101 = 69 = E, 01010010 = 82 = R… Le message était SERVEUR.",
      "takeaway": "Le binaire code chaque caractère avec 8 bits. Le code ASCII fait le lien entre les nombres et les lettres."
    },
    {
      "id": "hex",
      "access": "door",
      "category": "Décodage",
      "title": "Le digicode hexadécimal",
      "points": 150,
      "type": "text",
      "question": "Le digicode affiche une suite hexadécimale. Décode-la pour trouver le mot attendu par la porte.",
      "display": {
        "kind": "code",
        "label": "Affichage du digicode",
        "value": "4F 55 56 52 45 5A"
      },
      "placeholder": "Écris le mot décodé",
      "answers": [
        "OUVREZ"
      ],
      "hints": [
        {
          "cost": 30,
          "text": "En hexadécimal, chaque paire de caractères correspond à une lettre. Utilise la table ASCII : 41 = A, 42 = B, 43 = C…"
        },
        {
          "cost": 25,
          "text": "4F = O, 55 = U et 56 = V. Le mot est un ordre donné à la porte."
        }
      ],
      "explanation": "4F = O, 55 = U, 56 = V, 52 = R, 45 = E, 5A = Z. Le mot attendu était OUVREZ.",
      "takeaway": "L'hexadécimal regroupe les bits par 4. En ASCII, 41 s'écrit A et 5A s'écrit Z."
    },
    {
      "id": "ip",
      "access": "door",
      "category": "Réseau",
      "title": "L'adresse IP valide",
      "points": 150,
      "type": "choice",
      "monospaceOptions": true,
      "question": "Le pare-feu demande l'adresse IP de la passerelle. Choisis l'adresse valide.",
      "options": [
        {
          "id": "a",
          "text": "192.168.1.300"
        },
        {
          "id": "b",
          "text": "256.10.0.1"
        },
        {
          "id": "c",
          "text": "172.16.0.5"
        },
        {
          "id": "d",
          "text": "10.0.0.999"
        }
      ],
      "answer": "c",
      "hints": [
        {
          "cost": 30,
          "text": "Une adresse IPv4 est formée de 4 nombres compris entre 0 et 255."
        },
        {
          "cost": 25,
          "text": "Regarde les nombres 300, 256 et 999 : ils dépassent tous 255."
        }
      ],
      "explanation": "Une adresse IPv4 contient 4 nombres entre 0 et 255. Seule 172.16.0.5 respecte cette règle.",
      "takeaway": "Une adresse IPv4 contient 4 nombres de 0 à 255 séparés par des points."
    },
    {
      "id": "phishing",
      "access": "pc",
      "category": "Messagerie",
      "title": "Le mail piégé",
      "points": 150,
      "type": "email",
      "question": "La boîte mail de Léa est restée ouverte. Repère le mail de phishing et signale-le.",
      "display": {
        "kind": "email",
        "account": "l.martin@novalogis.fr"
      },
      "messages": [
        {
          "id": "mail-1",
          "fromName": "Claire Dupont — Direction",
          "fromAddress": "direction@novalogis.fr",
          "to": "l.martin@novalogis.fr",
          "subject": "Compte rendu de la réunion de lundi",
          "preview": "Vous trouverez le compte rendu dans l'espace intranet habituel.",
          "time": "Lun. 14 déc., 09:12",
          "body": [
            "Bonjour Léa,",
            "Vous trouverez le compte rendu de la réunion de lundi dans l'espace intranet habituel.",
            "Bonne semaine,",
            "Claire Dupont — Direction"
          ],
          "link": null
        },
        {
          "id": "mail-2",
          "fromName": "Service Facturation",
          "fromAddress": "facturation@novalogis-secure.info",
          "to": "l.martin@novalogis.fr",
          "subject": "URGENT — Votre compte expire aujourd'hui",
          "preview": "Votre mot de passe expire dans 2 heures. Cliquez immédiatement…",
          "time": "Aujourd'hui, 03:47",
          "body": [
            "Cher utilisateur,",
            "Notre système a détecté que votre mot de passe expire dans 2 heures. Sans action de votre part, votre boîte sera suspendue définitivement.",
            "Cliquez immédiatement sur le lien ci-dessous pour confirmer votre identité :"
          ],
          "link": "http://novalogis-secure.info/verification",
          "signature": "Service Facturation — NOVALOGIS"
        },
        {
          "id": "mail-3",
          "fromName": "Support interne",
          "fromAddress": "support@novalogis.fr",
          "to": "l.martin@novalogis.fr",
          "subject": "Maintenance planifiée samedi soir",
          "preview": "Une maintenance aura lieu samedi de 22 h à 23 h. Aucune action n'est demandée.",
          "time": "Ven. 11 déc., 16:20",
          "body": [
            "Bonjour à toutes et à tous,",
            "Une maintenance aura lieu samedi de 22 h à 23 h. L'accès aux fichiers sera coupé quelques minutes.",
            "Aucune action n'est demandée de votre part.",
            "Support interne — NovaLogis"
          ],
          "link": null
        }
      ],
      "answer": "mail-2",
      "hints": [
        {
          "cost": 30,
          "text": "Compare l'adresse de l'expéditeur avec le domaine officiel de l'entreprise : novalogis.fr."
        },
        {
          "cost": 25,
          "text": "Le mail suspect utilise un domaine en « -secure.info », crée un sentiment d'urgence et demande de cliquer immédiatement."
        }
      ],
      "explanation": "Ce mail imite le service facturation : l'adresse vient de novalogis-secure.info, le ton est urgent et le lien mène vers un site inconnu. C'est du phishing.",
      "takeaway": "Vérifie toujours l'expéditeur, le lien et le ton du message avant de cliquer. En cas de doute, ne clique pas et signale-le."
    },
    {
      "id": "password",
      "access": "pc",
      "category": "Mots de passe",
      "title": "Le mot de passe solide",
      "points": 150,
      "type": "choice",
      "monospaceOptions": true,
      "question": "Pour remplacer « admin123 », quel mot de passe choisis-tu ?",
      "options": [
        {
          "id": "a",
          "text": "NovaLogis2026!"
        },
        {
          "id": "b",
          "text": "azerty123456"
        },
        {
          "id": "c",
          "text": "Girafe-Verte-42!Nuage"
        },
        {
          "id": "d",
          "text": "Lucas.2010"
        }
      ],
      "answer": "c",
      "hints": [
        {
          "cost": 30,
          "text": "Un bon mot de passe est long et unique. Il ne doit pas contenir le nom de l'entreprise, une suite de clavier ou une date de naissance."
        },
        {
          "cost": 25,
          "text": "Cherche la proposition qui mélange plusieurs mots sans rapport avec NovaLogis et qui fait plus de 15 caractères."
        }
      ],
      "explanation": "Girafe-Verte-42!Nuage est long, unique et sans lien avec l'entreprise ou une date connue. Les autres sont faciles à deviner.",
      "takeaway": "Un mot de passe robuste est long et unique. Une phrase de passe est facile à retenir pour toi et difficile à deviner pour les autres."
    }
  ]
};
