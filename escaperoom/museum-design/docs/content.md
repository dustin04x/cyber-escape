# Content for version 1

Twelve exhibits. Six are real history (2006 to 2026), six are fiction (2027 to 2046). Franky and Creative-pal write and check the text. Nobody else reviews it before the build, so the rules below matter.

## Rules for the text

- Real exhibits state only facts that a source in this file supports. Anything marked "à vérifier" must be checked against the listed source before the exhibit ships. If it cannot be checked, cut the sentence.
- Fiction exhibits carry the badge "FICTION, imaginé pour la Nuit de l'Info 2026" (EN: "FICTION, imagined for La Nuit de l'Info 2026") on the corridor node, the plaque, and the notebook. Fiction never uses a real person's name, a real company or a real product.
- Each exhibit has a plaque with two gaps. A gap offers three words, one correct. The two wrong words are absurd on purpose, never plausible. On a real exhibit a wrong pick shows "Faux souvenir" and the correct word right away, so nobody leaves with a wrong fact.
- The "face cachée" (hidden side of the moon) is the downside or limit of each exhibit. For real exhibits it is sourced. For fiction it is invented and says so through the badge.
- The `[[1]]` and `[[2]]` tokens mark the gaps. In the data file the options carry the index of the correct one.
- All text must exist in French and English before the exhibit counts as done.

## Room tags (tours)

`ciel` (Philae, ondes gravitationnelles, DART), `vivant` (CRISPR, ARN messager), `ensemble` (accord de Paris, boulangeries, lavoirs, gestes), `lepine` (parapluie, fil), `sortie` (le musée).

Guided tours in version 1: Express (CRISPR, DART, Le musée), Ciel (Philae, ondes gravitationnelles, DART), Face cachée (all twelve, showing the hidden side first).

## Real exhibits

### 1. 2012, CRISPR, les ciseaux moléculaires (vivant)

- FR plaque: "En 2012, Emmanuelle Charpentier et Jennifer Doudna montrent qu'un outil de défense des bactéries peut être reprogrammé pour couper l'ADN à l'endroit choisi. Ces [[1]] moléculaires ont reçu le prix Nobel de chimie en [[2]]."
- Gap 1: ciseaux (faux: tournevis, grille-pain). Gap 2: 2020 (faux: 1969, 2031).
- FR face cachée: "Plusieurs équipes travaillaient sur le même outil, et des conflits de brevets ont suivi."
- EN plaque: "In 2012, Emmanuelle Charpentier and Jennifer Doudna showed that a bacterial defence tool can be reprogrammed to cut DNA at a chosen spot. These molecular [[1]] won the Nobel Prize in Chemistry in [[2]]."
- Gap 1: scissors (wrong: screwdrivers, toasters). Gap 2: 2020 (wrong: 1969, 2031).
- EN hidden side: "Several teams were working on the same tool, and patent disputes followed."
- Machine (stretch): "Couper au bon endroit", match a guide sequence to the target.
- Sources: https://www.nobelprize.org/prizes/chemistry/2020/press-release/ (Nobel 2020, 7 October 2020, "method for genome editing"). Hidden side: https://www.scientificamerican.com/article/nobel-prize-in-chemistry-goes-to-discovery-of-genetic-scissors-called-crispr-cas9 (patent disputes). À vérifier: the year 2012 (Jinek et al., Science, 2012) against the Nobel popular information page.

### 2. 2014, Philae se pose sur une comète (ciel)

