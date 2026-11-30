"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Printer,
  Home,
  FileText,
  AlertTriangle,
  Sparkles,
  ExternalLink,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  Wrench,
} from "lucide-react";

interface DifficulteResolution {
  probleme: string;
  solution: string;
}

interface DetailedSlide {
  id: number;
  pole: string;
  ongletNom: string;
  titre: string;
  sousTitre: string;
  cibleProfils: string;
  importance: string;
  pointsCles: {
    icon: string;
    titre: string;
    description: string;
    stat?: string;
  }[];
  difficultesResolutions: DifficulteResolution[];
  lienOnglet: string;
  labelBoutonLien: string;
  scriptOrateur: string;
}

const TOUTES_LES_SLIDES: DetailedSlide[] = [
  // =========================================================================
  // PÔLE 1 : PORTAIL CITOYEN, ACCÈS & SÉCURITÉ (V2.7.0)
  // =========================================================================
  {
    id: 1,
    pole: "1. PORTAIL CITOYEN & ACCÈS",
    ongletNom: "Accueil Public & Portail Pro",
    titre: "Accueil Public : Transparence Citoyenne & Portail Professionnel",
    sousTitre:
      "Vitrine nationale ouverte sans mot de passe : compteurs temps réel, « Qui est mon ASCQ ? » placé avant les actualités Facebook, et bouton unique « Portail professionnel ».",
    cibleProfils: "Citoyens, Élus communaux, RC, ASCQ, Représentants, Ministère",
    importance:
      "Permet à tout citoyen d'identifier immédiatement son ASCQ référent avant même de consulter les publications, tout en centralisant l'accès professionnel (Connexion & Inscription) sous un bouton unique clair.",
    pointsCles: [
      {
        icon: "📍",
        titre: "1. « Qui est mon ASCQ ? » en priorité",
        description:
          "Placé avant les actualités Facebook : le citoyen sélectionne son département/commune/arrondissement et contacte son ASCQ par Appel ou WhatsApp.",
        stat: "Prioritaire",
      },
      {
        icon: "📰",
        titre: "2. Publications Facebook avec images",
        description:
          "Affichage automatique des 3 dernières publications de la page officielle (avec aperçu photo annexée et lien direct) + publication manuelle de secours en Admin.",
        stat: "Temps réel",
      },
      {
        icon: "🛡️",
        titre: "3. Bouton « Portail professionnel »",
        description:
          "Un clic sur « Portail professionnel » déploie les accès Connexion et Inscription (ainsi que le raccourci vers l'espace actif si l'agent est déjà connecté).",
        stat: "V2.7.0",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "L'agent voit encore l'ancienne version de l'application sur son téléphone.",
        solution:
          "Dès qu'une connexion Internet est active, l'application vérifie /api/version, purge le cache (Service Worker v22) et se met à jour automatiquement.",
      },
      {
        probleme: "Erreur API Facebook (Code 190) sur les publications de l'accueil.",
        solution:
          "Renouveler FB_PAGE_TOKEN dans Supabase Secrets ou utiliser « Publier manuellement sur l'accueil » dans Portail Admin -> Conseils & Citoyens.",
      },
    ],
    lienOnglet: "/",
    labelBoutonLien: "Ouvrir l'Accueil Public (/)",
    scriptOrateur:
      "Voici la vitrine publique de SantéCom Bénin. Dès l'arrivée, le citoyen trouve son ASCQ avant les actualités de la page Facebook officielle, et les professionnels accèdent à leur espace via le bouton Portail professionnel.",
  },
  {
    id: 2,
    pole: "1. PORTAIL CITOYEN & ACCÈS",
    ongletNom: "Connexion, Hors-Ligne & MAJ Auto",
    titre: "Connexion Téléphone/Email, Mise à jour Auto & Mode Hors-Ligne",
    sousTitre:
      "Authentification simplifiée par numéro de téléphone ou email, sans proposition hors-ligne intempestive lorsqu'Internet est disponible.",
    cibleProfils: "RC, ASCQ, Représentants, PF CCLS-TP, Ministère",
    importance:
      "Garantit la continuité de travail dans les zones rurales blanches tout en évitant aux agents connectés d'utiliser une session locale obsolète quand Internet fonctionne.",
    pointsCles: [
      {
        icon: "📱",
        titre: "Connexion Téléphone ou Email",
        description:
          "Saisie directe du numéro (10 ou 8 chiffres) ou de l'email. Résolution automatique du compte même après réinitialisation du mot de passe.",
        stat: "Simplifié",
      },
      {
        icon: "📶",
        titre: "Hors-ligne uniquement si déconnecté",
        description:
          "La carte « Entrer Hors-Ligne » n'apparaît que lorsque l'appareil est réellement sans réseau (zone blanche) et dispose déjà d'une session mémorisée.",
        stat: "Intelligent",
      },
      {
        icon: "🔄",
        titre: "Mise à jour PWA automatique",
        description:
          "En présence d'Internet, la détection d'une nouvelle version vide les caches et recharge l'application sans action manuelle requise.",
        stat: "Auto V2.7.0",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "Mot de passe refusé lors de la première connexion ou après réinitialisation.",
        solution:
          "Vérifier le numéro exact sans espaces (+229 ou 01...) ou utiliser l'email ; demander une réinitialisation dans Comptes & Validations puis se reconnecter en ligne.",
      },
      {
        probleme: "Message « Connexion Internet indisponible » sur un appareil neuf.",
        solution:
          "La toute première connexion sur un nouvel appareil nécessite Internet pour initialiser le profil et le cache hors-ligne.",
      },
    ],
    lienOnglet: "/connexion?action=login",
    labelBoutonLien: "Ouvrir la page Connexion",
    scriptOrateur:
      "Nos agents de terrain travaillent parfois sans réseau. L'application mémorise leurs saisies hors-ligne, mais dès que le réseau revient, elle synchronise et se met à jour automatiquement.",
  },
  {
    id: 3,
    pole: "1. PORTAIL CITOYEN & ACCÈS",
    ongletNom: "Profil Déverrouillé & Signatures",
    titre: "Mon Profil Déverrouillé & Signature Mémorisable avec Détourage Auto",
    sousTitre:
      "Chaque ASCQ met à jour ses informations territoriales lui-même et réutilise sa signature numérique ou importée sur tous les modules.",
    cibleProfils: "RC, ASCQ, Superviseurs",
    importance:
      "Évite les blocages administratifs (« Non renseigné » ou « UNDEFINED » sur les rapports) et accélère la validation officielle de chaque fiche et planning.",
    pointsCles: [
      {
        icon: "🔓",
        titre: "Profil & Zone d'intervention éditables",
        description:
          "Dans « Mon profil », le bouton « Mettre à jour » permet à l'ASCQ de corriger Nom, Prénoms, Téléphone, Département, Commune, Arrondissement, Zone sanitaire et Structure.",
        stat: "Déverrouillé",
      },
      {
        icon: "✍️",
        titre: "Signature mémorisée sur tous les modules",
        description:
          "L'espace signature s'ouvre uniquement au clic sur « Signer » ou « Modifier ». Une fois validée, elle reste mémorisée pour les documents suivants.",
        stat: "1 Clic",
      },
      {
        icon: "✨",
        titre: "Import photo & suppression de fond",
        description:
          "Possibilité d'importer une photo de signature sur papier blanc : le système recadre et supprime automatiquement l'arrière-plan en PNG transparent.",
        stat: "Détourage Auto",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "Les rapports PNSC ou RMA affichent « Non renseigné » pour la commune ou le nom.",
        solution:
          "Ouvrir « Mon profil » (avatar en haut à gauche) -> cliquer sur « Mettre à jour » -> enregistrer son territoire et son identité.",
      },
      {
        probleme: "La signature importée a un fond gris ou trop sombre.",
        solution:
          "Photographier la signature à l'encre noire/bleue sur feuille blanche bien éclairée : le détourage automatique la rendra transparente.",
      },
    ],
    lienOnglet: "/espace-ascq",
    labelBoutonLien: "Accéder à l'Espace ASCQ",
    scriptOrateur:
      "Chaque agent est autonome sur son profil et dispose d'une signature numérique ou importée réutilisable en un clic sur l'ensemble de ses documents officiels.",
  },

  // =========================================================================
  // PÔLE 2 : PÉRIMÈTRE RELAIS COMMUNAUTAIRE (RC)
  // =========================================================================
  {
    id: 4,
    pole: "2. PÉRIMÈTRE RELAIS (RC)",
    ongletNom: "Espace RC & Planning Hebdo RC",
    titre: "Relais Communautaire : Espace Dédié & Planning Hebdomadaire RC",
    sousTitre:
      "Premier maillon du système : le RC planifie sa semaine (8 activités) dans son espace simplifié (/espace-rc) et soumet à son ASCQ.",
    cibleProfils: "Relais Communautaires (RC), ASCQ Superviseurs",
    importance:
      "Structure les visites à domicile (VAD) par village et grappe et permet à l'ASCQ de contrôler la couverture hebdomadaire des ménages.",
    pointsCles: [
      {
        icon: "📅",
        titre: "Planning des 8 activités du RC",
        description:
          "VAD, Causerie/Sensibilisation, Salubrité, Santé animale, Affaires sociales, Femmes enceintes, Enfants 0–59 mois, Personnes référées et Autres.",
        stat: "8 Activités",
      },
      {
        icon: "📄",
        titre: "PDF A4 Paysage lisible sans troncature",
        description:
          "Colonne « Zone ciblée » élargie (205 pt), « Quantité prévue » ajustée (115 pt) et retour automatique à la ligne dans toutes les cases (Date, Heure, Zone, Observations).",
        stat: "Retour à la ligne",
      },
      {
        icon: "✅",
        titre: "Circuit direct RC -> ASCQ",
        description:
          "Dès la soumission, l'ASCQ reçoit une pastille rouge sur « Terrain & RC -> Planning », vise avec sa signature et renvoie le planning validé.",
        stat: "Visa ASCQ",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "Un texte long dans Zone ciblée ou Heure (« Toute la journée ») déborde sur le PDF.",
        solution:
          "Corrigé en V2.7.0 : toutes les colonnes du PDF Planning RC utilisent désormais le retour automatique à la ligne avec hauteur de ligne dynamique.",
      },
      {
        probleme: "Le RC ne voit pas son planning validé par l'ASCQ.",
        solution:
          "Vérifier la synchronisation en ligne (bouton Synchroniser) afin de récupérer le statut VALIDE et la signature de l'ASCQ.",
      },
    ],
    lienOnglet: "/espace-rc",
    labelBoutonLien: "Ouvrir l'Espace RC (/espace-rc)",
    scriptOrateur:
      "Tout part du village avec le Relais Communautaire. Le lundi, il remplit son planning hebdomadaire qui remonte automatiquement chez son ASCQ pour validation.",
  },
  {
    id: 5,
    pole: "2. PÉRIMÈTRE RELAIS (RC)",
    ongletNom: "Fiche Hebdo RC & Références",
    titre: "RC : Fiche Hebdomadaire d'Activités & Fiche de Référence CS",
    sousTitre:
      "Bilan des réalisations hebdomadaires du RC (alimentant le RMA de l'ASCQ) et orientation des cas graves vers le Centre de Santé.",
    cibleProfils: "Relais Communautaires (RC), ASCQ",
    importance:
      "Assure la remontée fiable des ménages visités, femmes enceintes suivies et enfants référés, base indispensable du Rapport Mensuel d'Activité (RMA).",
    pointsCles: [
      {
        icon: "📋",
        titre: "Fiche Hebdo d'Activités RC",
        description:
          "Saisie des quantités réellement exécutées sur la semaine (VAD, causeries, dépistages, suivis), signée et transmise à l'ASCQ.",
        stat: "Hebdomadaire",
      },
      {
        icon: "🏥",
        titre: "Référence Communautaire",
        description:
          "Orientation d'un malade, femme enceinte à risque ou enfant présentant un signe de danger vers le Centre de Santé (/relais/reference/nouvelle).",
        stat: "Urgence",
      },
      {
        icon: "🔗",
        titre: "Consolidation dans le RMA",
        description:
          "Les données des fiches hebdo RC s'agrègent automatiquement côté ASCQ lors de la préparation du RMA mensuel.",
        stat: "Auto-agrégé",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "Erreur lors de l'ajout automatique des activités RC dans le RMA.",
        solution:
          "Corrigé : la consolidation RMA lit les fiches hebdo RC avec repli résilient si certaines colonnes optionnelles sont vides.",
      },
    ],
    lienOnglet: "/espace-rc/fiche-hebdo",
    labelBoutonLien: "Ouvrir la Fiche Hebdo RC",
    scriptOrateur:
      "En fin de semaine, le RC déclare ses activités réalisées. Ses chiffres remontent automatiquement pour préparer le rapport mensuel de son ASCQ sans double saisie.",
  },

  // =========================================================================
  // PÔLE 3 : PÉRIMÈTRE ASCQ — MODULE 1 : SOINS & MATERNITÉ
  // =========================================================================
  {
    id: 6,
    pole: "3. MODULE 1 : SOINS & MATERNITÉ",
    ongletNom: "Prise en charge iCCM (PCIME-C)",
    titre: "Module 1.2 — Prise en Charge Communautaire iCCM (0–59 mois)",
    sousTitre:
      "Saisie structurée des consultations communautaires (paludisme TDR, diarrhée, IRA, malnutrition) avec orientation immédiate.",
    cibleProfils: "ASCQ, Représentant Communal (supervision)",
    importance:
      "Standardise la prise en charge des maladies tueuses de l'enfant au niveau communautaire et alimente automatiquement les indicateurs iCCM du RMA et du PNSC.",
    pointsCles: [
      {
        icon: "🩺",
        titre: "Consultation & TDR Paludisme",
        description:
          "Enregistrement âge/sexe anonymisé, symptômes, résultat TDR (Positif/Négatif) et diagnostic possible.",
        stat: "PCIME-C",
      },
      {
        icon: "💊",
        titre: "Décision : PEC ou Référer CS",
        description:
          "Choix clair entre Prise en Charge Communautaire sur place ou Référence urgente vers le Centre de Santé.",
        stat: "Traçable",
      },
      {
        icon: "💾",
        titre: "100% disponible hors-ligne",
        description:
          "Chaque consultation s'enregistre localement si le réseau est absent et se synchronise dès le retour de la connexion.",
        stat: "Hors-ligne",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "Une consultation saisie sur le terrain n'apparaît pas encore dans les statistiques en ligne.",
        solution:
          "Ouvrir la tuile Synchronisation sur l'accueil et cliquer sur « Synchroniser maintenant » dès qu'Internet est disponible.",
      },
    ],
    lienOnglet: "/espace-ascq/consultations",
    labelBoutonLien: "Ouvrir Consultations iCCM",
    scriptOrateur:
      "Dans Soins & Maternité, l'ASCQ enregistre ses consultations iCCM. Chaque cas traité ou référé est comptabilisé automatiquement pour le rapport mensuel.",
  },
  {
    id: 7,
    pole: "3. MODULE 1 : SOINS & MATERNITÉ",
    ongletNom: "Maternité 1000 Jours & Perdus de vue",
    titre: "Modules 1.3 & 1.4 — Maternité 1000 Jours & Suivi des Perdus de Vue",
    sousTitre:
      "Suivi longitudinal des femmes enceintes (CPN, accouchement) et des nourrissons 0–24 mois avec repérage des retards.",
    cibleProfils: "ASCQ, Relais Communautaires (pour VAD de rattrapage)",
    importance:
      "Prévient la mortalité maternelle et néonatale en détectant tôt les grossesses à risque et les ruptures de suivi vaccinal ou prénatal.",
    pointsCles: [
      {
        icon: "🤰",
        titre: "Suivi Femmes Enceintes",
        description:
          "Terme en semaines d'aménorrhée (SA), suivi des CPN, signes de danger et issue de grossesse.",
        stat: "1000 Jours",
      },
      {
        icon: "👶",
        titre: "Suivi Enfants 0–24 mois",
        description:
          "Allaitement exclusif, statut vaccinal et surveillance nutritionnelle.",
        stat: "Croissance",
      },
      {
        icon: "🔔",
        titre: "Perdus de vue & Références CS/GUPS",
        description:
          "Liste dédiée des dossiers en retard de visite et suivi des références vers le Centre de Santé ou le GUPS (Protection Sociale).",
        stat: "Rattrapage",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "Un dossier suivi par erreur doit être retiré de la liste.",
        solution:
          "Utiliser le bouton de suppression sur la ligne concernée : la suppression est effectuée en base et dans le cache local.",
      },
    ],
    lienOnglet: "/espace-ascq/maternite-enfance",
    labelBoutonLien: "Ouvrir Maternité & 1000 Jours",
    scriptOrateur:
      "Le suivi des 1000 premiers jours permet à l'ASCQ et au RC de ne perdre aucune femme enceinte ni aucun nourrisson avant sa vaccination complète.",
  },

  // =========================================================================
  // PÔLE 4 : MODULE 2 : SURVEILLANCE SIMR (FICHE PAR FICHE)
  // =========================================================================
  {
    id: 8,
    pole: "4. MODULE 2 : SURVEILLANCE SIMR",
    ongletNom: "Guide SIMR & Registre Alertes",
    titre: "Modules 2.1 & 2.3 — Guide SIMR & Registre des Alertes et Rumeurs",
    sousTitre:
      "Référentiel officiel des maladies à potentiel épidémique et registre chronologique des signaux communautaires (codes 1 à 14).",
    cibleProfils: "ASCQ, RC, PF CCLS-TP, Ministère",
    importance:
      "Garantit que chaque agent applique exactement les définitions de cas communautaires du Bénin et conserve une trace légale de toute rumeur ou signal.",
    pointsCles: [
      {
        icon: "📖",
        titre: "Guide SIMR & Calendrier Vaccinal",
        description:
          "Définitions de cas simplifiées (choléra, rougeole, méningite, fièvre jaune, mpox, rage, MAPI) consultables sans Internet.",
        stat: "Référentiel",
      },
      {
        icon: "📒",
        titre: "Registre des Alertes & Rumeurs",
        description:
          "Consignation des signaux (codes 1 à 14 incluant décès maternels, néonatals, infanto-juvéniles) avec PDF officiel A4.",
        stat: "Officiel A4",
      },
      {
        icon: "🗂️",
        titre: "Fiches Surveillance (/fiches)",
        description:
          "Portail unique regroupant Registre, Alertes à confirmer, Alertes confirmées, Décès, Investigations et Rapports Hebdo.",
        stat: "Centralisé",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "Une fiche ou un rapport supprimé réapparaît après reconnexion.",
        solution:
          "Corrigé en V2.7.0 : la migration SQL ajoute les politiques RLS DELETE et le RPC supprimer_enregistrement_santecom pour supprimer définitivement en base.",
      },
    ],
    lienOnglet: "/fiches/registre/nouvelle",
    labelBoutonLien: "Ouvrir le Registre des Alertes",
    scriptOrateur:
      "Toute rumeur ou signal communautaire est consigné dans le Registre officiel SIMR, consultable hors-ligne avec le Guide des définitions de cas.",
  },
  {
    id: 9,
    pole: "4. MODULE 2 : SURVEILLANCE SIMR",
    ongletNom: "Alertes, Décès & Investigation",
    titre: "Modules 2.4 à 2.8 — Notification d'Alerte, Décès & Investigation",
    sousTitre:
      "Chaîne complète de veille : notification immédiate (RC/ASCQ), vérification sous 48h (pastille rouge), déclaration de décès et fiche d'investigation.",
    cibleProfils: "RC (notification), ASCQ (vérification & investigation), Représentant, PF CCLS-TP, Ministère",
    importance:
      "Réduit le délai de détection des épidémies et assure la traçabilité des décès communautaires (maternels, néonatals, infantiles) en vue de l'autopsie verbale.",
    pointsCles: [
      {
        icon: "🚨",
        titre: "Notifier & Confirmer sous 48h",
        description:
          "Les alertes reçues des RC apparaissent dans « Alertes à confirmer » avec une pastille rouge alignée sur « À traiter ». L'ASCQ valide (Avérée) ou invalide.",
        stat: "Délai < 48h",
      },
      {
        icon: "🕯️",
        titre: "Fiche Notification de Décès",
        description:
          "Enregistrement structuré (maternel, néonatal 0–28j, post-néonatal, 1–5 ans, >= 5 ans) avec génération du PDF officiel DDS.",
        stat: "Autopsie verbale",
      },
      {
        icon: "🔍",
        titre: "Fiche d'Investigation",
        description:
          "Pour tout événement confirmé : dates, symptômes, contacts exposés, prélèvements et mesures prises sur le terrain.",
        stat: "Riposte",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "Le compteur « À traiter » affiche 2 alertes/décès mais la pastille n'apparaît pas sur le sous-module.",
        solution:
          "Corrigé en V2.7.0 : toutes les alertes et décès en attente (même < 48h) alimentent les pastilles rouges des sous-modules concernés.",
      },
    ],
    lienOnglet: "/fiches?tab=a_confirmer",
    labelBoutonLien: "Ouvrir Alertes à Confirmer",
    scriptOrateur:
      "Lorsqu'un RC signale un cas suspect ou un décès, la pastille rouge alerte immédiatement l'ASCQ qui vérifie sur le terrain sous 48 heures et produit la fiche PDF officielle.",
  },
  {
    id: 10,
    pole: "4. MODULE 2 : SURVEILLANCE SIMR",
    ongletNom: "Rapport Hebdo SIMR (PDF A4)",
    titre: "Module 2.9 — Fiche Rapport Hebdomadaire SIMR (A4 Officiel)",
    sousTitre:
      "Synthèse hebdomadaire automatique des alertes, décès et actions menées, avec génération PDF immédiate prête à l'envoi.",
    cibleProfils: "ASCQ, Représentant, PF CCLS-TP, Ministère",
    importance:
      "Fournit à la Zone Sanitaire et à la DDS le bilan épidémiologique hebdomadaire exact de chaque arrondissement sans erreur de calcul.",
    pointsCles: [
      {
        icon: "🧮",
        titre: "Calcul automatique par semaine",
        description:
          "Agrège automatiquement les alertes détectées, vérifiées 24–48h, avérées et les décès communautaires de la semaine sélectionnée.",
        stat: "Auto-calculé",
      },
      {
        icon: "🔢",
        titre: "N° de semaine & Zone sanitaire immédiats",
        description:
          "Dès la validation de la fiche, le N° de semaine (ex. 48) et la Zone sanitaire s'affichent immédiatement sur le PDF généré sans devoir repasser par « Fiches remplies ».",
        stat: "Corrigé V2.7.0",
      },
      {
        icon: "✒️",
        titre: "Police agrandie & sans coupure",
        description:
          "Dans « Actions menées », la police passe à 11 pt et les ligatures OpenType (ti/fi) sont désactivées pour une lecture parfaitement nette.",
        stat: "Lisible 11pt",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "Des mots comme « active » ou « orientation » semblaient coupés (« acti ve ») sur l'ancien PDF.",
        solution:
          "Corrigé en V2.7.0 dans generator.ts : ligatures OpenType désactivées sur Carlito-Bold et taille de texte augmentée à 11 pt.",
      },
    ],
    lienOnglet: "/fiches/rapport-hebdo/nouvelle",
    labelBoutonLien: "Ouvrir Rapport Hebdo SIMR",
    scriptOrateur:
      "Dès que l'ASCQ valide son rapport hebdomadaire, le PDF officiel A4 inclut immédiatement le numéro de semaine, les chiffres calculés, des actions menées bien lisibles et sa signature.",
  },

  // =========================================================================
  // PÔLE 5 : MODULE 3 : TERRAIN & RC
  // =========================================================================
  {
    id: 11,
    pole: "5. MODULE 3 : TERRAIN & RC",
    ongletNom: "Planning ASCQ & Validation RC",
    titre: "Module 3.1 — Planning Hebdomadaire ASCQ & Validation des Plannings RC",
    sousTitre:
      "Planification des 10 activités officielles CNLS-TP avec titres obligatoires pour Campagne (8) et Formation (10), et visa des plannings RC.",
    cibleProfils: "ASCQ, Relais Communautaires (RC)",
    importance:
      "Assure la traçabilité hebdomadaire de l'ASCQ (supervision RC, VAD, campagnes, formations) et l'en-tête officiel CNLS-TP harmonisé.",
    pointsCles: [
      {
        icon: "📢",
        titre: "Activité 8 : Campagne spécifique (Titre obligatoire)",
        description:
          "Cocher une date sur « Campagne spécifique de santé publique » exige la saisie du titre, affiché entre parenthèses avec retour à la ligne dans le PDF.",
        stat: "Obligatoire",
      },
      {
        icon: "🎓",
        titre: "Activité 10 : « Formation » (ASCQ ou RC)",
        description:
          "Renommée « Formation » : dès qu'une date est cochée, le titre de la formation est obligatoire et s'affiche sous la forme Formation (Titre) avec retour à la ligne.",
        stat: "Obligatoire",
      },
      {
        icon: "🤝",
        titre: "Visa des Plannings RC & Mes Relais",
        description:
          "Onglet dédié pour contrôler, signer et télécharger les plannings RC + validation des inscriptions RC et suivis groupés mensuels.",
        stat: "Supervision",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "L'enregistrement du planning est bloqué après avoir coché Campagne ou Formation.",
        solution:
          "Saisir obligatoirement le titre dans le champ encadré qui apparaît juste sous l'activité concernée avant de sauvegarder ou valider.",
      },
    ],
    lienOnglet: "/espace-ascq/planning",
    labelBoutonLien: "Ouvrir Planning ASCQ",
    scriptOrateur:
      "Le planning ASCQ garantit que chaque campagne ou formation est nommée explicitement entre parenthèses sur la fiche officielle, tout en centralisant le visa des plannings des Relais.",
  },

  // =========================================================================
  // PÔLE 6 : MODULE 4 : RAPPORTS SNIS (PNSC & RMA)
  // =========================================================================
  {
    id: 12,
    pole: "6. MODULE 4 : RAPPORTS SNIS",
    ongletNom: "Suivi Hebdo PNSC & RMA Mensuel",
    titre: "Modules 4.1 & 4.2 — Suivi Hebdo PNSC & Rapport Mensuel d'Activité (RMA)",
    sousTitre:
      "Renseignement automatique de l'identité ASCQ, consolidation One Health/RC, échéance du 3 du mois et compilation communale complète.",
    cibleProfils: "ASCQ, Représentant Communal, PF CCLS-TP, Ministère",
    importance:
      "Cœur de la redevabilité SNIS/PNSC : suit les écarts RH/motos/ordinateurs, les arriérés de rémunération et l'impact mensuel global sur la commune.",
    pointsCles: [
      {
        icon: "🤖",
        titre: "Infos ASCQ renseignées automatiquement",
        description:
          "Département, Commune, Arrondissement, Nom complet et Téléphone sont chargés et normalisés automatiquement (fin de « Non renseigné » et « UNDEFINED »).",
        stat: "Corrigé V2.7.0",
      },
      {
        icon: "📊",
        titre: "Consolidation One Health & RC",
        description:
          "Le RMA agrège en 1 clic les 17 pathologies, iCCM, références, décès et activités RC de la période, avec alerte d'échéance le 3 du mois suivant.",
        stat: "Échéance le 3",
      },
      {
        icon: "🏛️",
        titre: "Compilation Communale complète",
        description:
          "Tant dans le Suivi PNSC que dans le RMA, la compilation regroupe tous les arrondissements de la commune (pas uniquement celui du Représentant) avec export Excel/PDF.",
        stat: "Toute la commune",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "Un arrondissement manque dans la compilation communale PNSC ou RMA.",
        solution:
          "Vérifier que l'ASCQ a bien enregistré son rapport (et mis à jour sa commune dans Mon Profil) et que la migration SQL 20261129_rls_delete_fiches_rapports.sql est appliquée.",
      },
    ],
    lienOnglet: "/espace-ascq/rapport-hebdo-pnsc",
    labelBoutonLien: "Ouvrir Suivi Hebdo PNSC",
    scriptOrateur:
      "Les rapports PNSC et RMA se pré-remplissent automatiquement avec les données de l'ASCQ et les chiffres de terrain, et offrent au Représentant une compilation complète de tous les arrondissements de sa commune.",
  },

  // =========================================================================
  // PÔLE 7 : GOUVERNANCE (REPRÉSENTANT, PF CCLS-TP, MINISTÈRE) & OUTILS
  // =========================================================================
  {
    id: 13,
    pole: "7. GOUVERNANCE & OUTILS",
    ongletNom: "Représentant, PF CCLS-TP & Ministère",
    titre: "Module 5 — Périmètres Représentant Communal, PF CCLS-TP & Ministère",
    sousTitre:
      "Supervision territoriale graduée (/perimetre), demande ciblée de fichiers, audit des exports et administration nationale (/admin).",
    cibleProfils: "Représentant Communal ASCQ, PF CCLS-TP, Ministère de la Santé, Super Admin",
    importance:
      "Donne à chaque décideur (Commune, CCLS-TP, Ministère) exactement les indicateurs et outils de contrôle nécessaires sans exposer les données cliniques individuelles.",
    pointsCles: [
      {
        icon: "🏢",
        titre: "Représentant Communal ASCQ",
        description:
          "Supervise tous les arrondissements de sa commune : validations de comptes, compilation PNSC/RMA communale, suivi des alertes et demandes de fichiers.",
        stat: "Commune",
      },
      {
        icon: "🎯",
        titre: "PF CCLS-TP & Ministère de la Santé",
        description:
          "Le PF CCLS-TP suit Surveillance, Rapports SNIS et Gouvernance ; le Ministère accède à la vue nationale consolidée, aux demandes d'export et au Journal d'audit.",
        stat: "National / CCLS-TP",
      },
      {
        icon: "📤",
        titre: "Bouton « Demander le fichier »",
        description:
          "Un Représentant ou Administrateur cible un fichier chez un ASCQ, qui reçoit un bouton « Envoyer » direct pour lui transmettre le document.",
        stat: "Flux direct",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "Un PF CCLS-TP ou membre du Ministère voit des modules cliniques inutiles ou manque d'accès à une compilation.",
        solution:
          "La matrice de rôles (navigation-registry.ts) et les politiques RLS communales/nationales filtrent automatiquement chaque périmètre selon son poste.",
      },
    ],
    lienOnglet: "/perimetre",
    labelBoutonLien: "Ouvrir le Portail Gouvernance (/perimetre)",
    scriptOrateur:
      "Chaque niveau de gouvernance — Représentant communal, Point Focal CCLS-TP et Ministère de la Santé — dispose de son propre périmètre consolidé, traçable et audité.",
  },
  {
    id: 14,
    pole: "7. GOUVERNANCE & OUTILS",
    ongletNom: "Bibliothèque, Sync & Sécurité",
    titre: "Modules 6, 7 & 8 — Outils, Bibliothèque, Synchronisation & Sécurité",
    sousTitre:
      "Lecture directe PDF/Excel, requêtes et permutations, file Outbox hors-ligne et sécurité sur appareil partagé.",
    cibleProfils: "Tous les profils",
    importance:
      "Garantit l'autonomie documentaire des agents, zéro perte de données en zone blanche et la confidentialité médicale lors de la déconnexion.",
    pointsCles: [
      {
        icon: "📚",
        titre: "Bibliothèque, Permutations & Requêtes",
        description:
          "Ouverture directe des guides PDF via Drive et tableurs Excel compatibles sur l'appareil ; gestion des demandes de permutation et requêtes administratives.",
        stat: "Module 6",
      },
      {
        icon: "🔁",
        titre: "Synchronisation & File Outbox",
        description:
          "Tuile dédiée sur l'accueil affichant le nombre d'éléments en attente, l'état réseau et la purge sécurisée des données sensibles synchronisées.",
        stat: "Module 7",
      },
      {
        icon: "🔒",
        titre: "Déconnexion & Appareil partagé",
        description:
          "Alerte si des données locales ne sont pas synchronisées avant déconnexion, et option « Appareil partagé » purgeant le cache local à la sortie.",
        stat: "Module 8",
      },
    ],
    difficultesResolutions: [
      {
        probleme: "Un agent change de téléphone ou utilise un appareil partagé au Centre de Santé.",
        solution:
          "Activer « Appareil partagé » dans Mon Profil, synchroniser les saisies en attente puis se déconnecter via la tuile Déconnexion.",
      },
    ],
    lienOnglet: "/espace-ascq/bibliotheque",
    labelBoutonLien: "Ouvrir la Bibliothèque",
    scriptOrateur:
      "Enfin, nos modules Outils, Synchronisation et Déconnexion assurent la sécurité, la documentation en ligne et la préservation intégrale des données même dans les zones les plus reculées.",
  },
];

