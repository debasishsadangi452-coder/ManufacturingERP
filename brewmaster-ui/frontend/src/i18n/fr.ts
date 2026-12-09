import type { LandingContent } from './types';

/**
 * French landing copy.
 *
 * Vouvoiement throughout — tutoiement would be inappropriate for French B2B,
 * where "vous" is expected even in modern SaaS marketing.
 *
 * Uses the vocabulary French manufacturers actually use rather than English
 * borrowings: TRS (taux de rendement synthétique) not OEE, nomenclature not
 * BOM, ordre de fabrication, point de commande, stock dormant, coût de
 * revient, bon de livraison, RGPD. "Stock" is the inventory you hold;
 * "inventaire" is the act of counting it, so the two are not interchangeable.
 *
 * Needs review by a native speaker before launch.
 *
 * NOTE: `id` and `sectionId` values stay identical across every locale. They
 * are DOM anchors and React keys, not copy.
 */
export const fr: LandingContent = {
  meta: {
    localeName: 'Français',
    switchTo: 'View in English',
  },

  nav: {
    links: [
      { label: 'Accueil', sectionId: 'home' },
      { label: 'Modules', sectionId: 'modules' },
      { label: 'Équipe IA', sectionId: 'ai-team' },
      { label: 'Secteurs', sectionId: 'industries' },
      { label: 'Questions', sectionId: 'faq' },
    ],
    partnership: 'Partenariat Microsoft',
    contactSales: 'Contacter le service commercial',
  },

  hero: {
    headlinePrefix: 'ERP autonome doté d’IA pour',
    rotatingWords: [
      'l’industrie et la production',
      'la distribution et les stocks',
      'la planification de production',
      'la chaîne d’approvisionnement',
      'le pilotage financier en temps réel',
    ],
    subhead:
      'Pilotez la production, la distribution, les stocks, les achats et la planification dans un seul ERP doté d’IA. Conçu pour les équipes qui travaillent sur tableurs, sur QuickBooks ou sans aucun ERP — et pour celles qui remplacent un système vieillissant.',
    cta: 'Contacter le service commercial',
    dashboardAlt:
      'Tableau de bord VGT ERP AI présentant les stocks, les achats et la planification de production industrielle',
  },

  industryStrip: {
    eyebrow: 'Conçu pour tous les secteurs à forte intensité opérationnelle',
    industries: [
      'Industrie et robotique',
      'Agroalimentaire',
      'Textile et habillement',
      'Chimie et procédés',
      'Électronique',
      'Transport et logistique',
      'Distribution et entreposage',
      'Commerce et négoce',
      'Santé et pharmacie',
      'Énergie et services publics',
    ],
  },

  startingPoints: {
    headline: 'Quel que soit votre point de départ,',
    headlineAccent: 'le pas à franchir est le même',
    subhead:
      'VGT ERP AI est conçu pour les entreprises sans aucun ERP — comme pour celles qui subissent un ERP qui se contente de stocker des données.',
    playVideo: 'Lire la vidéo',
    pauseVideo: 'Mettre en pause',
    muteVideo: 'Couper le son',
    unmuteVideo: 'Activer le son',
  },

  problem: {
    headline: 'Si votre entreprise fonctionne ainsi aujourd’hui,',
    headlineAccent: 'c’est précisément pour cela que nous l’avons conçu',
    subhead:
      'La plupart des industriels et des distributeurs ne perdent pas d’argent sur une grande défaillance. Ils en perdent sur les tableurs, QuickBooks, les logiciels qui ne communiquent pas, les processus papier, les commandes passées par messagerie, les commandes oubliées, les écarts de stock et la ressaisie manuelle — chaque jour, discrètement.',
    pains: [
      {
        id: 'spreadsheets',
        title: 'Le tableur comme système de référence',
        description:
          'Stocks, commandes et coûts vivent dans des fichiers qu’une seule personne maîtrise vraiment, et chaque version diffère légèrement.',
      },
      {
        id: 'quickbooks',
        title: 'QuickBooks et logiciels non connectés',
        description:
          'La comptabilité voit un chiffre, l’atelier en voit un autre, et rapprocher les deux coûte une journée de travail manuel.',
      },
      {
        id: 'paper',
        title: 'Des processus atelier sur papier',
        description:
          'Ordres de fabrication, fiches de contrôle et bons de livraison sur papier : la donnée arrive tard, incomplète, ou jamais.',
      },
      {
        id: 'whatsapp',
        title: 'Des commandes gérées par messagerie',
        description:
          'Commandes clients et relances fournisseurs dispersées dans les conversations, sans trace exploitable en cas de litige.',
      },
      {
        id: 'missed-orders',
        title: 'Commandes oubliées et ressaisie',
        description:
          'La même commande est saisie trois fois — devis, expédition, facture — et l’une des trois finit par être erronée.',
      },
      {
        id: 'inventory-errors',
        title: 'Des écarts de stock que personne ne détecte',
        description:
          'Le stock à l’écran et le stock en rayon s’écartent jusqu’à la rupture qui arrête la ligne, ou jusqu’au stock dormant qui immobilise la trésorerie.',
      },
    ],
  },

  whoItsFor: {
    eyebrow: 'À QUI CELA S’ADRESSE',
    headline: 'Conçu pour les opérations exigeantes de',
    headlineAccent: 'l’industrie et de la distribution',
    subhead:
      'PME et ETI industrielles et de distribution — qu’il s’agisse de votre premier ERP ou du remplacement d’un système qui n’a jamais tenu ses promesses. Pensé pour que le directeur financier, le directeur des opérations, le responsable de site et le responsable supply chain obtiennent chacun la réponse qu’il attend du même système.',
    businesses: [
      {
        id: 'smb-manufacturing',
        title: 'PME et ETI industrielles',
        description:
          'Sites uniques ou ateliers à la commande qui ont dépassé les limites du tableur sans pouvoir absorber un projet de deux ans.',
      },
      {
        id: 'multi-plant',
        title: 'Groupes multi-sites et multi-sociétés',
        description:
          'Plusieurs usines, entrepôts ou entités juridiques qui ont besoin d’une vision consolidée des stocks, des coûts et des marges.',
      },
      {
        id: 'distribution',
        title: 'Distributeurs et logisticiens',
        description:
          'Stocks multi-dépôts, achats et expédition, où la fiabilité des stocks et le respect des délais déterminent la marge.',
      },
    ],
  },

  whyVgt: {
    headline: 'Six raisons de choisir',
    headlineAccent: 'VGT ERP AI',
    reasons: [
      {
        id: 'native-ai',
        title: 'Une IA native, pas ajoutée après coup',
        description:
          'La prévision et la recommandation vivent dans chaque module — pas dans un module d’analyse annexe que personne n’ouvrira.',
      },
      {
        id: 'ask-anything',
        title: 'Interrogez votre entreprise librement',
        description:
          'L’assistant interne répond instantanément sur les stocks, les marges, les commandes et les machines, en langage courant.',
      },
      {
        id: 'migrate-fresh',
        title: 'Migrer ou partir de zéro',
        description:
          'Importez vos données de base et votre historique depuis l’ERP existant, ou démarrez à blanc si vous n’en avez jamais eu. Les deux voies démarrent vite.',
      },
      {
        id: 'weeks-to-value',
        title: 'Des semaines pour créer de la valeur, pas des années',
        description:
          'Le déploiement modulaire fait produire des résultats au premier module pendant que le reste se paramètre encore.',
      },
      {
        id: 'cost-visible',
        title: 'Des coûts que vous voyez',
        description:
          'Dérive des prix d’achat, capacité inutilisée, heures supplémentaires et stock dormant présentés comme des gains chiffrés en euros, pas comme des tableaux bruts.',
      },
      {
        id: 'anomaly-watch',
        title: 'Surveillance des anomalies et des fraudes',
        description:
          'La surveillance continue signale les écritures inhabituelles, les doubles facturations et les pics de consommation avant qu’ils ne deviennent des pertes.',
      },
    ],
  },

  erpComparison: {
    headline: 'Un ERP classique enregistre.',
    headlineAccent: 'ERP AI décide.',
    subhead: 'Le même socle opérationnel. Un retour sur investissement radicalement différent.',
    traditionalLabel: 'ERP classique',
    aiLabel: 'VGT ERP AI',
    traditionalFeatures: [
      'Stocke et organise les données de gestion',
      'Standardise les processus',
      'Produit des rapports opérationnels',
      'Laisse l’interprétation à l’utilisateur',
      'Réagit après les événements',
      'Dépend fortement de l’analyse manuelle',
      'Personnalisations lentes et rigides',
      'Visibilité cloisonnée par service',
    ],
    aiFeatures: [
      'Apprend en continu de vos données',
      'Anticipe la demande et les tendances',
      'Recommande la meilleure décision',
      'Automatise les tâches répétitives',
      'Détecte les anomalies et les fraudes',
      'Identifie les gisements d’économies',
      'Optimise la production et les stocks',
      'Appuie la direction par des recommandations',
    ],
    matrixHeaders: { area: 'Domaine', traditional: 'ERP classique', vgt: 'VGT ERP AI' },
    matrix: [
      { area: 'Productivité', traditional: 'Moyenne', vgt: 'Très élevée' },
      { area: 'Automatisation', traditional: 'Modérée', vgt: 'Étendue' },
      { area: 'Rapidité de décision', traditional: 'Heures ou jours', vgt: 'Minutes ou secondes' },
      { area: 'Fiabilité des prévisions', traditional: 'Modérée', vgt: 'Élevée' },
      { area: 'Réduction des coûts', traditional: 'Limitée', vgt: 'Significative' },
      { area: 'Expérience client', traditional: 'Standard', vgt: 'Personnalisée et proactive' },
      { area: 'Appui à la direction', traditional: 'Rapports', vgt: 'Recommandations IA' },
      { area: 'Retour sur investissement', traditional: '2 à 4 ans', vgt: '12 à 24 mois' },
    ],
  },

  oneScreen: {
    headline: 'Toute votre exploitation,',
    headlineAccent: 'sur un seul écran intelligent',
    subhead:
      'Sans chercher dans les menus ni attendre un rapport. Le centre de pilotage montre ce qui se passe maintenant — et ce que l’IA vous recommande de faire ensuite.',
    imageAlt:
      'Tableau de bord des effectifs VGT ERP AI : planification des équipes, analyse de productivité et affectation par compétence',
    features: [
      {
        id: 'ai-first',
        title: 'Une navigation pensée pour l’IA',
        description:
          'Chaque module — production, stocks, achats, qualité et demande — animé par une intelligence native.',
      },
      {
        id: 'live-picture',
        title: 'Une vision opérationnelle en direct',
        description:
          'TRS, respect des délais, taux de conformité et taux d’utilisation des sites actualisés en continu.',
      },
      {
        id: 'act-now',
        title: 'Agissez depuis le tableau de bord',
        description:
          'Lancez un ordre de fabrication, exécutez une prévision de demande ou validez un achat depuis le même écran.',
      },
    ],
  },

  rollout: {
    eyebrow: 'COMMENT SE DÉROULE LE DÉPLOIEMENT',
    headline: 'En production en quelques semaines,',
    headlineAccent: 'pas en quelques années',
    subhead:
      'Un déploiement par étapes, conçu pour que vos équipes ne s’arrêtent jamais de travailler pendant la mise en place.',
    steps: [
      {
        step: 'ÉTAPE 1',
        title: 'Diagnostic en 30 minutes',
        description:
          'Nous cartographions votre fonctionnement actuel — tableurs, ERP vieillissant ou papier — et repérons où le temps, le stock et la marge se perdent aujourd’hui.',
      },
      {
        step: 'ÉTAPE 2',
        title: 'Données de base prêtes',
        description:
          'Articles, nomenclatures, fournisseurs, clients et soldes d’ouverture importés et contrôlés. Sans ressaisir des années d’historique.',
      },
      {
        step: 'ÉTAPE 3',
        title: 'Mise en production module par module',
        description:
          'Le module le plus critique démarre en premier et produit des résultats pendant que le reste se paramètre.',
      },
      {
        step: 'ÉTAPE 4',
        title: 'L’IA gagne en effet cumulé',
        description:
          'Les prévisions s’affinent, les anomalies sont détectées et le copilote répond à vos équipes avant qu’elles n’ouvrent un rapport.',
      },
    ],
  },

  coreModules: {
    headline: 'Chaque domaine clé, avec',
    headlineAccent: 'l’intelligence intégrée',
    subhead:
      'Pas dix outils assemblés bout à bout : un seul modèle de données, une seule IA, un seul identifiant pour toute l’exploitation.',
    modules: [
      { id: 'production', title: 'Production', description: 'Ordonnancement optimisé par IA, TRS en direct et détection des goulots avant l’arrêt de ligne.' },
      { id: 'inventory', title: 'Stocks', description: 'Niveaux pilotés par la demande, points de commande automatiques, fin du stock dormant.' },
      { id: 'purchase', title: 'Achats', description: 'Notation des fournisseurs, alertes sur les tendances de prix et quantités suggérées par l’IA.' },
      { id: 'sales-crm', title: 'Ventes et CRM', description: 'Du devis à l’expédition dans un même flux, avec probabilité de signature et relances de réassort.' },
      { id: 'quality', title: 'Qualité', description: 'Plans de contrôle, analyse des rebuts et détection automatique des causes racines.' },
      { id: 'maintenance', title: 'Maintenance', description: 'Alertes de panne prédictives issues des données machine et de l’historique d’intervention.' },
      { id: 'logistics', title: 'Expédition et logistique', description: 'Plan de chargement, engagements de livraison et coût de transport visible par commande.' },
      { id: 'workforce', title: 'Personnel', description: 'Planification des équipes, analyse de productivité et affectation par compétence.' },
      { id: 'finance', title: 'Finance', description: 'Coût de revient en direct, détection des pertes de marge et prévision de trésorerie, avec intégration QuickBooks.' },
      { id: 'ai-chatbot', title: 'Assistant IA', description: 'Posez toutes vos questions sur les stocks, les marges, les commandes et les machines en langage courant.' },
    ],
  },

  featureTabs: {
    headline: 'Conçu pour les opérations à forte cadence.',
    subhead:
      'Facturation multi-auxiliaires automatisée et pilotage industriel fonctionnant de concert, sans rupture.',
    ctaPrefix: 'Contacter le service commercial pour',
    blocks: [
      {
        id: 'billing',
        moduleName: 'Facturation autonome',
        title: 'Facturation multi-auxiliaires sans intervention humaine',
        description:
          'Automatisez la facturation à fort volume avec calcul de TVA en temps réel, couverture de change et synchronisation immédiate des comptes auxiliaires de l’ERP.',
        highlights: [
          'Plus de 140 journaux de conversion de devises automatisés',
          'Traçabilité prête pour les audits ISO et SOC2',
          'Détection et résolution des litiges en moins d’une seconde',
        ],
      },
      {
        id: 'plant',
        moduleName: 'Pilotage industriel',
        title: 'Télémétrie et supervision IoT industrielle en temps réel',
        description:
          'Connectez les ateliers, la robotique et les lignes d’assemblage directement à des modèles d’IA prédictive pour maximiser le taux de rendement synthétique (TRS).',
        highlights: [
          'Alerte de panne équipement 48 heures à l’avance',
          'Optimisation dynamique de la consommation d’énergie',
          'Déclenchement automatique du réapprovisionnement',
        ],
      },
    ],
  },

  aiAgents: [
    {
      id: 'plant_manager',
      name: 'IA Responsable de site',
      tagline: 'Sachez immédiatement quelle ligne de production perd de l’argent',
      role: 'L’agent transversal de la direction. Il voit tous les services et répond aux questions inter-métiers.',
      prompts: ['Quelle ligne de production perd de l’argent ?', 'Donne-moi une vue d’ensemble de l’usine'],
    },
    {
      id: 'procurement',
      name: 'IA Achats',
      tagline: 'Réduisez les stocks de 30 % — ne réapprovisionnez que le nécessaire, au meilleur fournisseur',
      role: 'Détecte les stocks bas, recommande le meilleur fournisseur et prépare les commandes d’achat pour validation en un clic.',
      prompts: ['Commander 5000 bouteilles en verre ambré', 'Que faut-il réapprovisionner ?'],
    },
    {
      id: 'finance',
      name: 'IA Finance',
      tagline: 'Anticipez la trésorerie du mois prochain avant qu’elle ne se réalise',
      role: 'Votre directeur financier augmenté : prévisions de trésorerie, santé budgétaire et maîtrise des dépenses à la demande.',
      prompts: ['Quelle sera notre trésorerie le mois prochain ?', 'Donne-moi une synthèse financière'],
    },
    {
      id: 'maintenance',
      name: 'IA Maintenance',
      tagline: 'Anticipez une panne machine 12 jours avant',
      role: 'Vous fait passer du préventif au prédictif : prévoit les pannes et planifie la maintenance automatiquement.',
      prompts: ['Quelles machines risquent de tomber en panne ?', 'Montre l’état des équipements'],
    },
    {
      id: 'planner',
      name: 'IA Planification',
      tagline: '« Peut-on livrer la commande du client ABC avant vendredi ? » — réponse en quelques secondes',
      role: 'Vérifie la disponibilité machine, les effectifs, la matière et les heures supplémentaires pour trancher immédiatement sur la faisabilité.',
      prompts: ['Peut-on produire 5000 unités avant vendredi ?', 'Qu’est-ce qui tourne sur les lignes en ce moment ?'],
    },
    {
      id: 'quality',
      name: 'IA Qualité',
      tagline: 'Identifiez la ligne au plus fort taux de rebut et stoppez le défaut à la source',
      role: 'Votre contrôleur qualité augmenté : concentration des rebuts, tendances de défauts et performance par opérateur.',
      prompts: ['Quelle ligne a le taux de rebut le plus élevé ?', 'Quels sont nos principaux types de défauts ?'],
    },
    {
      id: 'sales',
      name: 'IA Assistant commercial',
      tagline: 'Ne perdez plus un client en silence — repérez qui a cessé de commander',
      role: 'Repère les clients dormants, suit les commandes en cours et enregistre de nouvelles ventes en quelques secondes.',
      prompts: ['Quels clients n’ont pas commandé depuis 90 jours ?'],
    },
  ],

  aiTeam: {
    eyebrow: 'Effectif autonome',
    headline: 'Découvrez votre',
    headlineAccent: 'équipe IA',
    subhead:
      '7 agents copilotes spécialisés qui travaillent 24 h/24 sur le pilotage industriel, la finance, la qualité, les achats, la maintenance, la production et les ventes.',
    imageAlt:
      'Agents copilotes VGT ERP AI intervenant sur la production, les stocks, les achats et la finance',
  },

  industries: {
    eyebrow: 'Adapté aux secteurs complexes',
    headline: 'Conçu pour les secteurs',
    headlineAccent: 'qui produisent réellement',
  },

  industryGrid: {
    eyebrow: 'Secteurs visés',
    headline: 'Adapté aux secteurs complexes.',
    subhead:
      'Des modules d’IA industrielle préconfigurés pour les exigences réglementaires strictes, les volumes extrêmes et les migrations d’ERP vieillissants.',
    items: [
      { id: 'manufacturing', name: 'Industrie et robotique', statLabel: 'TRS', description: 'Télémétrie d’assemblage autonome, achat prédictif de pièces et optimisation des îlots robotisés.' },
      { id: 'energy', name: 'Énergie et services publics', statLabel: 'Variation de charge', description: 'Synchronisation du comptage intelligent, équilibrage des renouvelables et modélisation de la durée de vie des actifs.' },
      { id: 'healthcare', name: 'Santé et pharmacie', statLabel: 'Traçabilité', description: 'Télémétrie de chaîne du froid conforme, chaîne d’approvisionnement des essais cliniques et suivi des lots.' },
      { id: 'logistics', name: 'Transport et logistique portuaire', statLabel: 'Synchronisation manifeste', description: 'Acheminement multimodal, dédouanement automatisé et suivi des conteneurs.' },
      { id: 'retail', name: 'Commerce omnicanal et e-commerce', statLabel: 'Fiabilité des stocks', description: 'Comptes de stock unifiés, tarification dynamique par IA et réassort fournisseur automatisé.' },
      { id: 'finance', name: 'Banque et finance d’entreprise', statLabel: 'Rapprochements par jour', description: 'Consolidation multi-entités, position de trésorerie en temps réel et déclarations fiscales automatisées.' },
    ],
  },

  microsoft: {
    eyebrow: 'ALLIANCE STRATÉGIQUE DE CO-VENTE MICROSOFT',
    marketplaceLabel: 'MARKETPLACE',
    marketplaceValue: 'Prêt pour la co-vente IP',
    headline: 'Intégration approfondie à Microsoft Azure et Dynamics 365.',
    body: 'Déployez VGT ERP AI nativement dans votre abonnement Azure existant. Reliez Dynamics 365 Business Central, la télémétrie Power BI et Azure OpenAI Service sans friction de sortie de données.',
    imageAlt:
      'Responsable des opérations utilisant VGT ERP AI avec Microsoft Dynamics 365 et Azure AI',
  },

  faq: {
    eyebrow: 'QUESTIONS FRÉQUENTES',
    headline: 'Tout ce qu’il faut savoir sur',
    headlineAccent: 'VGT ERP AI',
    subhead:
      'Réponses destinées aux entreprises qui achètent leur premier ERP et quittent tableurs et QuickBooks, à celles qui remplacent un système vieillissant, et aux questions techniques, de conformité et de déploiement qui suivent.',
    supportTitle: 'Une question d’architecture spécifique ?',
    supportBody: 'Échangez directement avec nos architectes solutions et nos ingénieurs sécurité.',
    supportCta: 'Parler à un ingénieur',
    items: [
      {
        id: 'faq-no-erp',
        question: 'Quel ERP choisir pour une entreprise industrielle qui n’en a encore aucun ?',
        answer:
          'Si vous travaillez aujourd’hui sur tableurs, QuickBooks, papier ou messagerie, le bon premier ERP est celui qui reprend ce que vous avez déjà et démarre par étapes. VGT ERP AI ne suppose aucun ERP préexistant : nous importons articles, nomenclatures, fournisseurs, clients et soldes d’ouverture, puis mettons en production le module le plus critique en 2 à 4 semaines pendant que le reste se paramètre.',
      },
      {
        id: 'faq-spreadsheets',
        question: 'Puis-je remplacer les tableurs et QuickBooks par un seul système ?',
        answer:
          'Oui. Stocks, achats, planification de production, ventes, expédition et finance fonctionnent dans un seul système : la même commande n’est jamais saisie trois fois. Le module finance prend en charge la reprise et la synchronisation QuickBooks, vous migrez donc sans abandonner votre historique comptable ni ressaisir des années de données.',
      },
      {
        id: 'faq-alternative',
        question: 'Existe-t-il une alternative plus simple à NetSuite, SAP Business One ou Odoo ?',
        answer:
          'VGT ERP AI est conçu comme une alternative plus légère pour les entreprises qui ne veulent pas d’un projet de plusieurs années. Le pilote se déroule en 2 à 4 semaines contre 12 à 24 mois pour une suite classique, le retour sur investissement se situe entre 12 et 24 mois au lieu de 2 à 4 ans, et la prévision par IA, la détection d’anomalies et les recommandations sont intégrées à chaque module au lieu d’être vendues comme un produit d’analyse distinct.',
      },
      {
        id: 'faq-ai-native',
        question: 'Quelle différence entre un ERP nativement doté d’IA et un ERP classique auquel on ajoute de l’IA ?',
        answer:
          'Un ERP classique stocke les données, standardise les processus et produit des rapports, puis laisse vos équipes les interpréter. VGT ERP AI anticipe la demande, recommande les quantités à commander, signale les anomalies et répond en langage courant depuis le module où vous travaillez déjà — la décision prend donc des minutes plutôt que des heures ou des jours.',
      },
      {
        id: 'faq-1',
        question: 'Comment VGT ERP AI s’intègre-t-il à un SAP ou un Microsoft Dynamics existant ?',
        answer:
          'VGT ERP AI dispose de connecteurs bidirectionnels prêts à l’emploi pour SAP S/4HANA, Microsoft Dynamics 365, Oracle NetSuite et Salesforce. Notre intergiciel sans sortie de données synchronise les comptes auxiliaires et la télémétrie via des flux d’événements Kafka avec une latence inférieure à 10 ms.',
      },
      {
        id: 'faq-2',
        question: 'Quels standards de sécurité, de conformité et de chiffrement sont appliqués ?',
        answer:
          'Nous prenons en charge des nœuds de base de données isolés par client, le chiffrement AES-256 au repos avec vos propres clés (BYOK), TLS 1.3 en transit, et la conformité complète ISO-27001, SOC2 Type II, HIPAA et RGPD.',
      },
      {
        id: 'faq-3',
        question: 'VGT ERP AI peut-il fonctionner sur notre cloud privé ou une infrastructure hybride ?',
        answer:
          'Oui. VGT ERP AI se déploie sur Microsoft Azure, AWS, Google Cloud Platform, ou sur Kubernetes hybride sur site (Azure Arc / Anthos), avec une résilience complète de la télémétrie en périphérie même hors connexion.',
      },
      {
        id: 'faq-4',
        question: 'Quel est le délai de déploiement pour un groupe multi-sites ?',
        answer:
          'Grâce à des modèles de données sectoriels préconfigurés, un pilote standard demande 2 à 4 semaines. Le déploiement complet multi-régions se termine généralement en 60 à 90 jours.',
      },
      {
        id: 'faq-5',
        question: 'Quel niveau de disponibilité et de support est garanti ?',
        answer:
          'Nous garantissons une disponibilité contractuelle de 99,999 %, avec des équipes de suivi client dédiées 24 h/24 et 7 j/7, un accès direct aux ingénieurs via Slack ou Teams, et une prise en charge garantie en 15 minutes pour les incidents P1.',
      },
    ],
  },

  contact: {
    headline: 'Voyez vos propres chiffres pilotés par l’IA',
    bullets: [
      'Fonctionne que vous ayez déjà un ERP ou aucun',
      'Plan de déploiement et estimation du retour transmis après l’échange',
    ],
    fields: {
      name: 'Nom complet',
      namePlaceholder: 'Jean Martin',
      company: 'Société',
      companyPlaceholder: 'VGT Industries',
      email: 'E-mail professionnel',
      emailPlaceholder: 'vous@entreprise.fr',
      phone: 'Téléphone',
      phonePlaceholder: '01 23 45 67 89',
      situationLabel: 'Où en êtes-vous aujourd’hui ?',
      situation: 'Situation actuelle',
      situationOptions: [
        'Nous n’utilisons encore aucun ERP',
        'Nous utilisons un ERP vieillissant',
        'Nous voulons passer à une solution dotée d’IA',
      ],
      message: 'Que souhaitez-vous régler en premier ?',
      messagePlaceholder: 'Planification de production, fiabilité des stocks, coût de revient…',
    },
    submit: 'Demander une démonstration',
    submitting: 'Envoi en cours…',
    success: 'Demande de démonstration enregistrée.',
  },

  footer: {
    tagline:
      'Suite ERP autonome de nouvelle génération pour la logistique prédictive, la télémétrie industrielle, les comptes auxiliaires multidevises et le CRM augmenté par l’IA.',
    columns: {
      modules: 'Modules de la plateforme',
      verticals: 'Secteurs visés',
      enterprise: 'Entreprise',
    },
    moduleLinks: [
      'Facturation autonome',
      'IoT de pilotage industriel',
      'Logistique prédictive',
      'Prévision CRM pour la direction',
      'Sécurité multi-locataires',
    ],
    verticalLinks: [
      'Industrie et robotique',
      'Énergie et services publics',
      'Santé et pharmacie',
      'Transport et logistique',
      'Commerce omnicanal',
    ],
    enterpriseLinks: [
      'Partenariat Microsoft',
      'Sécurité et disponibilité',
      'Réserver une démonstration technique',
      'Carrières et recherche',
    ],
    rights: 'Tous droits réservés.',
    legal: ['Politique de confidentialité', 'Conditions d’utilisation', 'Centre de confiance'],
  },

  whatsapp: {
    label: 'Écrire sur WhatsApp',
    aria: 'Contacter VGT ERP AI sur WhatsApp au',
  },

  campaigns: {
    'first-time': {
      title: 'Premier ERP pour l’industrie et la distribution | VGT ERP AI',
      description:
        'Votre premier ERP pour l’industrie et la distribution. Remplacez tableurs, QuickBooks et papier par les stocks, les achats, la planification de production et la finance dans un seul système.',
      eyebrow: 'Pour les équipes sans ERP',
      headlineTop: 'Votre premier ERP, sans',
      headlineAccent: 'un projet de deux ans',
      subhead:
        'Vous pilotez encore l’entreprise sur tableurs, QuickBooks ou papier ? VGT ERP AI réunit production, distribution, stocks, achats et planification dans un seul système doté d’IA — et le premier module entre en production en quelques semaines, pas en quelques années.',
      bullets: [
        'Aucun ERP préexistant nécessaire',
        'Reprise depuis vos tableurs ou QuickBooks',
        'Premier module en production en 2 à 4 semaines',
      ],
      ctaLabel: 'Réserver un diagnostic de 30 minutes',
    },
    legacy: {
      title: 'Remplacez votre ERP vieillissant par l’IA | VGT ERP AI',
      description:
        'Une alternative plus simple à NetSuite, SAP Business One et Odoo. Remplacez un ERP vieillissant sur la planification, les stocks, les achats, la chaîne d’approvisionnement et la finance — sans ressaisir des années de données.',
      eyebrow: 'Pour les équipes qui remplacent un ERP vieillissant',
      headlineTop: 'Remplacez l’ERP qui',
      headlineAccent: 'se contente de stocker',
      subhead:
        'Un ERP vieillissant enregistre ce qui s’est déjà produit. VGT ERP AI anticipe, recommande et agit sur la planification de production, les stocks, les achats, la chaîne d’approvisionnement et la finance — et reprend vos données de base et votre historique pour que personne ne ressaisisse des années de données.',
      bullets: [
        'Reprise des données de base, nomenclatures et soldes',
        'Connecteurs SAP, Dynamics 365 et NetSuite',
        'Basculement module par module, sans big bang',
      ],
      ctaLabel: 'Réserver une étude de migration',
    },
  },

  home: {
    title: 'Logiciel ERP doté d’IA pour l’industrie et la distribution | VGT ERP AI',
    description:
      'Remplacez tableurs, QuickBooks et papier par un ERP doté d’IA. Stocks, achats, planification de production et finance pour les industriels et les distributeurs.',
  },
};

export default fr;
