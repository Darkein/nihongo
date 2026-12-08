---
name: nouvelle-lecon
description: Ajoute une séance du cours de japonais à l'app à partir des pièces jointes au prompt (e-mail de récap, photos du manuel, mini-test), puis ouvre une PR. À utiliser quand l'utilisateur joint un récap de cours, des pages du manuel ou un mini-test, ou demande d'ajouter une leçon.
---

# Nouvelle leçon

Transforme les pièces jointes au prompt en `content/lessons/cours-NN/lesson.json`, puis ouvre une PR. Le merge déploie le site.

## Règles

- Le dépôt est **public**. Ne committe jamais les pièces jointes (`.eml`, photos, PDF). N'écris ni nom, ni adresse e-mail, ni signature d'une personne réelle du cours (professeure, école, élève). Les URL vont uniquement dans `liens`.
- Retranscris fidèlement : n'invente pas de contenu de cours. Si un passage est illisible ou ambigu, signale-le dans la description de la PR au lieu de deviner.
- Le contrat est `src/content/schema.ts`. Lis-le, puis lis la dernière leçon existante comme modèle de ton et de granularité.

## Étapes

1. Lis toutes les pièces jointes. Identifie pour chacune : récap d'un cours, pages du manuel, ou mini-test.
2. Le numéro `NN` est celui de la dernière leçon de `content/lessons/` plus un. Crée `content/lessons/cours-NN/lesson.json`.
3. Remplis la leçon :
   - `date` : date du cours (pas celle de l'e-mail), au format `AAAA-MM-JJ`.
   - `kana` : une chaîne par ligne apprise, hiragana et katakana séparés (`"はひふへほ"`, `"ハヒフヘホ"`). Flashcards et tracés en sont dérivés.
   - `vedette` (facultatif) : ce qui représente la leçon en tête de page, une phrase clé ou les kanji vus (`"しつれいですが、おいくつですか。"`). À remplir quand la leçon n'introduit pas de kana ; sinon, laisse-le vide : les hiragana de la leçon s'affichent.
   - `filigrane` (facultatif) : le grand caractère vertical en fond de page. Garde-le le plus court possible : un seul caractère, deux au maximum. Sans lui, c'est le premier kana de la leçon.
   - `resume` : sections courtes reprenant le plan du récap.
   - `mots` : tout le vocabulaire cité, `jp` tel qu'enseigné. Kanji uniquement avec furigana : `{会社員|かいしゃいん}`.
   - `exercices` : au moins 2 `qcm`, 2 `saisie` et 2 `tuiles` portant sur la grammaire et le vocabulaire du cours. Les exercices du manuel deviennent des `transformation` (`serie` = nom de l'exercice, `exemple` = l'exemple du livre, un exercice par numéro) ; les tableaux de personnages vont dans `fiches`, sans les illustrations.
     Le manuel est tout en japonais : donne aussi l'aide en français. `consigne` = ce qu'il faut faire (« Entre les parenthèses, choisis le mot qui va avec la réponse… »), `traductionExemple` = l'exemple traduit, `traduction` = l'énoncé traduit **sans donner la réponse** : garde les choix entre parenthèses, les trous `(　)` et `＿＿`. Une `traduction` n'est utile que si l'énoncé est une phrase, pas un simple nom de personnage.
   - Écris les phrases avec une espace après chaque particule (`わたしは がくせいです`) : l'aide rōmaji s'en sert pour lire は « wa ».
   - `reponses` : en kana, sans rōmaji. Liste chaque variante réellement acceptable. Espaces, ponctuation, katakana/hiragana et じゃ/では sont déjà tolérés par la correction.
   - `nombres` (facultatif) : seulement si le cours enseigne à compter. `jusqua` = le plus grand nombre enseigné (50 pour « les nombres jusqu'à 50 »), `compteurs` = les compteurs vus parmi ceux que l'app connaît (`["さい"]` pour l'âge). Ce champ débloque les niveaux de l'exercice « Compter » ; un compteur inconnu du schéma se signale dans la PR.
   - `prochainCours` : `annonce` = ce que le récap annonce pour la séance suivante, `devoirs` = les devoirs, `date` = la date de la séance suivante seulement si elle n'a pas lieu une semaine après (vacances). Rien d'autre.
     Un devoir faisable dans l'app s'écrit `{ "texte": "…", "activites": ["kana", "trace"] }` (parmi `kana` = lecture, `trace` = écriture, `vocabulaire`, `exercices`), sinon c'est une simple chaîne.
4. Un mini-test passé en début de séance évalue le cours **précédent** : ajoute-le dans le champ `miniTest` de la leçon qu'il évalue, pas dans la nouvelle. Ignore les réponses manuscrites et le nom de l'élève. Une question « reliez » devient une série de `qcm`.
5. Vérifie : `npm ci && npm run validate && npm test && npm run build`. Corrige jusqu'à ce que tout passe.
6. Crée la branche `lecon/cours-NN`, committe uniquement `content/lessons/`, pousse, et ouvre une PR avec `gh pr create`. Dans la description : ce qui a été retranscrit, ce qui a été écarté, et les points à relire (lectures incertaines, corrigés à confirmer).

## Ne fais pas

- Ne pousse jamais sur `main`.
- Ne modifie pas le code de l'app pour faire entrer un contenu : si le schéma ne suffit pas, dis-le dans la PR.