- FR plaque: "Le 12 novembre 2014, Philae devient le premier atterrisseur posé sur une [[1]], 67P. Il rebondit deux fois avant de s'immobiliser, puis sa batterie se [[2]] en quelques jours."
- Gap 1: comète (faux: pizza, moustache). Gap 2: vide (faux: tricote, marie).
- FR face cachée: "Les harpons censés l'ancrer ne se sont pas déclenchés. Philae a fini à l'ombre d'une falaise, sans assez de lumière pour ses panneaux solaires."
- EN plaque: "On 12 November 2014, Philae became the first lander to touch down on a [[1]], 67P. It bounced twice before stopping, then its battery [[2]] within days."
- Gap 1: comet (wrong: pizza, moustache). Gap 2: ran down (wrong: knitted, got married).
- EN hidden side: "The harpoons meant to anchor it did not fire. Philae ended up in the shadow of a cliff, without enough light for its solar panels."
- Sources: https://www.esa.int/Science_Exploration/Space_Science/Rosetta/Three_touchdowns_for_Rosetta_s_lander and https://www.dlr.de/en/blog/archive/2024/ten-years-ago-philae-becomes-first-probe-to-land-on-a-comet. Sources differ on the number of bounces. ESA says three touchdowns, which is two bounces after the first contact. Keep the ESA wording. The safe-mode date of 15 November 2014 is not in the plaque.

### 3. 2015, L'accord de Paris (ensemble)

- FR plaque: "Le 12 décembre 2015, à la COP21, l'accord de Paris est adopté. Il vise à tenir le réchauffement bien en dessous de [[1]] °C et à poursuivre l'effort vers [[2]] °C."
- Gap 1: 2 (faux: 12, 40). Gap 2: 1,5 (faux: 9, 0).
- FR face cachée: "L'accord fixe un cap, pas un résultat. Pour rester à 1,5 °C, l'UNFCCC indique que les émissions doivent baisser de 43 % d'ici 2030."
- EN plaque: "On 12 December 2015, at COP21, the Paris Agreement was adopted. It aims to hold warming well below [[1]] °C and to pursue efforts towards [[2]] °C."
- Gap 1: 2 (wrong: 12, 40). Gap 2: 1.5 (wrong: 9, 0).
- EN hidden side: "The agreement sets a course, not a result. To stay at 1.5 °C, UNFCCC says emissions must fall 43% by 2030."
- Sources: https://unfccc.int/process-and-meetings/the-Paris-agreement and https://unfccc.int/node/16983. Do not state a number of adopting parties, because the UNFCCC pages give 195 and 196 in different places.

### 4. 2015 et 2016, les ondes gravitationnelles (ciel)

- FR plaque: "En 2015, les détecteurs LIGO captent pour la première fois des ondes gravitationnelles, nées de la fusion de deux [[1]] à environ 1,3 milliard d'années-lumière. Leurs découvreurs ont reçu le prix Nobel de physique en [[2]]."
- Gap 1: trous noirs (faux: ballons, cantines). Gap 2: 2017 (faux: 1905, 2040).
- FR face cachée: "Ronald Drever, l'un des pères du projet, est mort en mars 2017, avant le prix. Le Nobel ne se donne pas à titre posthume."
- EN plaque: "In 2015, the LIGO detectors picked up gravitational waves for the first time, from the merger of two [[1]] about 1.3 billion light years away. Their discoverers won the Nobel Prize in Physics in [[2]]."
- Gap 1: black holes (wrong: balloons, canteens). Gap 2: 2017 (wrong: 1905, 2040).
- EN hidden side: "Ronald Drever, one of the project's founders, died in March 2017, before the prize. The Nobel is not awarded posthumously."
- Sources: https://www.aps.org/apsnews/2017/11/2017-nobel-prize-in-physics (prize, Drever), https://news.cnrs.fr/node/900 (merger of two black holes at about 400 Mpc, which is about 1.3 billion light years). À vérifier: the detection date (14 September 2015) and the announcement date (February 2016) on https://www.ligo.caltech.edu. The plaque uses only the year 2015 until that is checked. Optional later feature: a synthesised "chirp" with a visible waveform and caption.

### 5. 2020, le premier vaccin à ARN messager autorisé (vivant)