const POLES_DISPONIBLES = [
  "TOUS",
  ...Array.from(new Set(TOUTES_LES_SLIDES.map((s) => s.pole))),
];

export default function PresentationOfficiellePage() {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showNotes, setShowNotes] = useState(true);
  const [selectedPole, setSelectedPole] = useState("TOUS");

  const currentSlide = TOUTES_LES_SLIDES[currentSlideIndex];
  const totalSlides = TOUTES_LES_SLIDES.length;

  const nextSlide = useCallback(() => {
    setCurrentSlideIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const prevSlide = useCallback(() => {
    setCurrentSlideIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        nextSlide();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevSlide();
      } else if (e.key.toLowerCase() === "f") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nextSlide, prevSlide]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none">
      {/* 1. Barre Supérieure de Contrôle */}
      <header className="bg-slate-900/95 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between gap-3 sticky top-0 z-50 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-xl transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Quitter</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <div className="leading-tight">
              <span className="font-extrabold text-xs sm:text-sm tracking-tight text-slate-200 block">
                Présentation Officielle SantéCom Bénin (V2.7.0)
              </span>
              <span className="text-[10px] text-slate-400 hidden sm:block">
                Du Relais (RC) à l&apos;ASCQ &amp; Gouvernance • Module par Module • Fiche par Fiche
              </span>
            </div>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-1.5">
          <span className="text-[10px] text-slate-400 font-bold uppercase mr-1">Pôle :</span>
          <select
            value={selectedPole}
            onChange={(e) => {
              setSelectedPole(e.target.value);
              if (e.target.value !== "TOUS") {
                const firstSlide = TOUTES_LES_SLIDES.findIndex((s) => s.pole === e.target.value);
                if (firstSlide !== -1) setCurrentSlideIndex(firstSlide);
              }
            }}
            className="bg-slate-800 text-slate-200 text-xs rounded-xl px-2.5 py-1.5 border border-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-400 font-bold"
          >
            {POLES_DISPONIBLES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNotes(!showNotes)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              showNotes
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                : "bg-slate-800 text-slate-400 hover:bg-slate-700"
            }`}
          >
            {showNotes ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Script Orateur</span>
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Imprimer</span>
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Plein écran (Touche F)"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* 2. Bandeau Tricolore Bénin Officiel */}
      <div className="h-1.5 w-full flex shrink-0">
        <span className="w-1/3 bg-[#008751]"></span>
        <span className="w-1/3 bg-[#FCD116]"></span>
        <span className="w-1/3 bg-[#E8112D]"></span>
      </div>

      {/* 3. Bandeau de saut rapide aux slides */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 print:hidden">
        {TOUTES_LES_SLIDES.map((s, idx) => (
          <button
            key={s.id}
            onClick={() => setCurrentSlideIndex(idx)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all flex items-center gap-1 shrink-0 ${
              currentSlideIndex === idx
                ? "bg-[#008751] text-white shadow-sm ring-1 ring-emerald-400"
                : "bg-slate-800/80 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            }`}
          >
            <span className="opacity-70 text-[9px] font-mono">{s.id}.</span>
            <span>{s.ongletNom}</span>
          </button>
        ))}
      </div>

      {/* 4. Corps Central : Diapositive Active */}
      <main className="flex-1 flex flex-col justify-center max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {currentSlide.pole}
              </span>
              <span className="text-xs font-black text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-lg">
                {currentSlide.ongletNom}
              </span>
              <span className="text-xs text-slate-400 hidden md:inline">
                • Cible : {currentSlide.cibleProfils}
              </span>
            </div>

            <div className="flex items-center gap-1.5 font-mono font-black text-xs text-slate-400 shrink-0">
              <span className="text-emerald-400 text-sm">{currentSlide.id}</span>
              <span>/</span>
              <span>{totalSlides}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
              {currentSlide.titre}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-4xl">
              {currentSlide.sousTitre}
            </p>
          </div>

          {/* 3 Cartes fonctionnelles */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
            {currentSlide.pointsCles.map((pt, pIdx) => (
              <div
                key={pIdx}
                className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 hover:border-emerald-500/50 transition-all flex flex-col justify-between space-y-2.5 group shadow-lg"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-2xl p-2 rounded-2xl bg-slate-800/80">{pt.icon}</span>
                    {pt.stat && (
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                        {pt.stat}
                      </span>
                    )}
                  </div>
                  <h3 className="font-black text-sm sm:text-base text-white">{pt.titre}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{pt.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Importance + Difficultés & Résolutions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-3xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-400 font-black text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                <span>Importance du module / de la fiche</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {currentSlide.importance}
              </p>
            </div>

            <div className="bg-amber-950/20 border border-amber-500/30 rounded-3xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-amber-300 font-black text-xs uppercase tracking-wider">
                <Wrench className="w-4 h-4" />
                <span>Difficultés possibles &amp; Résolutions</span>
              </div>
              <div className="space-y-2">
                {currentSlide.difficultesResolutions.map((dr, idx) => (
                  <div key={idx} className="text-xs space-y-0.5 bg-slate-900/70 p-2.5 rounded-xl border border-slate-800">
                    <p className="font-bold text-amber-200 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{dr.probleme}</span>
                    </p>
                    <p className="text-emerald-300 pl-5">
                      <strong>Résolution :</strong> {dr.solution}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bouton lien direct vers le module */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 p-4 rounded-3xl border border-emerald-500/30 shadow-md">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <ExternalLink className="w-4 h-4" />
              </span>
              <div>
                <span className="text-[10px] uppercase font-black text-emerald-400 tracking-wider block">
                  Lien Direct Vers le Module Réel :
                </span>
                <span className="font-mono text-xs text-slate-300 font-bold">
                  {currentSlide.lienOnglet}
                </span>
              </div>
            </div>

            <Link
              href={currentSlide.lienOnglet}
              target="_blank"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#008751] hover:bg-emerald-600 text-white font-black text-xs shadow-lg active:scale-95 transition-all group shrink-0"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{currentSlide.labelBoutonLien}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {showNotes && (
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-3xl p-4 space-y-1.5 print:bg-slate-50 print:text-slate-800 print:border-slate-300">
              <span className="text-xs font-black uppercase text-amber-400 tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-amber-400" />
                Script Orateur :
              </span>
              <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed italic font-serif pl-2 border-l-2 border-amber-500/40 print:text-slate-900">
                « {currentSlide.scriptOrateur} »
              </p>
            </div>
          )}
        </div>
      </main>

      {/* 5. Pied de page : Navigation Précédent / Suivant */}
      <footer className="bg-slate-900/95 border-t border-slate-800 px-4 py-3 flex items-center justify-between gap-4 print:hidden">
        <button
          onClick={prevSlide}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-all active:scale-95"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Précédent</span>
        </button>

        <div className="flex items-center gap-1.5 overflow-x-auto max-w-md py-1">
          {TOUTES_LES_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => setCurrentSlideIndex(idx)}
              className={`h-2 rounded-full transition-all ${
                currentSlideIndex === idx ? "w-6 bg-emerald-400" : "w-2 bg-slate-700 hover:bg-slate-500"
              }`}
              aria-label={`Aller à la diapositive ${s.id}`}
            />
          ))}
        </div>

        <button
          onClick={nextSlide}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#008751] hover:bg-emerald-600 text-white font-bold text-xs shadow-sm transition-all active:scale-95"
        >
          <span>Suivant</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
}
