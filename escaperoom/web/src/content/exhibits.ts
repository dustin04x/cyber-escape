import type { Exhibit, ExhibitId } from './types'

// The twelve exhibits of version 1, in order of year.
// Real exhibits (2006 to 2026) state only facts checked in docs/sources-check.md.
// Fiction exhibits (2027 to 2046) are invented and carry the FICTION badge everywhere.
// In `options`, the position of each word is the same in French and English,
// and `correct` is the shared index of the right one.

export const EXHIBITS: readonly Exhibit[] = [
  {
    id: 'crispr',
    year: 2012,
    kind: 'real',
    room: 'vivant',
    machine: 'crispr',
    correct: [1, 2],
    fr: {
      title: 'CRISPR, les ciseaux moléculaires',
      plaque:
        "En 2012, Emmanuelle Charpentier et Jennifer Doudna montrent qu'un outil de défense des bactéries peut être reprogrammé pour couper l'ADN à l'endroit choisi. Ces [[1]] moléculaires ont reçu le prix Nobel de chimie en [[2]].",
      hidden: "D'autres chercheurs revendiquent aussi une part du mérite, et des conflits de brevets ont suivi.",
      options: [
        ['tournevis', 'ciseaux', 'grille-pain'],
        ['1969', '2031', '2020'],
      ],
    },
    en: {
      title: 'CRISPR, the molecular scissors',
      plaque:
        'In 2012, Emmanuelle Charpentier and Jennifer Doudna showed that a bacterial defence tool can be reprogrammed to cut DNA at a chosen spot. These molecular [[1]] won the Nobel Prize in Chemistry in [[2]].',
      hidden: 'Other researchers also claim a share of the credit, and patent disputes followed.',
      options: [
        ['screwdrivers', 'scissors', 'toasters'],
        ['1969', '2031', '2020'],
      ],
    },
    sources: [
      { label: 'Nobel Prize in Chemistry 2020, press release (7 October 2020)', url: 'https://www.nobelprize.org/prizes/chemistry/2020/press-release/' },
      { label: 'Nobel Prize in Chemistry 2020, popular information (discovery published in 2012)', url: 'https://www.nobelprize.org/prizes/chemistry/2020/popular-information/' },
      { label: 'Scientific American, 2020 (credit and patent disputes)', url: 'https://www.scientificamerican.com/article/nobel-prize-in-chemistry-goes-to-discovery-of-genetic-scissors-called-crispr-cas9' },
    ],
  },
  {
    id: 'philae',
    year: 2014,
    kind: 'real',
    room: 'ciel',
    correct: [1, 0],
    fr: {
      title: 'Philae se pose sur une comète',
      plaque:
        "Le 12 novembre 2014, Philae devient le premier atterrisseur posé sur une [[1]], 67P. Il rebondit deux fois avant de s'immobiliser, puis sa batterie se [[2]] en quelques jours.",
      hidden:
        "Les harpons censés l'ancrer ne se sont pas déclenchés. Philae s'est arrêté dans une zone très ombragée, avec peu de soleil chaque jour.",
      options: [
        ['pizza', 'comète', 'moustache'],
        ['vide', 'tricote', 'marie'],
      ],
    },
    en: {
      title: 'Philae lands on a comet',
      plaque:
        'On 12 November 2014, Philae became the first lander to touch down on a [[1]], 67P. It bounced twice before stopping, then its battery [[2]] within days.',
      hidden:
        'The harpoons meant to anchor it did not fire. Philae came to rest in a very shadowy area, with little sunlight each day.',
      options: [
        ['pizza', 'comet', 'moustache'],
        ['ran down', 'knitted', 'got married'],
      ],
    },
    sources: [
      { label: "ESA, Three touchdowns for Rosetta's lander", url: 'https://www.esa.int/Science_Exploration/Space_Science/Rosetta/Three_touchdowns_for_Rosetta_s_lander' },
      { label: 'DLR, Ten years ago Philae became the first probe to land on a comet', url: 'https://www.dlr.de/en/blog/archive/2024/ten-years-ago-philae-becomes-first-probe-to-land-on-a-comet' },
    ],
  },
  {
    id: 'paris',
    year: 2015,
    kind: 'real',
    room: 'ensemble',
    correct: [1, 1],
    fr: {
      title: "L'accord de Paris",
      plaque:
        "Le 12 décembre 2015, à la COP21, l'accord de Paris est adopté. Il vise à tenir le réchauffement bien en dessous de [[1]] °C et à poursuivre l'effort vers [[2]] °C.",
      hidden:
        "L'accord fixe un cap, pas un résultat. Tenir 1,5 °C demande des baisses d'émissions rapides, que l'accord seul ne garantit pas.",
      options: [
        ['12', '2', '40'],
        ['9', '1,5', '0'],
      ],
    },
    en: {
      title: 'The Paris Agreement',
      plaque:
        'On 12 December 2015, at COP21, the Paris Agreement was adopted. It aims to hold warming well below [[1]] °C and to pursue efforts towards [[2]] °C.',
      hidden:
        'The agreement sets a course, not a result. Holding 1.5 °C needs fast emission cuts, which the agreement alone does not guarantee.',
      options: [
        ['12', '2', '40'],
        ['9', '1.5', '0'],
      ],
    },
    sources: [
      { label: 'UNFCCC, The Paris Agreement', url: 'https://unfccc.int/process-and-meetings/the-Paris-agreement' },
      { label: 'UNFCCC, Key aspects of the Paris Agreement', url: 'https://unfccc.int/most-requested/key-aspects-of-the-paris-agreement' },
    ],
  },
  {
    id: 'ligo',
    year: 2015,
    kind: 'real',
    room: 'ciel',
    correct: [0, 1],
    fr: {
      title: 'Les ondes gravitationnelles',
      plaque:
        "En 2015, les détecteurs LIGO captent pour la première fois des ondes gravitationnelles, nées de la fusion de deux [[1]] à plus d'un milliard d'années-lumière. Ce travail a reçu le prix Nobel de physique en [[2]].",
      hidden:
        "Ronald Drever, que beaucoup attendaient parmi les lauréats, est mort en mars 2017. Le prix Nobel ne se donne pas à titre posthume.",
      options: [
        ['trous noirs', 'ballons', 'cantines'],
        ['1905', '2017', '2040'],
      ],
    },
    en: {
      title: 'Gravitational waves',
      plaque:
        'In 2015, the LIGO detectors picked up gravitational waves for the first time, from the merger of two [[1]] more than a billion light years away. This work won the Nobel Prize in Physics in [[2]].',
      hidden:
        'Ronald Drever, whom many expected to share the prize, died in March 2017. The Nobel Prize cannot be awarded to someone who has died.',
      options: [
        ['black holes', 'balloons', 'canteens'],
        ['1905', '2017', '2040'],
      ],
    },
    sources: [
      { label: 'APS News, 2017 Nobel Prize in Physics (LIGO, 14 September 2015, Drever)', url: 'https://www.aps.org/apsnews/2017/11/2017-nobel-prize-in-physics' },
      { label: 'CNRS News, merger of two black holes, over a billion light years away', url: 'https://news.cnrs.fr/node/900' },
    ],
  },
  {
    id: 'mrna',
    year: 2020,
    kind: 'real',
    room: 'vivant',
    correct: [0, 2],
    fr: {
      title: 'Les vaccins à ARN messager',
      plaque:
        "Le 2 décembre 2020, le Royaume-Uni autorise son premier vaccin contre la Covid-19. Il repose sur de l'[[1]] messager, rendu utilisable par les travaux de Katalin Karikó et Drew Weissman, prix Nobel de médecine en [[2]].",
      hidden: 'Les résultats récompensés ont été publiés en 2005, quinze ans avant la pandémie de Covid-19.',
      options: [
        ['ARN', 'pain', 'sirop'],
        ['1989', '2044', '2023'],
      ],
    },
    en: {
      title: 'mRNA vaccines',
      plaque:
        'On 2 December 2020, the United Kingdom approved its first COVID-19 vaccine. It relies on messenger [[1]], made usable by the work of Katalin Karikó and Drew Weissman, Nobel laureates in Medicine in [[2]].',
      hidden: 'The prize-winning results were published in 2005, fifteen years before the COVID-19 pandemic.',
      options: [
        ['RNA', 'bread', 'syrup'],
        ['1989', '2044', '2023'],
      ],
    },
    sources: [
      { label: 'MHRA, approval of the first UK COVID-19 vaccine (2 December 2020)', url: 'https://www.gov.uk/government/news/uk-medicines-regulator-gives-approval-for-first-uk-covid-19-vaccine' },
      { label: 'MHRA, the approved vaccine is an mRNA vaccine', url: 'https://www.gov.uk/government/publications/regulatory-approval-of-pfizer-biontech-vaccine-for-covid-19' },
      { label: 'Nobel Prize in Physiology or Medicine 2023, press release (results published in 2005)', url: 'https://www.nobelprize.org/prizes/medicine/2023/press-release/' },
    ],
  },
  {
    id: 'dart',
    year: 2022,
    kind: 'real',
    room: 'ciel',
    machine: 'dart',
    correct: [0, 1],
    fr: {
      title: "DART dévie une lune d'astéroïde",
      plaque:
        "En 2022, la sonde DART de la NASA s'écrase volontairement sur Dimorphos, une petite lune d'astéroïde. Son orbite autour de Didymos raccourcit d'environ [[1]] minutes. Pour la première fois, l'humanité [[2]] volontairement le mouvement d'un astre.",
      hidden:
        "C'était un test sur une cible inoffensive. Avant l'impact, on attendait environ 10 minutes de changement, pas 33.",
      options: [
        ['33', '3', '330'],
        ['mange', 'change', 'dessine'],
      ],
    },
    en: {
      title: 'DART nudges an asteroid moon',
      plaque:
        "In 2022, NASA's DART probe crashed on purpose into Dimorphos, a small asteroid moon. Its orbit around Didymos got shorter by about [[1]] minutes. For the first time, humanity [[2]] the motion of a celestial body on purpose.",
      hidden:
        'It was a test on a harmless target. Before impact, about 10 minutes of change was expected, not 33.',
      options: [
        ['33', '3', '330'],
        ['ate', 'changed', 'drew'],
      ],
    },
    sources: [
      { label: "NASA, DART impact changed the asteroid's motion (impact on 26 September 2022, first time, no hazard)", url: 'https://www.nasa.gov/news-release/nasa-confirms-dart-mission-impact-changed-asteroids-motion-in-space' },
      { label: 'Nature 2023 via PubMed Central (orbital period change of 33.0 minutes, plus or minus 1.0)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10115635/' },
      { label: 'CBS News (about 10 minutes expected before impact)', url: 'https://www.cbsnews.com/news/nasa-dart-asteroid-crash-success-changed-course' },
    ],
  },
  {
    id: 'boulangeries',
    year: 2029,
    kind: 'fiction',
    room: 'ensemble',
    correct: [0, 1],
    fr: {
      title: 'Les boulangeries chauffantes',
      plaque:
        "En 2029, un collectif de [[1]] de quartier branche la chaleur de ses fours sur le chauffage de l'immeuble voisin. Il récupère la [[2]] qui partait par la cheminée, et l'escalier est tiède avant le lever du soleil.",
      hidden:
        "Le système repose sur un pari. Si la boulangerie ferme, l'immeuble a froid. Il a fallu un second réseau de secours en 2031.",
      options: [
        ['boulangers', 'pirates', 'dentistes'],
        ['rumeur', 'chaleur', 'moustache'],
      ],
    },
    en: {
      title: 'The heating bakeries',
      plaque:
        "In 2029, a collective of neighbourhood [[1]] connects the heat of their ovens to the next building's heating. It recovers the [[2]] that used to leave through the chimney, and the stairwell is warm before sunrise.",
      hidden:
        'The system rests on a bet. If the bakery closes, the building gets cold. A backup network was needed by 2031.',
      options: [
        ['bakers', 'pirates', 'dentists'],
        ['gossip', 'heat', 'moustache'],
      ],
    },
    sources: [],
  },
  {
    id: 'parapluie',
    year: 2032,
    kind: 'fiction',
    room: 'lepine',
    machine: 'atelier',
    correct: [1, 2],
    fr: {
      title: 'Le parapluie-citerne',
      plaque:
        'Au concours Lépine 2032, un inventeur présente un parapluie qui [[1]] la pluie dans son manche. Vidé dans une citerne de rue, il [[2]] le jardin partagé.',
      hidden:
        "Plein, il pèse trois kilos et personne n'en voulait. Ce sont les voisins qui l'ont sauvé, en l'adoptant pour la citerne.",
      options: [
        ['insulte', 'stocke', 'chante'],
        ['épouse', 'invite', 'arrose'],
      ],
    },
    en: {
      title: 'The umbrella-cistern',
      plaque:
        'At the 2032 Lépine contest, an inventor shows an umbrella that [[1]] rain in its handle. Emptied into a street cistern, it [[2]] the shared garden.',
      hidden:
        'Full, it weighs three kilos and nobody wanted it. The neighbours saved it by adopting it for the cistern.',
      options: [
        ['insults', 'stores', 'sings'],
        ['marries', 'invites', 'waters'],
      ],
    },
    sources: [],
  },
  {
    id: 'lavoirs',
    year: 2035,
    kind: 'fiction',
    room: 'ensemble',
    correct: [2, 0],
    fr: {
      title: 'Les lavoirs rouverts',
      plaque:
        "En 2035, trente villages rouvrent leur vieux lavoir comme point d'eau partagé et lieu de [[1]]. On y lave, on y [[2]] l'eau de pluie, on y discute plus longtemps que prévu.",
      hidden:
        "Les villages sans lavoir ont réclamé leur part. L'accès à l'eau est devenu un débat de plus, et il dure encore.",
      options: [
        ['karaoké', 'douane', 'rencontre'],
        ['filtre', 'applaudit', 'adopte'],
      ],
    },
    en: {
      title: 'The wash-houses reopened',
      plaque:
        'In 2035, thirty villages reopen their old wash-house as a shared water point and a place to [[1]]. People wash clothes, [[2]] rainwater, and talk longer than planned.',
      hidden:
        'Villages without a wash-house asked for their share. Access to water became one more debate, and it still goes on.',
      options: [
        ['do karaoke', 'clear customs', 'meet'],
        ['filter', 'applaud', 'adopt'],
      ],
    },
    sources: [],
  },
  {
    id: 'fil',
    year: 2038,
    kind: 'fiction',
    room: 'lepine',
    correct: [0, 2],
    fr: {
      title: 'Le fil qui se souvient',
      plaque:
        "Un technicien oublie un échantillon de fibre dans un lave-linge. Le fil se met à [[1]] sa forme d'origine, comme s'il s'en [[2]]. Le vêtement se répare presque tout seul.",
      hidden:
        "On ne sait toujours pas pourquoi cela marche. L'équipe a publié l'accident avant de le comprendre.",
      options: [
        ['retrouver', 'manger', 'voler'],
        ['ennuyait', 'moquait', 'souvenait'],
      ],
    },
    en: {
      title: 'The thread that remembers',
      plaque:
        'A technician forgets a fibre sample in a washing machine. The thread starts to [[1]] its original shape, as if it [[2]] it. The garment almost mends itself.',
      hidden:
        'Nobody knows yet why it works. The team published the accident before understanding it.',
      options: [
        ['recover', 'eat', 'steal'],
        ['was bored by', 'mocked', 'remembered'],
      ],
    },
    sources: [],
  },
  {
    id: 'gestes',
    year: 2042,
    kind: 'fiction',
    room: 'ensemble',
    correct: [2, 0],
    fr: {
      title: 'La Bibliothèque des Gestes',
      plaque:
        'En 2042, des artisans et des grands-parents enregistrent leurs gestes de réparation : souder, coudre, [[1]] un vélo. La bibliothèque est ouverte à [[2]], et on y emprunte un geste comme un livre.',
      hidden:
        "Un geste enregistré ne remplace pas la main qui le montre. Les ateliers en présence restent la partie lente et indispensable.",
      options: [
        ['hypnotiser', 'déguster', 'réparer'],
        ['toutes et tous', 'personne', 'les pigeons'],
      ],
    },
    en: {
      title: 'The Library of Gestures',
      plaque:
        'In 2042, craftspeople and grandparents record their repair gestures: soldering, sewing, [[1]] a bike. The library is open to [[2]], and you borrow a gesture like a book.',
      hidden:
        'A recorded gesture does not replace the hand that shows it. In-person workshops stay the slow, essential part.',
      options: [
        ['hypnotising', 'tasting', 'fixing'],
        ['everyone', 'nobody', 'pigeons'],
      ],
    },
    sources: [],
  },
  {
    id: 'musee',
    year: 2046,
    kind: 'fiction',
    room: 'sortie',
    correct: [0, 1],
    fr: {
      title: 'Le musée lui-même',
      plaque:
        "En 2046, ce musée existe encore. Il a été monté par des gens qui se sont [[1]] la nuit du 3 au 4 décembre 2026 pour ne pas oublier. Votre carnet est la dernière pièce, et à vous de [[2]] la suite.",
      hidden: 'Un musée du futur ne prouve rien. Il donne envie, et le reste, c\'est du travail.',
      options: [
        ['réunis', 'fâchés', 'endormis'],
        ['bouder', 'construire', 'oublier'],
      ],
    },
    en: {
      title: 'The museum itself',
      plaque:
        'In 2046, this museum still exists. It was built by people who [[1]] on the night of 3 to 4 December 2026 so they would not forget. Your notebook is the last exhibit, and the next step is yours to [[2]].',
      hidden: 'A museum of the future proves nothing. It makes you want to act, and the rest is work.',
      options: [
        ['gathered', 'fell out', 'fell asleep'],
        ['sulk', 'build', 'forget'],
      ],
    },
    sources: [],
  },
]

export const EXHIBIT_BY_ID: Readonly<Record<ExhibitId, Exhibit>> = Object.fromEntries(
  EXHIBITS.map((e) => [e.id, e]),
) as Record<ExhibitId, Exhibit>

export const REAL_RANGE = [2006, 2026] as const
export const FICTION_RANGE = [2027, 2046] as const