- FR plaque: "Le 2 décembre 2020, le Royaume-Uni autorise son premier vaccin contre la Covid-19. Il repose sur de l'[[1]] messager, rendu utilisable par les travaux de Katalin Karikó et Drew Weissman, prix Nobel de médecine en [[2]]."
- Gap 1: ARN (faux: pain, sirop). Gap 2: 2023 (faux: 1989, 2044).
- FR face cachée: "Les travaux couronnés datent de 2005, soit quinze ans avant les premières autorisations."
- EN plaque: "On 2 December 2020, the United Kingdom approved its first COVID-19 vaccine. It relies on messenger [[1]], made usable by the work of Katalin Karikó and Drew Weissman, Nobel laureates in Medicine in [[2]]."
- Gap 1: RNA (wrong: bread, syrup). Gap 2: 2023 (wrong: 1989, 2044).
- EN hidden side: "The prize-winning work dates from 2005, fifteen years before the first approvals."
- Sources: https://www.gov.uk/government/news/mhra-pays-tribute-to-nobel-prize-winning-scientists-behind-mrna-covid-vaccines (approval of 2 December 2020), https://www.nobelprize.org/prizes/medicine/2023/press-release/ (prize, 2005 findings). The sources do not name the product in the approval. The plaque does not either.

### 6. 2022, DART dévie une lune d'astéroïde (ciel, machine)

- FR plaque: "En 2022, la sonde DART de la NASA s'écrase volontairement sur Dimorphos, une petite lune d'astéroïde. Son orbite autour de Didymos raccourcit d'environ [[1]] minutes. Pour la première fois, l'humanité [[2]] volontairement la trajectoire d'un astre."
- Gap 1: 33 (faux: 3, 330). Gap 2: dévie (faux: mange, dessine).
- FR face cachée: "C'était un test sur une cible inoffensive. Avant l'impact, on attendait environ 10 minutes de changement, pas 33."
- EN plaque: "In 2022, NASA's DART probe crashed on purpose into Dimorphos, a small asteroid moon. Its orbit around Didymos got shorter by about [[1]] minutes. For the first time, humanity [[2]] the path of a celestial body on purpose."
- Gap 1: 33 (wrong: 3, 330). Gap 2: changed (wrong: ate, drew).
- EN hidden side: "It was a test on a harmless target. Before impact, about 10 minutes of change was expected, not 33."
- Sources: https://www.nasa.gov/news-release/nasa-confirms-dart-mission-impact-changed-asteroids-motion-in-space (first result: 32 minutes), Nature 2023 via https://pmc.ncbi.nlm.nih.gov/articles/10115635 (33.0 minutes, plus or minus 1.0), https://www.cbsnews.com/news/nasa-dart-asteroid-crash-success-changed-course (about 10 minutes expected). À vérifier on the NASA page: the impact date (26 September 2022), the wording "first time humanity intentionally changed the motion of a celestial object", and that Dimorphos posed no threat. If the "first time" wording cannot be matched, rewrite the sentence without it.
- Machine "Dévier Dimorphos": see design.md.

## Fiction exhibits (all carry the FICTION badge)

### 7. 2029, Les boulangeries chauffantes (ensemble)

- FR plaque: "En 2029, un collectif de [[1]] de quartier branche la chaleur de ses fours sur le chauffage de l'immeuble voisin. Il récupère la [[2]] qui partait par la cheminée, et l'escalier est tiède avant le lever du soleil."
- Gap 1: boulangers (faux: pirates, dentistes). Gap 2: chaleur (faux: rumeur, moustache).
- FR face cachée: "Le système repose sur un pari. Si la boulangerie ferme, l'immeuble a froid. Il a fallu un second réseau de secours en 2031."
- EN plaque: "In 2029, a collective of neighbourhood [[1]] connects the heat of their ovens to the next building's heating. It recovers the [[2]] that used to leave through the chimney, and the stairwell is warm before sunrise."
- Gap 1: bakers (wrong: pirates, dentists). Gap 2: heat (wrong: gossip, moustache).
- EN hidden side: "The system rests on a bet. If the bakery closes, the building gets cold. A backup network was needed by 2031."
- Inspiration, for the content notes only: real heat recovery and district heating exist. The plaque claims nothing real.

### 8. 2032, Le parapluie-citerne (lepine, machine atelier)

- FR plaque: "Au concours Lépine 2032, un inventeur présente un parapluie qui [[1]] la pluie dans son manche. Vidé dans une citerne de rue, il [[2]] le jardin partagé."
- Gap 1: stocke (faux: insulte, chante). Gap 2: arrose (faux: épouse, invite).
- FR face cachée: "Plein, il pèse trois kilos et personne n'en voulait. Ce sont les voisins qui l'ont sauvé, en l'adoptant pour la citerne."
- EN plaque: "At the 2032 Lépine contest, an inventor shows an umbrella that [[1]] rain in its handle. Emptied into a street cistern, it [[2]] the shared garden."
- Gap 1: stores (wrong: insults, sings). Gap 2: waters (wrong: marries, invites).
- EN hidden side: "Full, it weighs three kilos and nobody wanted it. The neighbours saved it by adopting it for the cistern."
- Note: "Lépine" refers to the real Concours Lépine only as a setting. The inventor is invented.

### 9. 2035, Les lavoirs rouverts (ensemble)

- FR plaque: "En 2035, trente villages rouvrent leur vieux lavoir comme point d'eau partagé et lieu de [[1]]. On y lave, on y [[2]] l'eau de pluie, on y discute plus longtemps que prévu."
- Gap 1: rencontre (faux: karaoké, douane). Gap 2: filtre (faux: applaudit, adopte).
- FR face cachée: "Les villages sans lavoir ont réclamé leur part. L'accès à l'eau est devenu un débat de plus, et il dure encore."
- EN plaque: "In 2035, thirty villages reopen their old wash-house as a shared water point and a place to [[1]]. People wash clothes, [[2]] rainwater, and talk longer than planned."
- Gap 1: meet (wrong: do karaoke, clear customs). Gap 2: filter (wrong: applaud, adopt).
- EN hidden side: "Villages without a wash-house asked for their share. Access to water became one more debate, and it still goes on."

### 10. 2038, Le fil qui se souvient (lepine, hasard heureux)

- FR plaque: "Un technicien oublie un échantillon de fibre dans un lave-linge. Le fil se met à [[1]] sa forme d'origine, comme s'il s'en [[2]]. Le vêtement se répare presque tout seul."
- Gap 1: retrouver (faux: manger, voler). Gap 2: souvenait (faux: ennuyait, moquait).
- FR face cachée: "On ne sait toujours pas pourquoi cela marche. L'équipe a publié l'accident avant de le comprendre."
- EN plaque: "A technician forgets a fibre sample in a washing machine. The thread starts to [[1]] its original shape, as if it [[2]] it. The garment almost mends itself."
- Gap 1: recover (wrong: eat, steal). Gap 2: remembered (wrong: was bored by, mocked).
- EN hidden side: "Nobody knows yet why it works. The team published the accident before understanding it."

### 11. 2042, La Bibliothèque des Gestes (ensemble)

- FR plaque: "En 2042, des artisans et des grands-parents enregistrent leurs gestes de réparation : souder, coudre, [[1]] un vélo. La bibliothèque est ouverte à [[2]], et on y emprunte un geste comme un livre."
- Gap 1: réparer (faux: hypnotiser, déguster). Gap 2: toutes et tous (faux: personne, les pigeons).
- FR face cachée: "Un geste enregistré ne remplace pas la main qui le montre. Les ateliers en présence restent la partie lente et indispensable."
- EN plaque: "In 2042, craftspeople and grandparents record their repair gestures: soldering, sewing, [[1]] a bike. The library is open to [[2]], and you borrow a gesture like a book."
- Gap 1: fixing (wrong: hypnotising, tasting). Gap 2: everyone (wrong: nobody, pigeons).
- EN hidden side: "A recorded gesture does not replace the hand that shows it. In-person workshops stay the slow, essential part."

### 12. 2046, Le musée lui-même (sortie)

- FR plaque: "En 2046, ce musée existe encore. Il a été monté par des gens qui se sont [[1]] la nuit du 3 au 4 décembre 2026 pour ne pas oublier. Votre carnet est la dernière pièce, et à vous de [[2]] la suite."
- Gap 1: réunis (faux: fâchés, endormis). Gap 2: construire (faux: bouder, oublier).
- FR face cachée: "Un musée du futur ne prouve rien. Il donne envie, et le reste, c'est du travail."
- EN plaque: "In 2046, this museum still exists. It was built by people who [[1]] on the night of 3 to 4 December 2026 so they would not forget. Your notebook is the last exhibit, and the next step is yours to [[2]]."
- Gap 1: gathered (wrong: fell out, fell asleep). Gap 2: build (wrong: sulk, forget).
- EN hidden side: "A museum of the future proves nothing. It makes you want to act, and the rest is work."
- This exhibit opens the notebook after it is kept.

## Atelier Lépine word lists (exhibit 8 machine)

- Matière: algue, papier, cuivre (EN: Seaweed, Paper, Copper).
- Geste: plier, secouer, chanter (EN: folding, shaking, singing).
- Besoin: arroser, éclairer, réparer (EN: watering, lighting, mending).
- FR name pattern: "Machine à {geste} en {matière} pour {besoin}". EN pattern: "{Material} {gesture} machine for {need}".
- 27 combinations. Each one draws a different generated SVG plaque (colours and shapes from the three indexes).
- Pre-written caption by need (used at level 3 and as the fallback). FR arroser: "Elle arrose les jardins partagés du quartier." éclairer: "Elle éclaire l'escalier avant le lever du soleil." réparer: "Elle remet en état ce que le quartier allait jeter." EN watering: "It waters the neighbourhood's shared gardens." lighting: "It lights the stairwell before sunrise." mending: "It restores what the neighbourhood was about to throw away."
- Fallback inspiration by need, for the pre-written dispute: arroser to the Paris Agreement, éclairer to Philae (the lander lacked light), réparer to CRISPR. This is a playful link, not a claim.

## Revision 2 additions (agents)

### Card fields

Each exhibit is one card. The agents read the card and nothing else. The fields:
- `plaque`, with gaps, as above.
- `limit`, the text called "face cachée" above. It is the only downside the Ombre may state for a real exhibit.
- `why` and `who`, below. They are the canned answers to the two buttons and the base for Lune's free answers.
- `sources`, for real exhibits.
- Derived at build time, never typed by hand: the set of years, numbers and capitalised names found in the plaque, limit, why and who. The Gardienne uses it as the allowlist for that exhibit.

### why and who, all twelve

Real exhibits, with sources from the sections above. The sentences use only what those sources support.

| # | FR why | FR who |
|---|---|---|
| 1 CRISPR | Elle permet de modifier l'ADN avec précision, en quelques semaines, selon le comité Nobel. | Emmanuelle Charpentier et Jennifer Doudna, prix Nobel de chimie 2020. |
| 2 Philae | C'est le premier atterrisseur posé sur une comète, malgré des harpons en panne. | La mission Rosetta de l'ESA. |
| 4 Ondes gravitationnelles | Ce sont les premières ondes gravitationnelles détectées, nées de la fusion de deux trous noirs à environ 1,3 milliard d'années-lumière. | Les détecteurs LIGO. Le Nobel de physique 2017 est allé à Rainer Weiss, Barry Barish et Kip Thorne. |
| 3 Accord de Paris | Il donne un cadre commun : bien en dessous de 2 °C, et l'effort vers 1,5 °C. | Les Parties réunies à la COP21, à Paris. |
| 5 ARN messager | Avec des modifications de bases, la réaction inflammatoire était presque supprimée, selon le comité Nobel. | Katalin Karikó et Drew Weissman, prix Nobel de médecine 2023. |
| 6 DART | Un test volontaire : l'orbite de Dimorphos a raccourci d'environ 33 minutes. | La NASA, avec la sonde DART. |

| # | EN why | EN who |
|---|---|---|
| 1 CRISPR | It lets researchers change DNA with high precision, within weeks, according to the Nobel committee. | Emmanuelle Charpentier and Jennifer Doudna, 2020 Nobel laureates in Chemistry. |
| 2 Philae | It is the first lander to touch down on a comet, despite failed harpoons. | ESA's Rosetta mission. |
| 4 Gravitational waves | They are the first gravitational waves detected, from two black holes merging about 1.3 billion light years away. | The LIGO detectors. The 2017 Nobel Prize in Physics went to Rainer Weiss, Barry Barish and Kip Thorne. |
| 3 Paris Agreement | It gives a shared frame: well below 2 °C, with efforts towards 1.5 °C. | The Parties gathered at COP21, in Paris. |
| 5 mRNA | With base modifications, the inflammatory reaction was almost removed, according to the Nobel committee. | Katalin Karikó and Drew Weissman, 2023 Nobel laureates in Medicine. |
| 6 DART | A deliberate test: Dimorphos's orbit got shorter by about 33 minutes. | NASA, with the DART probe. |

Sources for these lines are the same as in the exhibit sections. À vérifier before shipping: the Philae line "premier atterrisseur posé sur une comète" and "harpons en panne" against the ESA pages, and the "Nobel 2017" names against the APS and Nobel pages.

Fiction exhibits (all carry the FICTION stamp).

| # | FR why | FR who | EN why | EN who |
|---|---|---|---|---|
| 7 Boulangeries | Parce que la chaleur perdue d'un four peut chauffer un escalier. | Un collectif de boulangers imaginaire. | Because the lost heat of an oven can warm a stairwell. | An imaginary collective of bakers. |
| 8 Parapluie | Parce qu'une idée absurde de concours a fini par servir à tout un quartier. | Un inventeur imaginaire de 2032. | Because an absurd contest idea ended up serving a whole neighbourhood. | An imaginary inventor of 2032. |
| 9 Lavoirs | Parce qu'un vieux lavoir peut redevenir un lieu commun. | Trente villages imaginaires. | Because an old wash-house can become a common place again. | Thirty imaginary villages. |
| 10 Fil | Parce que certaines découvertes naissent d'un oubli. | Un technicien imaginaire. | Because some discoveries start with something forgotten. | An imaginary technician. |
| 11 Gestes | Parce que réparer s'apprend en regardant des mains. | Des artisans et des grands-parents imaginaires. | Because repair is learned by watching hands. | Imaginary craftspeople and grandparents. |
| 12 Musée | Parce qu'un musée du futur sert à donner envie d'agir. | Des gens réunis la nuit du 3 au 4 décembre 2026, dans la fiction. | Because a museum of the future is there to make you want to act. | People gathered on the night of 3 to 4 December 2026, in the fiction. |

### Pre-written Ombre questions (fallback for "Défier l'Ombre")

One per exhibit. FR and EN. Real exhibits: a question built from the `limit`, adding no new fact.

1. CRISPR. FR "Qui devrait décider de qui reçoit le crédit d'une invention née de plusieurs équipes ?" EN "Who should decide who gets the credit for an invention that came from several teams?"
2. Philae. FR "Un échec partiel compte-t-il comme une réussite ?" EN "Does a partial failure count as a success?"
3. Paris. FR "Un cap sans résultat garanti sert-il à quelque chose ?" EN "Is a course without a guaranteed result worth anything?"
4. Ondes. FR "Que perd-on quand un créateur disparaît avant la reconnaissance ?" EN "What is lost when a founder dies before the recognition?"
5. ARN. FR "Combien d'idées attendent encore quinze ans dans un tiroir ?" EN "How many ideas are still waiting fifteen years in a drawer?"
6. DART. FR "Un test réussi sur une cible inoffensive prouve-t-il que nous sommes prêts ?" EN "Does a successful test on a harmless target prove we are ready?"
7. Boulangeries. FR "Que se passe-t-il le jour où la boulangerie ferme ?" EN "What happens the day the bakery closes?"
8. Parapluie. FR "Qui porte l'objet quand il pèse trois kilos ?" EN "Who carries the object when it weighs three kilos?"
9. Lavoirs. FR "Qui décide qui a droit à l'eau ?" EN "Who decides who has a right to the water?"
10. Fil. FR "Peut-on se fier à ce qu'on ne comprend pas ?" EN "Can we trust what we do not understand?"
11. Gestes. FR "Un geste enregistré remplace-t-il la main qui l'enseigne ?" EN "Does a recorded gesture replace the hand that teaches it?"
12. Musée. FR "Et vous, que ferez-vous demain matin ?" EN "And you, what will you do tomorrow morning?"

### System lines (FR / EN)

- Consent: "Vos questions libres et vos inventions sont envoyées à un service d'IA (Microsoft Foundry) puis oubliées par le musée. N'écrivez aucune donnée personnelle." / "Your free questions and inventions are sent to an AI service (Microsoft Foundry), then forgotten by the museum. Do not write personal data."
- Fuzzy: "Je ne m'en souviens pas. Ce n'est pas dans mes notes, donc je ne le dis pas." / "I do not remember that. It is not in my notes, so I will not say it."
- Refusal: "Je ne réponds qu'aux questions sur ce musée. Essayez : pourquoi cela compte, ou qui l'a fait." / "I only answer questions about this museum. Try: why it matters, or who did it."
- Rate limited: "Doucement, Lune reprend son souffle. Réessayez dans une minute." / "Easy, Lune is catching her breath. Try again in a minute."
- Resting: "Les conservateurs se reposent. Les souvenirs pré-écrits restent ouverts." / "The curators are resting. The pre-written memories stay open."
- Waiting: "Les conservateurs discutent..." / "The curators are talking..."
- Not configured (shown only in the server log and the README, never to visitors): "AI is not configured. Missing variables: <names>. Running on pre-written content."

### Letter template

- FR: "Chère voyageuse, cher voyageur,\nVous avez gardé {n} souvenir(s) : {titres}.\nVotre invention, {nom}, est exposée dans la salle de 2046.\nIl reste du temps pour que tout cela devienne vrai.\nLune"
- EN: "Dear traveller,\nYou kept {n} memory(ies): {titles}.\nYour invention, {name}, is on display in the 2046 room.\nThere is still time to make all of this true.\nLune"
- The invention line is dropped if there is none. A live letter follows the same shape, up to 600 characters, and must name only kept titles and the invention.

## Revision 3 additions (shared memory)

### Seed inventions for the visitors' room

Six items, `origin = seed`. They go in `supabase/seed.sql` and, identically, in the repository as the offline fallback list. Parts are the indexes of material, gesture and need (as in the Atelier word lists, starting at 0). All are fiction by imaginary visitors. The inspiration is a real exhibit id from the cards. No digits, no names, no links.

| # | Parts | FR name | FR plaque | FR limit | Inspiration |
|---|---|---|---|---|---|
| 1 | 0,0,0 | Machine à plier en algue pour arroser | Une algue séchée se replie en entonnoir quand il pleut et conduit l'eau vers les bacs du quartier. Elle se déplie au soleil. | Elle sèche mal l'hiver et sent la mer jusqu'au printemps. | paris |
| 2 | 1,1,1 | Machine à secouer en papier pour éclairer | Un lampion de papier s'allume quand on le secoue, une minute par secousse. Les enfants l'ont adopté pour traverser la cour le soir. | Il s'éteint au premier coup de vent. | philae |
| 3 | 2,2,2 | Machine à chanter en cuivre pour réparer | Un cône de cuivre chante la note juste quand une pièce est bien remontée. On répare à l'oreille, sans notice. | Il faut une oreille musicale, et tout le monde n'en a pas. | crispr |
| 4 | 0,2,1 | Machine à chanter en algue pour éclairer | Une algue lumineuse brille plus fort quand on lui chante. Les couloirs de l'immeuble s'éclairent à la chorale du soir. | Elle s'éteint si le chœur chante faux. | philae |
| 5 | 1,0,2 | Machine à plier en papier pour réparer | Un patron de papier se plie en pièce de rechange pour les vélos du quartier. Chaque pli est un geste de la Bibliothèque. | Le papier ne tient pas sous la pluie. | crispr |
| 6 | 2,1,0 | Machine à secouer en cuivre pour arroser | Une cloche de cuivre libère une dose d'eau à chaque secousse. Le jardin partagé s'arrose à la main, sans pompe. | Un enfant enthousiaste peut noyer les radis. | paris |

| # | EN name | EN plaque | EN limit |
|---|---|---|---|
| 1 | Seaweed folding machine for watering | A dried seaweed sheet folds into a funnel when it rains and sends water to the neighbourhood planters. It unfolds in the sun. | It dries badly in winter and smells of the sea until spring. |
| 2 | Paper shaking machine for lighting | A paper lantern lights up when shaken, one minute per shake. Children adopted it to cross the yard in the evening. | It goes out at the first gust of wind. |
| 3 | Copper singing machine for mending | A copper cone sings the right note when a part is put back correctly. You repair by ear, without a manual. | It takes a musical ear, and not everyone has one. |
| 4 | Seaweed singing machine for lighting | A glowing seaweed shines brighter when sung to. The building's corridors light up at the evening choir. | It dims if the choir sings out of tune. |
| 5 | Paper folding machine for mending | A paper template folds into a spare part for neighbourhood bikes. Each fold is a gesture from the Library. | Paper does not survive rain. |
| 6 | Copper shaking machine for watering | A copper bell releases a dose of water at each shake. The shared garden is watered by hand, without a pump. | An enthusiastic child can drown the radishes. |

Tag on each: FR "Souvenir imaginé par un visiteur" (seed items say "visiteur imaginaire"), EN "Imagined by a visitor". Assembly items published with AI off show "Assemblé par un visiteur" and use the pre-written caption by need as plaque.

### Strings for the shared memory (FR / EN)

- Kept by: "gardé par {n} visiteurs" / "kept by {n} visitors" (singular "gardé par 1 visiteur" / "kept by 1 visitor").
- Room heading: "Salle des visiteurs" / "Visitors' room". Intro line: "Ce que les visiteurs ont imaginé. Aucun nom, aucun compte." / "What visitors imagined. No name, no account."
- Publish and result: "Exposer mon invention" / "Show my invention". "Votre invention est exposée pour 30 jours." / "Your invention is on display for 30 days."
- Report: "Signaler" / "Report". "Merci, c'est noté." / "Thank you, noted."
- Errors: "Fabriquez d'abord une invention dans l'Atelier (2032)." / "Build an invention in the Atelier (2032) first." "Activez la mémoire collective pour exposer." / "Turn on collective memory to show it." "La salle est en lecture seule pour le moment." / "The room is read only for now." "La salle est pleine pour aujourd'hui. Revenez plus tard." / "The room is full for today. Come back later."
- Privacy line for the room: "Seul le texte de l'invention est conservé, 30 jours, sans aucun identifiant." / "Only the invention text is kept, for 30 days, with no identifier."

### Agent role files (purpose only, Franky writes the instructions)

- `lune`: guide for one open exhibit. Output `answer`, `usedCard` (true if the card covered it), `mark` (clear, imagined or blurry). Also writes the letter.
- `ombre`: the downside voice. Output `line`, `kind` (limit or question).
- `bricole`: the inventor. Output `name` (up to 60 characters), `plaque` (up to 280), `limit` (up to 160), `inspirationId`.
- The Gardienne has no prompt. It is code.
