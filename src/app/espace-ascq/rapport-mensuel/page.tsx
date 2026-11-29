"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import AscqNav from "@/components/AscqNav";
import SignatureCanvas from "@/components/SignatureCanvas";
import { sauvegarderBrouillonRapport, chargerBrouillonRapport, getCachedUserSession, getCachedMonEspace } from "@/lib/offline-sync";
import {
  FileText,
  BarChart3,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Printer,
  Save,
  Check,
  RefreshCw,
  Sparkles,
  Users,
  Home,
  HeartPulse,
  Stethoscope,
  ShieldAlert,
  PawPrint,
  Share2,
  ListPlus,
  Plus,
  Trash2,
  Eye,
  Edit3,
  Clock
} from "lucide-react";

const MOIS_NOMS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
];

const PATHOLOGIES_SURVEILLANCE = [
  { key: "rougeole", label: "Rougeole", codeAlerte: 1 },
  { key: "cholera", label: "Choléra", codeAlerte: 2 },
  { key: "meningite", label: "Méningite cérébro-spinale", codeAlerte: 3 },
  { key: "pfa", label: "Paralysie Flasque Aiguë (PFA / Poliomyélite)", codeAlerte: 4 },
  { key: "lassa", label: "Fièvre Hémorragique Virale de Lassa", codeAlerte: 5 },
  { key: "ebola", label: "Fièvre Hémorragique Virale Ebola", codeAlerte: 6 },
  { key: "fievre_jaune", label: "Fièvre Jaune", codeAlerte: 7 },
  { key: "dengue", label: "Dengue", codeAlerte: 8 },
  { key: "anthrax", label: "Anthrax (Charbon bactéridien)", codeAlerte: 9 },
  { key: "shigellose", label: "Shigellose (Dysenterie bacillaire)", codeAlerte: 10 },
  { key: "grippe_aviaire", label: "Grippes aviaires", codeAlerte: 11 },
  { key: "rage", label: "Rage humaine", codeAlerte: 12 },
  { key: "covid_19", label: "COVID-19", codeAlerte: 13 },
  { key: "mpox", label: "Mpox (Variole du singe)", codeAlerte: 14 },
  { key: "hantavirus", label: "Hantavirus", codeAlerte: null },
  { key: "deces_maternel", label: "Décès maternels communautaires", codeAlerte: null, isDeces: true },
  { key: "deces_neonatal", label: "Décès néonatals (0 à 28 jours)", codeAlerte: null, isDeces: true },
];

export default function RapportMensuelPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prefilling, setPrefilling] = useState(false);
  const [consolidating, setConsolidating] = useState(false);
  const [consolidationRc, setConsolidationRc] = useState<any | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  // Vue courante : "formulaire" ou "apercu_imprimable"
  const [modeVue, setModeVue] = useState<"formulaire" | "apercu">("formulaire");

  // Mois & Année sélectionnés
  const now = new Date();
  const [annee, setAnnee] = useState(now.getFullYear());
  const [mois, setMois] = useState(now.getMonth() + 1); // 1..12

  // Métadonnées du rapport actuel
  const [rapportId, setRapportId] = useState<string | null>(null);
  const [numeroRapport, setNumeroRapport] = useState<string>("");
  const [statut, setStatut] = useState<"BROUILLON" | "VALIDE">("BROUILLON");
  const [dateValidation, setDateValidation] = useState<string | null>(null);
  const [signatureTactile, setSignatureTactile] = useState<string | null>(null);

  // Historique des rapports
  const [historiqueRapports, setHistoriqueRapports] = useState<any[]>([]);

  // Section 1 : Effectifs RC
  const [rcEnCharge, setRcEnCharge] = useState<number>(0);
  const [rcActifs, setRcActifs] = useState<number>(0);

  // Section 2 : Ménages & Hygiène
  const [menagesEnCharge, setMenagesEnCharge] = useState<number>(0);
  const [menagesVisites, setMenagesVisites] = useState<number>(0);
  const [personnesToucheesTotal, setPersonnesToucheesTotal] = useState<number>(0);
  const [menagesEauPotable, setMenagesEauPotable] = useState<number>(0);
  const [menagesLatrines, setMenagesLatrines] = useState<number>(0);
  const [menagesMildBonEtat, setMenagesMildBonEtat] = useState<number>(0);

  // Section 3 : Santé Mère-Enfant
  const [enfants05Ans, setEnfants05Ans] = useState<number>(0);
  const [femmesEnceintes, setFemmesEnceintes] = useState<number>(0);
  const [enfantsSousVaccinesOrientes, setEnfantsSousVaccinesOrientes] = useState<number>(0);

  // Section 4 : Prise en charge iCCM / PCIME-C
  const [casDiarrhee, setCasDiarrhee] = useState<number>(0);
  const [casIra, setCasIra] = useState<number>(0);
  const [casMalnutrition, setCasMalnutrition] = useState<number>(0);
  const [casPaluTdrPositif, setCasPaluTdrPositif] = useState<number>(0);
  const [casPaluTdrNegatif, setCasPaluTdrNegatif] = useState<number>(0);
  const [casTuberculose, setCasTuberculose] = useState<number>(0);
  const [casHta, setCasHta] = useState<number>(0);
  const [casDiabete, setCasDiabete] = useState<number>(0);

  // Section 5 : Surveillance communautaire (17 pathologies)
  const [donneesSurveillance, setDonneesSurveillance] = useState<Record<string, number>>({
    rougeole: 0,
    cholera: 0,
    meningite: 0,
    pfa: 0,
    lassa: 0,
    ebola: 0,
    fievre_jaune: 0,
    dengue: 0,
    anthrax: 0,
    shigellose: 0,
    grippe_aviaire: 0,
    rage: 0,
    covid_19: 0,
    mpox: 0,
    hantavirus: 0,
    deces_maternel: 0,
    deces_neonatal: 0,
  });

  // Section 6 : Santé animale & Zoonoses
  const [santeAnimale, setSanteAnimale] = useState({
    chiens_recenses: 0,
    chiens_vaccines: 0,
    morsures_chiens: 0,
    chats_recenses: 0,
    chats_vaccines: 0,
    morsures_sauvages: 0,
    mortalites_cheptels: 0,
  });

  // Section 7 : Références & Prise en charge
  const [casReferesCs, setCasReferesCs] = useState<number>(0);
  const [casReferesGups, setCasReferesGups] = useState<number>(0);
  const [casPrisEnChargeCommunaute, setCasPrisEnChargeCommunaute] = useState<number>(0);

  // Section 8 : Autres activités, difficultés et recommandations
  const [autresActivites, setAutresActivites] = useState<Array<{ activite: string; participants: number; observation: string }>>([
    { activite: "Causerie éducative sur la vaccination et le lavage des mains", participants: 45, observation: "Bonne participation des mères" }
  ]);
  const [difficultes, setDifficultes] = useState<Array<{ difficulte: string; impact: string; solution: string }>>([
    { difficulte: "Rupture ponctuelle de tests TDR Paludisme", impact: "Retard de dépistage chez 6 enfants", solution: "Réapprovisionnement d'urgence demandé au CSC" }
  ]);
  const [recommandations, setRecommandations] = useState<Array<{ recommandation: string; cible: string }>>([
    { recommandation: "Accélérer la dotation en intrants iCCM", cible: "Médecin Coordonnateur de Commune (MCC)" }
  ]);
  const [compilationRma, setCompilationRma] = useState<any[]>([]);

  // Calcul réglementaire de l'échéance : le 3 du mois suivant
  const calculerEcheanceDate = (m: number, a: number) => {
    if (m === 12) {
      return new Date(a + 1, 0, 3);
    }
    return new Date(a, m, 3);
  };

  const echeanceDate = calculerEcheanceDate(mois, annee);
  const echeanceStr = `03/${String(mois === 12 ? 1 : mois + 1).padStart(2, "0")}/${mois === 12 ? annee + 1 : annee}`;
  const estEnRetard = now > echeanceDate && statut !== "VALIDE";

  // Initialisation et chargement du profil
  const initialiserPage = async () => {
    setLoading(true);
    try {
      let user: any = null;
      let profil: any = null;

      if (navigator.onLine) {
        try {
          const { data } = await supabase.auth.getUser();
          user = data?.user;
        } catch {}
      }

      if (!user) {
        const cached = getCachedUserSession();
        user = cached.user;
        profil = cached.profile;
      }

      const monEspace = getCachedMonEspace();
      if (!user && !profil && monEspace) {
        profil = monEspace;
      }

      if (!user && !profil) {
        router.push("/connexion");
        return;
      }

      const uid = user?.id || profil?.id || monEspace?.id;
      if (uid && navigator.onLine) {
        try {
          const { data: dbProf } = await supabase
            .from("utilisateurs")
            .select("*, departements(nom), communes(nom), arrondissements(nom)")
            .eq("id", uid)
            .maybeSingle();
          if (dbProf) {
            profil = { ...(profil || {}), ...dbProf };
          }
        } catch {}
      }

      const rawProf = profil || (user ? { id: user.id, email: user.email, poste: "ASCQ" } : {});
      const nomCompletFallback = rawProf.nom_complet || monEspace?.nom_complet || "";
      const partsNom = nomCompletFallback.trim().split(/\s+/);
      const activeProfile = {
        ...rawProf,
        id: uid,
        prenoms: rawProf.prenoms || rawProf.prenom || (partsNom.length > 1 ? partsNom.slice(0, -1).join(" ") : nomCompletFallback) || "",
        nom: rawProf.nom || (partsNom.length > 1 ? partsNom[partsNom.length - 1] : "") || "",
        nom_complet: nomCompletFallback || `${rawProf.prenoms || rawProf.prenom || ""} ${rawProf.nom || ""}`.trim(),
        telephone: rawProf.telephone || rawProf.phone || monEspace?.telephone || user?.phone || "",
        departement_id: rawProf.departement_id || monEspace?.departement_id,
        commune_id: rawProf.commune_id || monEspace?.commune_id,
        arrondissement_id: rawProf.arrondissement_id || monEspace?.arrondissement_id,
        departement_nom: rawProf.departement_nom || rawProf.departements?.nom || monEspace?.departement_nom || "",
        commune_nom: rawProf.commune_nom || rawProf.communes?.nom || monEspace?.commune_nom || "",
        arrondissement_nom: rawProf.arrondissement_nom || rawProf.arrondissements?.nom || monEspace?.arrondissement_nom || "",
        source_financement: rawProf.source_financement || monEspace?.source_financement || "LLF",
      };
      setCurrentUser(activeProfile);

      // Charger l'historique des RMA de cet ASCQ
      if (uid) {
        try {
          const { data: historique } = await supabase
            .from("rapports_mensuels_ascq")
            .select("id, numero_rapport, mois, annee, statut, echeance_date, est_en_retard, date_validation, created_at")
            .eq("ascq_id", uid)
            .order("annee", { ascending: false })
            .order("mois", { ascending: false });

          if (historique) {
            setHistoriqueRapports(historique);
          }
        } catch {}

        // Charger le rapport du mois sélectionné
        await chargerRapportDuMois(uid, mois, annee, activeProfile);

        // Charger la compilation communale des RMA (tous les arrondissements de la commune)
        if (activeProfile?.commune_id) {
          try {
            const { data: ascqCommune } = await supabase
              .from("utilisateurs")
              .select("id")
              .eq("commune_id", activeProfile.commune_id);
            const ascqIds = (ascqCommune || []).map((u: any) => u.id).filter(Boolean);

            let compQuery = supabase
              .from("rapports_mensuels_ascq")
              .select("*, utilisateurs:ascq_id(nom, prenoms, telephone, arrondissements(nom)), arrondissements:arrondissement_id(nom)")
              .eq("mois", mois)
              .eq("annee", annee);

            if (ascqIds.length > 0) {
              compQuery = compQuery.or(`commune_id.eq.${activeProfile.commune_id},ascq_id.in.(${ascqIds.join(",")})`);
            } else {
              compQuery = compQuery.eq("commune_id", activeProfile.commune_id);
            }

            const { data: compData } = await compQuery;
            if (compData) {
              setCompilationRma(
                compData.map((item: any) => ({
                  ...item,
                  arrondissement_nom:
                    item.arrondissement_nom ||
                    item.arrondissements?.nom ||
                    item.utilisateurs?.arrondissements?.nom ||
                    "Arrondissement",
                  ascq_nom_complet: item.utilisateurs
                    ? `${item.utilisateurs.prenoms || ""} ${item.utilisateurs.nom || ""}`.trim() || "ASCQ"
                    : "ASCQ",
                }))
              );
            }
          } catch {}
        }
      }
    } catch (err) {
      console.warn("Erreur initialisation RMA:", err);
    } finally {
      setLoading(false);
    }
  };

  // Charger les données d'un mois spécifique
  const chargerRapportDuMois = async (userId: string, targetMois: number, targetAnnee: number, profil?: any) => {
    try {
      const { data: rma, error } = await supabase
        .from("rapports_mensuels_ascq")
        .select("*")
        .eq("ascq_id", userId)
        .eq("mois", targetMois)
        .eq("annee", targetAnnee)
        .maybeSingle();

      if (rma) {
        setRapportId(rma.id);
        setNumeroRapport(rma.numero_rapport || "");
        setStatut(rma.statut || "BROUILLON");
        setDateValidation(rma.date_validation || null);
        setSignatureTactile(rma.signature_tactile || null);

        setRcEnCharge(rma.rc_en_charge ?? 0);
        setRcActifs(rma.rc_actifs ?? 0);

        setMenagesEnCharge(rma.menages_en_charge ?? 0);
        setMenagesVisites(rma.menages_visites ?? 0);
        setPersonnesToucheesTotal(rma.personnes_touchees_total ?? 0);
        setMenagesEauPotable(rma.menages_eau_potable ?? 0);
        setMenagesLatrines(rma.menages_latrines ?? 0);
        setMenagesMildBonEtat(rma.menages_mild_bon_etat ?? 0);

        setEnfants05Ans(rma.enfants_0_5_ans ?? 0);
        setFemmesEnceintes(rma.femmes_enceintes ?? 0);
        setEnfantsSousVaccinesOrientes(rma.enfants_sous_vaccines_orientes ?? 0);

        setCasDiarrhee(rma.cas_diarrhee ?? 0);
        setCasIra(rma.cas_ira ?? 0);
        setCasMalnutrition(rma.cas_malnutrition ?? 0);
        setCasPaluTdrPositif(rma.cas_palu_tdr_positif ?? 0);
        setCasPaluTdrNegatif(rma.cas_palu_tdr_negatif ?? 0);
        setCasTuberculose(rma.cas_tuberculose ?? 0);
        setCasHta(rma.cas_hta ?? 0);
        setCasDiabete(rma.cas_diabete ?? 0);

        if (rma.donnees_surveillance) {
          setDonneesSurveillance((prev) => ({ ...prev, ...rma.donnees_surveillance }));
        }
        if (rma.sante_animale) {
          setSanteAnimale((prev) => ({ ...prev, ...rma.sante_animale }));
        }

        setCasReferesCs(rma.cas_referes_centre_sante ?? 0);
        setCasReferesGups(rma.cas_referes_gups ?? 0);
        setCasPrisEnChargeCommunaute(rma.cas_pris_en_charge_communaute ?? 0);

        if (Array.isArray(rma.autres_activites) && rma.autres_activites.length > 0) {
          setAutresActivites(rma.autres_activites);
        }
        if (Array.isArray(rma.difficultes) && rma.difficultes.length > 0) {
          setDifficultes(rma.difficultes);
        }
        if (Array.isArray(rma.recommandations) && rma.recommandations.length > 0) {
          setRecommandations(rma.recommandations);
        }
      } else {
        // Nouveau rapport pour ce mois
        setRapportId(null);
        setNumeroRapport(`RMA-${targetAnnee}-${String(targetMois).padStart(2, "0")}-NOUV`);
        setStatut("BROUILLON");
        setDateValidation(null);
        setSignatureTactile(null);

        // Récupération automatique du nombre réel de RC rattachés
        let defaultRc = 0;
        try {
          const comId = currentUser?.commune_id || profil?.commune_id;
          const { count } = await supabase
            .from("relais_communautaires")
            .select("id", { count: "exact", head: true })
            .or(`ascq_id.eq.${userId}${comId ? `,commune_id.eq.${comId}` : ''}`);
          defaultRc = count || 0;
        } catch (e) {
          console.warn("Erreur comptage RC:", e);
        }

        if (defaultRc === 0) {
          defaultRc = profil?.nombre_rc || currentUser?.nombre_rc || profil?.nombre_rc_declare || 10;
        }

        setRcEnCharge(defaultRc);
        setRcActifs(defaultRc);
      }
    } catch (err) {
      console.error("Erreur chargement RMA mois:", err);
    }
  };

  useEffect(() => {
    initialiserPage();
  }, []);

  // Changement de mois ou année
  const handleChangerPeriode = async (nouveauMois: number, nouvelleAnnee: number) => {
    setMois(nouveauMois);
    setAnnee(nouvelleAnnee);
    if (currentUser?.id) {
      setLoading(true);
      await chargerRapportDuMois(currentUser.id, nouveauMois, nouvelleAnnee, currentUser);
      setLoading(false);
    }
  };

  // Pré-remplissage magique de la surveillance
  const executerPreRemplissage = async () => {
    setPrefilling(true);
    setMessage(null);
    try {
      // 1. Appel RPC officielle Phase 9
      const { data, error } = await supabase.rpc("generer_pre_remplissage_surveillance_mensuelle", {
        p_mois: mois,
        p_annee: annee,
      });

      if (!error && data) {
        setDonneesSurveillance((prev) => ({
          ...prev,
          ...data,
        }));
        setMessage({
          text: `Surveillance pré-remplie automatiquement pour ${MOIS_NOMS[mois - 1]} ${annee} avec succès depuis vos fiches d'alerte et de décès.`,
          error: false,
        });
        return;
      }

      // 2. Consolidation directe client (recherche élargie à l'ASCQ et ses Relais Communautaires)
      if (currentUser?.id) {
        const comId = currentUser?.commune_id;
        const dateDebutMois = `${annee}-${String(mois).padStart(2, "0")}-01`;
        const dernierJour = new Date(annee, mois, 0).getDate();
        const dateFinMois = `${annee}-${String(mois).padStart(2, "0")}-${String(dernierJour).padStart(2, "0")}`;

        // Récupérer les identifiants de tous les RC rattachés
        let idsRelais: string[] = [];
        try {
          const { data: rcs } = await supabase
            .from("relais_communautaires")
            .select("id, user_id")
            .or(`ascq_id.eq.${currentUser.id}${comId ? `,commune_id.eq.${comId}` : ''}`);
          if (rcs) {
            rcs.forEach((r: any) => {
              if (r.id) idsRelais.push(r.id);
              if (r.user_id) idsRelais.push(r.user_id);
            });
          }
        } catch {}

        // Récupérer toutes les alertes du mois
        let alertes: any[] = [];
        try {
          const { data: alrData } = await supabase
            .from("alertes_communautaires")
            .select("type_alerte_code, date_notification")
            .gte("date_notification", dateDebutMois)
            .lte("date_notification", dateFinMois);
          alertes = alrData || [];
        } catch {}

        // Récupérer tous les décès du mois
        let deces: any[] = [];
        try {
          const { data: decData } = await supabase
            .from("deces_communautaires")
            .select("type_deces_code, date_deces")
            .gte("date_deces", dateDebutMois)
            .lte("date_deces", dateFinMois);
          deces = decData || [];
        } catch {}

        const newCounts: Record<string, number> = { ...donneesSurveillance };
        PATHOLOGIES_SURVEILLANCE.forEach((p) => {
          if (p.codeAlerte) {
            newCounts[p.key] = (alertes || []).filter((a) => a.type_alerte_code === p.codeAlerte).length;
          }
        });
        newCounts["deces_maternel"] = (deces || []).filter((d) => d.type_deces_code === 1).length;
        newCounts["deces_neonatal"] = (deces || []).filter((d) => d.type_deces_code === 2).length;

        // Récupérer également les références Santé et GUPS du mois

        const { data: refsMois } = await supabase
          .from("references_communautaires")
          .select("type_reference, motif_code, one_health_concerne")
          .eq("ascq_id", currentUser.id)
          .gte("date_reference", dateDebutMois)
          .lte("date_reference", dateFinMois);

        if (refsMois && refsMois.length > 0) {
          const nbSante = refsMois.filter(r => r.type_reference === "SANTE").length;
          const nbGups = refsMois.filter(r => r.type_reference === "SOCIAL_GUPS").length;
          const nbMorsures = refsMois.filter(r => r.motif_code && r.motif_code.includes("MORSURE")).length;

          setCasReferesCs(nbSante);
          setCasReferesGups(nbGups);
          if (nbMorsures > 0) {
            setSanteAnimale(prev => ({ ...prev, morsures_chiens: Math.max(prev.morsures_chiens, nbMorsures) }));
          }
        }

        // Récupérer également les consultations et prises en charge iCCM du mois
        try {
          const { data: consultsMois } = await supabase
            .from("consultations_communautaires")
            .select("decision, tdr_paludisme, diagnostic_possible")
            .eq("ascq_id", currentUser.id)
            .gte("date_consultation", dateDebutMois)
            .lte("date_consultation", dateFinMois);

          if (consultsMois && consultsMois.length > 0) {
            const nbPec = consultsMois.filter((c: any) => c.decision === "PRISE_EN_CHARGE_COMMUNAUTAIRE").length;
            const nbPaluPos = consultsMois.filter((c: any) => c.tdr_paludisme === "POSITIF").length;
            const nbPaluNeg = consultsMois.filter((c: any) => c.tdr_paludisme === "NEGATIF").length;
            const nbDiarrhee = consultsMois.filter((c: any) => c.diagnostic_possible?.toLowerCase().includes("diarrh")).length;
            const nbIra = consultsMois.filter((c: any) => c.diagnostic_possible?.toLowerCase().includes("pneumo") || c.diagnostic_possible?.toLowerCase().includes("respiratoire")).length;
            const nbMalnut = consultsMois.filter((c: any) => c.diagnostic_possible?.toLowerCase().includes("malnut")).length;

            setCasPrisEnChargeCommunaute(nbPec);
            if (nbPaluPos > 0) setCasPaluTdrPositif(nbPaluPos);
            if (nbPaluNeg > 0) setCasPaluTdrNegatif(nbPaluNeg);
            if (nbDiarrhee > 0) setCasDiarrhee(nbDiarrhee);
            if (nbIra > 0) setCasIra(nbIra);
            if (nbMalnut > 0) setCasMalnutrition(nbMalnut);
          }
        } catch {}

        // Consolidation automatique des activités des Relais Communautaires (RC)
        try {
          const rcConsol = await obtenirConsolidationRcSure(currentUser.id, annee, mois);

          if (rcConsol && rcConsol.success) {
            setConsolidationRc(rcConsol);
            if (rcConsol.rc_actifs > 0) setRcActifs(prev => Math.max(prev, rcConsol.rc_actifs));
            if (rcConsol.total_vad > 0) setMenagesVisites(prev => (prev || 0) + rcConsol.total_vad);
            if (rcConsol.total_femmes_suivies > 0) setFemmesEnceintes(prev => (prev || 0) + rcConsol.total_femmes_suivies);
            if (rcConsol.total_enfants_suivis > 0) setEnfants05Ans(prev => (prev || 0) + rcConsol.total_enfants_suivis);
            if (rcConsol.total_referees > 0) setCasReferesCs(prev => (prev || 0) + rcConsol.total_referees);
          }
        } catch (e) {
          console.warn("Erreur consolidation RC mensuelle:", e);
        }

        setDonneesSurveillance(newCounts);
        setMessage({
          text: `Pré-remplissage effectué pour ${MOIS_NOMS[mois - 1]} ${annee} : alertes, décès, références, consultations iCCM et activités des RC intégrées !`,
          error: false,
        });
      }
    } catch (err: any) {
      console.error("Erreur pré-remplissage:", err);
      setMessage({
        text: "Impossible de pré-remplir automatiquement : " + (err.message || "erreur inconnue"),
        error: true,
      });
    } finally {
      setPrefilling(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("tab");
      if (p === "exports") {
        setModeVue("apercu");
      }
    }
  }, []);

  // Calcul client résilient de la consolidation RC si la RPC n'est pas disponible ou échoue
  const consoliderDonneesRcFallback = async (ascqId: string, y: number, m: number) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    const debutMois = `${y}-${pad(m)}-01`;
    const dernierJour = new Date(y, m, 0).getDate();
    const finMois = `${y}-${pad(m)}-${pad(dernierJour)}`;

    const [rcRes, planRes, refRes] = await Promise.all([
      supabase
        .from("relais_communautaires")
        .select("id, statut")
        .eq("ascq_id", ascqId),
      supabase
        .from("plannings_hebdo_relais")
        .select("id, relais_id, activites_json, date_debut_semaine, statut")
        .eq("ascq_superviseur_id", ascqId)
        .gte("date_debut_semaine", debutMois)
        .lte("date_debut_semaine", finMois),
      supabase
        .from("references_communautaires")
        .select("id", { count: "exact", head: true })
        .eq("ascq_id", ascqId)
        .gte("created_at", `${debutMois}T00:00:00Z`)
        .lte("created_at", `${finMois}T23:59:59Z`),
    ]);

    const rcs = rcRes.data || [];
    const rcActifs = rcs.filter((r: any) => r.statut === "ACTIF" || !r.statut).length || rcs.length;
    const plannings = planRes.data || [];

    let totalVad = 0;
    let totalCauseries = 0;
    let totalFemmes = 0;
    let totalEnfants = 0;
    let totalReferees = refRes.count || 0;

    for (const pl of plannings) {
      const lignes = Array.isArray(pl.activites_json) ? pl.activites_json : [];
      for (const l of lignes) {
        const nomAct = String(l.activite || "").toLowerCase();
        const qte = Number(l.nombre_fait ?? l.nombre_prevu ?? 0) || 0;
        if (nomAct.includes("vad") || nomAct.includes("domicile") || nomAct.includes("ménage")) {
          totalVad += qte;
        } else if (nomAct.includes("causerie") || nomAct.includes("sensibilisation")) {
          totalCauseries += qte;
        } else if (nomAct.includes("femme") || nomAct.includes("enceinte") || nomAct.includes("cpn")) {
          totalFemmes += qte;
        } else if (nomAct.includes("enfant") || nomAct.includes("0-59") || nomAct.includes("nutrition")) {
          totalEnfants += qte;
        } else if (nomAct.includes("référ") || nomAct.includes("referer")) {
          totalReferees += qte;
        }
      }
    }

    return {
      success: true,
      rc_actifs: rcActifs,
      total_vad: totalVad,
      total_causeries: totalCauseries,
      total_femmes_suivies: totalFemmes,
      total_enfants_suivis: totalEnfants,
      total_referees: totalReferees,
    };
  };

  // Consolidation automatique des activités des Relais Communautaires (RC)
  const obtenirConsolidationRcSure = async (ascqId: string, y: number, m: number) => {
    try {
      const { data, error } = await supabase.rpc("obtenir_consolidation_mensuelle_relais", {
        p_ascq_id: ascqId,
        p_annee: y,
        p_mois: m,
      });
      if (!error && data && data.success) {
        return data;
      }
    } catch {}
    return await consoliderDonneesRcFallback(ascqId, y, m);
  };

  // Consolidation manuelle explicite des activités des RC
  const consoliderActivitesRcDirect = async () => {
    if (!currentUser?.id) return;
    setConsolidating(true);
    try {
      const data = await obtenirConsolidationRcSure(currentUser.id, annee, mois);

      if (data && data.success) {
        setConsolidationRc(data);
        if (data.rc_actifs > 0) setRcActifs(data.rc_actifs);
        if (data.total_vad > 0) setMenagesVisites(prev => (prev || 0) + data.total_vad);
        if (data.total_femmes_suivies > 0) setFemmesEnceintes(prev => (prev || 0) + data.total_femmes_suivies);
        if (data.total_enfants_suivis > 0) setEnfants05Ans(prev => (prev || 0) + data.total_enfants_suivis);
        if (data.total_referees > 0) setCasReferesCs(prev => (prev || 0) + data.total_referees);

        setMessage({
          text: `⚡ Activités des RC consolidées pour ${MOIS_NOMS[mois - 1]} ${annee} : ${data.rc_actifs} RC actifs, ${data.total_vad} VAD, ${data.total_causeries} causeries, ${data.total_femmes_suivies} femmes suivies, ${data.total_enfants_suivis} enfants suivis. Chiffres intégrés avec succès !`,
          error: false,
        });
      }
    } catch (err: any) {
      setMessage({
        text: "Impossible de consolider les activités des RC : " + (err.message || "erreur"),
        error: true,
      });
    } finally {
      setConsolidating(false);
    }
  };

  // Enregistrer ou Valider
  const handleSauvegarder = async (validerOfficiellement: boolean) => {
    if (validerOfficiellement && !signatureTactile) {
      alert("Veuillez apposer votre signature tactile avant de valider officiellement le rapport.");
      return;
    }

    if (validerOfficiellement) {
      const confirmVal = confirm(
        `Êtes-vous sûr de vouloir valider définitivement le Rapport Mensuel d'Activité de ${MOIS_NOMS[mois - 1]} ${annee} ? Cette validation fige le rapport pour le Médecin Coordonnateur de Commune.`
      );
      if (!confirmVal) return;
    }

    setSaving(true);
    setMessage(null);

    // Résolution robuste de l'identifiant ASCQ
    let ascqId = currentUser?.id;
    if (!ascqId) {
      const { data: { user } } = await supabase.auth.getUser();
      ascqId = user?.id || getCachedUserSession()?.user?.id || getCachedMonEspace()?.id;
    }

    if (!ascqId) {
      setSaving(false);
      alert("Session expirée ou profil introuvable. Veuillez vous reconnecter.");
      router.push("/connexion");
      return;
    }

    const payloadRpc = {
      p_mois: mois,
      p_annee: annee,
      p_rc_en_charge: Number(rcEnCharge) || 0,
      p_rc_actifs: Number(rcActifs) || 0,
      p_menages_en_charge: Number(menagesEnCharge) || 0,
      p_menages_visites: Number(menagesVisites) || 0,
      p_personnes_touchees_total: Number(personnesToucheesTotal) || 0,
      p_menages_eau_potable: Number(menagesEauPotable) || 0,
      p_menages_latrines: Number(menagesLatrines) || 0,
      p_menages_mild_bon_etat: Number(menagesMildBonEtat) || 0,
      p_enfants_0_5_ans: Number(enfants05Ans) || 0,
      p_femmes_enceintes: Number(femmesEnceintes) || 0,
      p_enfants_sous_vaccines_orientes: Number(enfantsSousVaccinesOrientes) || 0,
      p_cas_diarrhee: Number(casDiarrhee) || 0,
      p_cas_ira: Number(casIra) || 0,
      p_cas_malnutrition: Number(casMalnutrition) || 0,
      p_cas_palu_tdr_positif: Number(casPaluTdrPositif) || 0,
      p_cas_palu_tdr_negatif: Number(casPaluTdrNegatif) || 0,
      p_cas_tuberculose: Number(casTuberculose) || 0,
      p_cas_hta: Number(casHta) || 0,
      p_cas_diabete: Number(casDiabete) || 0,
      p_donnees_surveillance: donneesSurveillance,
      p_sante_animale: santeAnimale,
      p_cas_referes_centre_sante: Number(casReferesCs) || 0,
      p_cas_referes_gups: Number(casReferesGups) || 0,
      p_cas_pris_en_charge_communaute: Number(casPrisEnChargeCommunaute) || 0,
      p_autres_activites: autresActivites,
      p_difficultes: difficultes,
      p_recommandations: recommandations,
      p_signature_tactile: signatureTactile,
      p_valider: validerOfficiellement,
    };

    try {
      // 1. Tentative d'enregistrement via la fonction RPC
      const { data: resRpc, error: errRpc } = await supabase.rpc("enregistrer_rapport_mensuel_ascq", payloadRpc);

      if (!errRpc && resRpc) {
        setStatut(validerOfficiellement ? "VALIDE" : "BROUILLON");
        if (validerOfficiellement) {
          setDateValidation(new Date().toISOString());
        }
        if (resRpc.numero_rapport) {
          setNumeroRapport(resRpc.numero_rapport);
        }
        setMessage({
          text: validerOfficiellement
            ? `✅ Rapport Mensuel de ${MOIS_NOMS[mois - 1]} ${annee} VALIDÉ et signé officiellement avec succès !`
            : `💾 Rapport Mensuel de ${MOIS_NOMS[mois - 1]} ${annee} enregistré en brouillon avec succès.`,
          error: false,
        });

        // Recharger historique
        if (ascqId) {
          const { data: hist } = await supabase
            .from("rapports_mensuels_ascq")
            .select("id, numero_rapport, mois, annee, statut, echeance_date, est_en_retard, date_validation, created_at")
            .eq("ascq_id", ascqId)
            .order("annee", { ascending: false })
            .order("mois", { ascending: false });
          if (hist) setHistoriqueRapports(hist);
        }
        return;
      }

      // 2. Si la RPC n'a pas encore été créée dans Supabase, guider l'utilisateur
      console.warn("RPC enregistrer_rapport_mensuel_ascq non trouvée, tentative d'upsert direct:", errRpc);

      const generatedNum = numeroRapport.startsWith("RMA-") && !numeroRapport.endsWith("-NOUV")
        ? numeroRapport
        : `RMA-${annee}-${String(mois).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`;

      const { data: resUpsert, error: errUpsert } = await supabase
        .from("rapports_mensuels_ascq")
        .upsert(
          {
            numero_rapport: generatedNum,
            ascq_id: ascqId,
            mois,
            annee,
            statut: validerOfficiellement ? "VALIDE" : "BROUILLON",
            echeance_date: echeanceDate.toISOString().split("T")[0],
            est_en_retard: estEnRetard,
            date_validation: validerOfficiellement ? new Date().toISOString() : dateValidation,
            signature_tactile: signatureTactile,
            rc_en_charge: Number(rcEnCharge) || 0,
            rc_actifs: Number(rcActifs) || 0,
            menages_en_charge: Number(menagesEnCharge) || 0,
            menages_visites: Number(menagesVisites) || 0,
            personnes_touchees_total: Number(personnesToucheesTotal) || 0,
            menages_eau_potable: Number(menagesEauPotable) || 0,
            menages_latrines: Number(menagesLatrines) || 0,
            menages_mild_bon_etat: Number(menagesMildBonEtat) || 0,
            enfants_0_5_ans: Number(enfants05Ans) || 0,
            femmes_enceintes: Number(femmesEnceintes) || 0,
            enfants_sous_vaccines_orientes: Number(enfantsSousVaccinesOrientes) || 0,
            cas_diarrhee: Number(casDiarrhee) || 0,
            cas_ira: Number(casIra) || 0,
            cas_malnutrition: Number(casMalnutrition) || 0,
            cas_palu_tdr_positif: Number(casPaluTdrPositif) || 0,
            cas_palu_tdr_negatif: Number(casPaluTdrNegatif) || 0,
            cas_tuberculose: Number(casTuberculose) || 0,
            cas_hta: Number(casHta) || 0,
            cas_diabete: Number(casDiabete) || 0,
            donnees_surveillance: donneesSurveillance,
            sante_animale: santeAnimale,
            cas_referes_centre_sante: Number(casReferesCs) || 0,
            cas_referes_gups: Number(casReferesGups) || 0,
            cas_pris_en_charge_communaute: Number(casPrisEnChargeCommunaute) || 0,
            autres_activites: autresActivites,
            difficultes: difficultes,
            recommandations: recommandations,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "ascq_id,mois,annee" }
        )
        .select()
        .single();

      if (errUpsert) {
        throw new Error(
          "Impossible d'enregistrer. Avez-vous exécuté le script SQL Phase 9 dans Supabase ? (" +
          errUpsert.message +
          ")"
        );
      }

      setNumeroRapport(generatedNum);
      setStatut(validerOfficiellement ? "VALIDE" : "BROUILLON");
      if (validerOfficiellement) setDateValidation(new Date().toISOString());

      setMessage({
        text: validerOfficiellement
          ? `✅ Rapport Mensuel de ${MOIS_NOMS[mois - 1]} ${annee} VALIDÉ et signé officiellement avec succès !`
          : `💾 Rapport Mensuel de ${MOIS_NOMS[mois - 1]} ${annee} enregistré en brouillon avec succès.`,
        error: false,
      });
    } catch (err: any) {
      console.error("Erreur enregistrement RMA:", err);
      setMessage({
        text: err.message || "Erreur lors de l'enregistrement du rapport mensuel.",
        error: true,
      });
    } finally {
      setSaving(false);
    }
  };

  // Gestion des listes dynamiques (activités, difficultés, recommandations)
  const ajouterActivite = () => {
    setAutresActivites([
      ...autresActivites,
      { activite: "", participants: 0, observation: "" },
    ]);
  };

  const supprimerActivite = (index: number) => {
    setAutresActivites(autresActivites.filter((_, i) => i !== index));
  };

  const ajouterDifficulte = () => {
    setDifficultes([
      ...difficultes,
      { difficulte: "", impact: "", solution: "" },
    ]);
  };

  const supprimerDifficulte = (index: number) => {
    setDifficultes(difficultes.filter((_, i) => i !== index));
  };

  const ajouterRecommandation = () => {
    setRecommandations([
      ...recommandations,
      { recommandation: "", cible: "MCC" },
    ]);
  };

  const supprimerRecommandation = (index: number) => {
    setRecommandations(recommandations.filter((_, i) => i !== index));
  };

  // Impression officielle avec nom de fichier standardisé
  const handleImprimer = () => {
    const oldTitle = typeof document !== "undefined" ? document.title : "";
    const cleanLieu = (currentUser?.arrondissement_nom || currentUser?.commune_nom || "TOHOUES")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, "_").toUpperCase();
    const cleanNom = currentUser 
      ? `${currentUser.prenoms || ""} ${currentUser.nom || ""}`.trim() 
      : "ASCQ";
    const cleanMois = MOIS_NOMS[mois - 1].toUpperCase();
    if (typeof document !== "undefined") {
      document.title = `Rapport Mensuel ASCQ ${cleanMois} ${annee} ${cleanLieu} ${cleanNom}`;
    }
    window.print();
    if (typeof document !== "undefined") {
      setTimeout(() => {
        document.title = oldTitle;
      }, 1000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <AscqNav userProfile={currentUser} />
        <div className="max-w-3xl mx-auto px-4 py-16 text-center">
          <div className="w-10 h-10 border-4 border-[#005c30] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Chargement du Rapport Mensuel d'Activité...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 print:bg-white print:pb-0">
      <AscqNav userProfile={currentUser} />

      <main className="max-w-4xl mx-auto px-3 sm:px-4 py-6">
        {/* ========================================================= */}
        {/* EN-TÊTE ÉCRAN & COMMUTATION DES MODES (MASQUÉ À L'IMPRESSION) */}
        {/* ========================================================= */}
        <div className="print:hidden space-y-4 mb-6">
          {/* Onglets de basculement entre les 2 types de rapports */}
          <div className="bg-white rounded-2xl p-1.5 border border-slate-200/80 shadow-sm flex items-center gap-1">
            <Link
              href="/espace-ascq/rapport-hebdo-pnsc"
              className="flex-1 py-2 px-3 text-center rounded-xl hover:bg-slate-100 text-slate-600 font-bold text-xs transition-colors flex items-center justify-center gap-2"
            >
              <BarChart3 className="w-4 h-4 text-emerald-700" />
              <span>1. Suivi Hebdo PNSC</span>
            </Link>
            <div className="flex-1 py-2 px-3 text-center rounded-xl bg-[#005c30] text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-2">
              <FileText className="w-4 h-4" />
              <span>2. Rapport Mensuel d'Activité (RMA)</span>
            </div>
          </div>

          {/* BANNIÈRE OFFICIELLE CNLS-TP & ASC SANTÉ COMMUNAUTAIRE DU BÉNIN */}
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative w-full max-w-md sm:max-w-lg h-14 shrink-0">
                <Image 
                  src="/banniere-cnlstp.png" 
                  alt="CNLS-TP Présidence de la République du Bénin" 
                  fill 
                  className="object-contain object-left" 
                  priority
                />
              </div>
              <div className="flex items-center gap-3 text-right shrink-0">
                <div className="flex flex-col text-xs font-bold text-slate-800 leading-tight">
                  <span className="font-mono font-extrabold text-slate-900">0141285050/0196830551</span>
                  <span className="text-[11px] text-slate-600 font-semibold lowercase">ascqbenin@gmail.com</span>
                </div>
                <div className="relative w-14 h-14 shrink-0">
                  <Image 
                    src="/logo-asc.png" 
                    alt="ASC Santé Communautaire Bénin" 
                    fill 
                    className="object-contain object-right" 
                    priority
                  />
                </div>
              </div>
            </div>
            <div className="h-[2px] bg-[#008751] w-full mt-3"></div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-[#005c30]">
                  Modèle Officiel Validé • CNLS-TP
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                  statut === "VALIDE" ? "bg-emerald-500 text-white" : "bg-amber-100 text-amber-800"
                }`}>
                  {statut === "VALIDE" ? "RMA Validé" : "Brouillon"}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                RAPPORT MENSUEL D'ACTIVITÉ DES ASCQ
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Agents de santé communautaire qualifiés • Suivi mensuel des relais, ménages, soins iCCM et surveillance One Health
              </p>
            </div>

            {/* Sélecteur de période (Mois / Année) */}
            <div className="flex items-center gap-2 bg-slate-100/80 p-1.5 rounded-xl border border-slate-200">
              <select
                value={mois}
                onChange={(e) => handleChangerPeriode(Number(e.target.value), annee)}
                className="bg-white text-xs font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#005c30]"
              >
                {MOIS_NOMS.map((nom, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {nom}
                  </option>
                ))}
              </select>

              <select
                value={annee}
                onChange={(e) => handleChangerPeriode(mois, Number(e.target.value))}
                className="bg-white text-xs font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#005c30]"
              >
                <option value={2025}>2025</option>
                <option value={2026}>2026</option>
                <option value={2027}>2027</option>
              </select>
            </div>
          </div>

          {/* BANNIÈRE D'ÉCHÉANCE ET DE RETARD RÉGLEMENTAIRE (ÉCHÉANCE AU 3 DU MOIS SUIVANT) */}
          <div
            className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
              statut === "VALIDE"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : estEnRetard
                ? "bg-red-50 border-red-200 text-red-900"
                : "bg-blue-50 border-blue-200 text-blue-900"
            }`}
          >
            <div className="flex items-center gap-2.5 text-xs">
              {statut === "VALIDE" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : estEnRetard ? (
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 animate-pulse" />
              ) : (
                <Clock className="w-5 h-5 text-blue-600 shrink-0" />
              )}
              <div>
                <p className="font-bold">
                  {statut === "VALIDE"
                    ? `Rapport validé et signé officiellement (${numeroRapport || "RMA"})`
                    : estEnRetard
                    ? `Attention : Rapport en retard ! Échéance réglementaire dépassée depuis le ${echeanceStr}.`
                    : `Échéance réglementaire : Le ${echeanceStr} (au plus tard le 3 du mois suivant).`}
                </p>
                <p className="text-[11px] opacity-80">
                  {statut === "VALIDE"
                    ? `Transmis au Médecin Coordonnateur le ${dateValidation ? new Date(dateValidation).toLocaleDateString("fr-FR") : "ce jour"}.`
                    : "Pensez à faire valider vos chiffres par vos Relais Communautaires avant soumission."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={`text-[10px] uppercase font-black px-2.5 py-1 rounded-full ${
                  statut === "VALIDE"
                    ? "bg-emerald-200 text-emerald-900"
                    : estEnRetard
                    ? "bg-red-200 text-red-900"
                    : "bg-amber-200 text-amber-900"
                }`}
              >
                {statut === "VALIDE" ? "Validé" : estEnRetard ? "En retard" : "Brouillon"}
              </span>
            </div>
          </div>

          {/* BARRE D'ACTIONS : MODE FORMULAIRE / APERÇU / IMPRESSION */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-slate-200/80 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setModeVue("formulaire")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  modeVue === "formulaire"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Formulaire de saisie</span>
              </button>
              <button
                type="button"
                onClick={() => setModeVue("apercu")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  modeVue === "apercu"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Aperçu officiel (Imprimable / PDF)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleImprimer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 text-white font-bold text-xs shadow hover:bg-slate-900 active:scale-95 transition-all"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Imprimer / PDF officiel</span>
              <span className="sm:hidden">Imprimer</span>
            </button>
          </div>

          {/* BANDEAU PRÉ-REMPLISSAGE MAGIQUE ONE HEALTH (GAIN DE TEMPS MOBILE) */}
          <div className="bg-gradient-to-r from-emerald-700 via-[#005c30] to-teal-800 text-white p-3.5 sm:p-4 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-emerald-600/40">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm shrink-0">
                <Sparkles className="w-5 h-5 text-yellow-300" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black">
                  Consolidation automatique One Health
                </h3>
                <p className="text-[11px] text-white/85">
                  Agrège automatiquement les 17 pathologies et les décès depuis vos fiches d'alerte validées du mois.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={executerPreRemplissage}
              disabled={prefilling || statut === "VALIDE"}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-emerald-900 font-black text-xs shadow-md hover:bg-emerald-50 active:scale-95 transition-all disabled:opacity-50 shrink-0"
            >
              {prefilling ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Calcul en cours...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Pré-remplir les données du mois</span>
                </>
              )}
            </button>
          </div>

          {/* Notification Toast */}
          {message && (
            <div
              className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                message.error
                  ? "bg-red-50 text-red-800 border-red-200"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
              }`}
            >
              {message.error ? (
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
              ) : (
                <Check className="w-4 h-4 shrink-0 text-emerald-600" />
              )}
              <span>{message.text}</span>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* MODE 1 : FORMULAIRE DE SAISIE */}
        {/* ========================================================= */}
        {modeVue === "formulaire" && (
          <div className="space-y-6 print:hidden">

            {/* CARTE DE COMPTABILISATION AUTOMATIQUE DES ACTIVITÉS DES RELAIS COMMUNAUTAIRES (RC) */}
            <div className="bg-gradient-to-br from-emerald-50 via-teal-50/40 to-white p-5 rounded-3xl border-2 border-emerald-300 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-[#005c30] text-white flex items-center justify-center font-black shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-black text-slate-900">
                        Rapport Agrégé des Relais Communautaires (RC) de l'Arrondissement
                      </h3>
                      <span className="text-[10px] font-black uppercase text-[#005c30] bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                        Niveau Arrondissement • Pyramide Sanitaire
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Agrégation consolidée de l'ensemble des rapports et plannings hebdomadaires de vos Relais Communautaires (RC) pour le mois de {MOIS_NOMS[mois - 1]} {annee}.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={consoliderActivitesRcDirect}
                  disabled={consolidating || statut === "VALIDE"}
                  className="px-4 py-2.5 rounded-xl bg-[#005c30] hover:bg-[#004724] text-white font-black text-xs shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-yellow-300" />
                  <span>{consolidating ? "Consolidation en cours..." : "⚡ Intégrer les activités des RC"}</span>
                </button>
              </div>

              {consolidationRc && (
                <div className="pt-2 border-t border-emerald-100">
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center text-xs">
                    <div className="bg-white p-2.5 rounded-xl border border-emerald-100">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">RC Actifs</span>
                      <span className="font-black text-[#005c30] text-sm">{consolidationRc.rc_actifs ?? 0}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-emerald-100">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">VAD Ménages</span>
                      <span className="font-black text-[#005c30] text-sm">{consolidationRc.total_vad ?? 0}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-emerald-100">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Causeries</span>
                      <span className="font-black text-[#005c30] text-sm">{consolidationRc.total_causeries ?? 0}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-emerald-100">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Salubrité</span>
                      <span className="font-black text-[#005c30] text-sm">{consolidationRc.total_salubrite ?? 0}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-emerald-100">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Femmes CPN</span>
                      <span className="font-black text-[#005c30] text-sm">{consolidationRc.total_femmes_suivies ?? 0}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-emerald-100">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Enfants PEV</span>
                      <span className="font-black text-[#005c30] text-sm">{consolidationRc.total_enfants_suivis ?? 0}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 1 : EFFECTIFS DES RELAIS COMMUNAUTAIRES */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Users className="w-4 h-4 text-[#005c30]" />
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Section 1 : Effectifs des Relais Communautaires (RC)
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nombre total de RC en charge :
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={rcEnCharge}
                    onChange={(e) => setRcEnCharge(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Relais rattachés à votre périmètre de supervision.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nombre de RC actifs ce mois-ci :
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={rcActifs}
                    onChange={(e) => setRcActifs(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    RC ayant transmis au moins un signal ou rapport d'activité.
                  </p>
                </div>
              </div>
            </div>

            {/* SECTION 2 : MÉNAGES & HYGIÈNE */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Home className="w-4 h-4 text-[#005c30]" />
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Section 2 : Ménages & Hygiène du milieu
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ménages en charge</label>
                  <input
                    type="number"
                    min="0"
                    value={menagesEnCharge}
                    onChange={(e) => setMenagesEnCharge(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ménages visités</label>
                  <input
                    type="number"
                    min="0"
                    value={menagesVisites}
                    onChange={(e) => setMenagesVisites(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Personnes touchées</label>
                  <input
                    type="number"
                    min="0"
                    value={personnesToucheesTotal}
                    onChange={(e) => setPersonnesToucheesTotal(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ménages avec eau potable</label>
                  <input
                    type="number"
                    min="0"
                    value={menagesEauPotable}
                    onChange={(e) => setMenagesEauPotable(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ménages avec latrines fonctionnelles</label>
                  <input
                    type="number"
                    min="0"
                    value={menagesLatrines}
                    onChange={(e) => setMenagesLatrines(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ménages avec MILD bon état</label>
                  <input
                    type="number"
                    min="0"
                    value={menagesMildBonEtat}
                    onChange={(e) => setMenagesMildBonEtat(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 3 : SANTÉ MÈRE-ENFANT */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <HeartPulse className="w-4 h-4 text-[#005c30]" />
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Section 3 : Santé Mère-Enfant
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Enfants de 0 à 5 ans suivis</label>
                  <input
                    type="number"
                    min="0"
                    value={enfants05Ans}
                    onChange={(e) => setEnfants05Ans(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Femmes enceintes suivies</label>
                  <input
                    type="number"
                    min="0"
                    value={femmesEnceintes}
                    onChange={(e) => setFemmesEnceintes(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Enfants sous-vaccinés orientés</label>
                  <input
                    type="number"
                    min="0"
                    value={enfantsSousVaccinesOrientes}
                    onChange={(e) => setEnfantsSousVaccinesOrientes(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 4 : PRISE EN CHARGE iCCM / PCIME-C */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Stethoscope className="w-4 h-4 text-[#005c30]" />
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Section 4 : Prise en charge des maladies (iCCM / PCIME-C)
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cas de Diarrhée (SRO/Zinc)</label>
                  <input
                    type="number"
                    min="0"
                    value={casDiarrhee}
                    onChange={(e) => setCasDiarrhee(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cas d'IRA (Pneumonie)</label>
                  <input
                    type="number"
                    min="0"
                    value={casIra}
                    onChange={(e) => setCasIra(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cas de Malnutrition</label>
                  <input
                    type="number"
                    min="0"
                    value={casMalnutrition}
                    onChange={(e) => setCasMalnutrition(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Paludisme : TDR Positifs</label>
                  <input
                    type="number"
                    min="0"
                    value={casPaluTdrPositif}
                    onChange={(e) => setCasPaluTdrPositif(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-300 text-sm font-semibold text-emerald-800 focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Paludisme : TDR Négatifs</label>
                  <input
                    type="number"
                    min="0"
                    value={casPaluTdrNegatif}
                    onChange={(e) => setCasPaluTdrNegatif(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Suspicion Tuberculose</label>
                  <input
                    type="number"
                    min="0"
                    value={casTuberculose}
                    onChange={(e) => setCasTuberculose(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Suspicion Hypertension (HTA)</label>
                  <input
                    type="number"
                    min="0"
                    value={casHta}
                    onChange={(e) => setCasHta(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Suspicion Diabète</label>
                  <input
                    type="number"
                    min="0"
                    value={casDiabete}
                    onChange={(e) => setCasDiabete(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 5 : SURVEILLANCE COMMUNAUTAIRE AVEC PRÉ-REMPLISSAGE MAGIQUE */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#005c30]" />
                  <div>
                    <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                      Section 5 : Surveillance à base communautaire (17 pathologies)
                    </h2>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Intègre les alertes vérifiées et les décès communautaires enregistrés ce mois-ci.
                    </p>
                  </div>
                </div>

                {/* Bouton Magique : Pré-remplir */}
                <button
                  type="button"
                  onClick={executerPreRemplissage}
                  disabled={prefilling}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm active:scale-95 transition-all disabled:opacity-50 shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 animate-spin-slow" />
                  <span>{prefilling ? "Calcul en cours..." : "Pré-remplir automatiquement"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {PATHOLOGIES_SURVEILLANCE.map((p) => {
                  const val = donneesSurveillance[p.key] || 0;
                  return (
                    <div
                      key={p.key}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white transition-colors"
                    >
                      <span className="text-xs font-medium text-slate-800 pr-2 leading-tight">
                        {p.label}
                      </span>
                      <input
                        type="number"
                        min="0"
                        value={val}
                        onChange={(e) =>
                          setDonneesSurveillance({
                            ...donneesSurveillance,
                            [p.key]: Number(e.target.value),
                          })
                        }
                        className={`w-16 px-2 py-1 rounded-lg border text-center text-xs font-bold focus:ring-2 focus:ring-[#005c30] focus:outline-none ${
                          val > 0
                            ? "bg-amber-50 border-amber-300 text-amber-900 font-black"
                            : "bg-white border-slate-200 text-slate-700"
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SECTION 6 : SANTÉ ANIMALE & ZOONOSES (ONE HEALTH) */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <PawPrint className="w-4 h-4 text-[#005c30]" />
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Section 6 : Santé animale & Zoonoses (Approche One Health)
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Chiens recensés</label>
                  <input
                    type="number"
                    min="0"
                    value={santeAnimale.chiens_recenses}
                    onChange={(e) =>
                      setSanteAnimale({ ...santeAnimale, chiens_recenses: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Chiens vaccinés rage</label>
                  <input
                    type="number"
                    min="0"
                    value={santeAnimale.chiens_vaccines}
                    onChange={(e) =>
                      setSanteAnimale({ ...santeAnimale, chiens_vaccines: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Morsures de chiens</label>
                  <input
                    type="number"
                    min="0"
                    value={santeAnimale.morsures_chiens}
                    onChange={(e) =>
                      setSanteAnimale({ ...santeAnimale, morsures_chiens: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Chats vaccinés</label>
                  <input
                    type="number"
                    min="0"
                    value={santeAnimale.chats_vaccines}
                    onChange={(e) =>
                      setSanteAnimale({ ...santeAnimale, chats_vaccines: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Morsures d'autres animaux</label>
                  <input
                    type="number"
                    min="0"
                    value={santeAnimale.morsures_sauvages}
                    onChange={(e) =>
                      setSanteAnimale({ ...santeAnimale, morsures_sauvages: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mortalités bétail / troupeaux</label>
                  <input
                    type="number"
                    min="0"
                    value={santeAnimale.mortalites_cheptels}
                    onChange={(e) =>
                      setSanteAnimale({ ...santeAnimale, mortalites_cheptels: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 7 : RÉFÉRENCES & PRISE EN CHARGE */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Share2 className="w-4 h-4 text-[#005c30]" />
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Section 7 : Références & Prise en charge
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Référés au Centre de Santé (CSC / CS)</label>
                  <input
                    type="number"
                    min="0"
                    value={casReferesCs}
                    onChange={(e) => setCasReferesCs(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Référés au GUPS (Affaires Sociales)</label>
                  <input
                    type="number"
                    min="0"
                    value={casReferesGups}
                    onChange={(e) => setCasReferesGups(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pris en charge dans la communauté</label>
                  <input
                    type="number"
                    min="0"
                    value={casPrisEnChargeCommunaute}
                    onChange={(e) => setCasPrisEnChargeCommunaute(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-[#005c30] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 8 : AUTRES ACTIVITÉS, DIFFICULTÉS & RECOMMANDATIONS */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-5">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <ListPlus className="w-4 h-4 text-[#005c30]" />
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Section 8 : Autres activités, difficultés et recommandations
                </h2>
              </div>

              {/* A. Autres activités */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    A. Autres activités menées
                  </h3>
                  <button
                    type="button"
                    onClick={ajouterActivite}
                    className="text-xs font-bold text-[#005c30] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Ajouter une activité
                  </button>
                </div>
                {autresActivites.map((act, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <input
                      type="text"
                      placeholder="Intitulé de l'activité"
                      value={act.activite}
                      onChange={(e) => {
                        const copy = [...autresActivites];
                        copy[idx].activite = e.target.value;
                        setAutresActivites(copy);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#005c30]"
                    />
                    <input
                      type="number"
                      placeholder="Participants"
                      value={act.participants}
                      onChange={(e) => {
                        const copy = [...autresActivites];
                        copy[idx].participants = Number(e.target.value);
                        setAutresActivites(copy);
                      }}
                      className="w-24 px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#005c30]"
                    />
                    <input
                      type="text"
                      placeholder="Observations"
                      value={act.observation}
                      onChange={(e) => {
                        const copy = [...autresActivites];
                        copy[idx].observation = e.target.value;
                        setAutresActivites(copy);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#005c30]"
                    />
                    <button
                      type="button"
                      onClick={() => supprimerActivite(idx)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* B. Difficultés */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    B. Difficultés rencontrées
                  </h3>
                  <button
                    type="button"
                    onClick={ajouterDifficulte}
                    className="text-xs font-bold text-[#005c30] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Ajouter une difficulté
                  </button>
                </div>
                {difficultes.map((dif, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <input
                      type="text"
                      placeholder="Description de la difficulté"
                      value={dif.difficulte}
                      onChange={(e) => {
                        const copy = [...difficultes];
                        copy[idx].difficulte = e.target.value;
                        setDifficultes(copy);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#005c30]"
                    />
                    <input
                      type="text"
                      placeholder="Impact sur le travail"
                      value={dif.impact}
                      onChange={(e) => {
                        const copy = [...difficultes];
                        copy[idx].impact = e.target.value;
                        setDifficultes(copy);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#005c30]"
                    />
                    <input
                      type="text"
                      placeholder="Solution envisagée / apportée"
                      value={dif.solution}
                      onChange={(e) => {
                        const copy = [...difficultes];
                        copy[idx].solution = e.target.value;
                        setDifficultes(copy);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#005c30]"
                    />
                    <button
                      type="button"
                      onClick={() => supprimerDifficulte(idx)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* C. Recommandations */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    C. Recommandations formulées
                  </h3>
                  <button
                    type="button"
                    onClick={ajouterRecommandation}
                    className="text-xs font-bold text-[#005c30] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Ajouter une recommandation
                  </button>
                </div>
                {recommandations.map((rec, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <input
                      type="text"
                      placeholder="Recommandation"
                      value={rec.recommandation}
                      onChange={(e) => {
                        const copy = [...recommandations];
                        copy[idx].recommandation = e.target.value;
                        setRecommandations(copy);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#005c30]"
                    />
                    <input
                      type="text"
                      placeholder="Destinataire (ex: MCC, DDS, Mairie)"
                      value={rec.cible}
                      onChange={(e) => {
                        const copy = [...recommandations];
                        copy[idx].cible = e.target.value;
                        setRecommandations(copy);
                      }}
                      className="w-48 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#005c30]"
                    />
                    <button
                      type="button"
                      onClick={() => supprimerRecommandation(idx)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 9 : SIGNATURE TACTILE DE L'ASCQ */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#005c30]" />
                  <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                    Section 9 : Signature tactile de l'ASCQ
                  </h2>
                </div>
                {statut === "VALIDE" && (
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    Signé le {dateValidation ? new Date(dateValidation).toLocaleDateString("fr-FR") : ""}
                  </span>
                )}
              </div>

              <div>
                <p className="text-xs text-slate-600 mb-2">
                  Tracez votre signature au doigt ou à la souris dans le cadre ci-dessous pour certifier l'exactitude de vos déclarations :
                </p>
                <div className="border-2 border-dashed border-slate-300 rounded-2xl p-2 bg-slate-50 flex justify-center">
                  <SignatureCanvas
                    defaultValue={signatureTactile}
                    onSignatureChange={(sig) => setSignatureTactile(sig)}
                  />
                </div>
              </div>

              {/* BOUTONS D'ENREGISTREMENT ET DE VALIDATION */}
              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleSauvegarder(false)}
                  disabled={saving}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold text-xs shadow-sm hover:bg-slate-50 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? "Enregistrement..." : "Enregistrer comme Brouillon"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSauvegarder(true)}
                  disabled={saving}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#005c30] text-white font-bold text-xs shadow-md hover:bg-[#004724] active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{saving ? "Validation..." : "Valider et Signer Officiellement"}</span>
                </button>
              </div>
            </div>

            {/* HISTORIQUE DES RAPPORTS MENSUELS */}
            {historiqueRapports.length > 0 && (
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <h3 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">
                  Historique de vos rapports mensuels
                </h3>
                <div className="divide-y divide-slate-100">
                  {historiqueRapports.map((h) => (
                    <div
                      key={h.id}
                      className="py-2.5 flex items-center justify-between text-xs cursor-pointer hover:bg-slate-50 px-2 rounded-xl transition-colors"
                      onClick={() => handleChangerPeriode(h.mois, h.annee)}
                    >
                      <div>
                        <span className="font-bold text-slate-900">
                          {MOIS_NOMS[h.mois - 1]} {h.annee}
                        </span>
                        <span className="text-slate-400 ml-2 font-mono text-[11px]">
                          ({h.numero_rapport})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            h.statut === "VALIDE"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {h.statut}
                        </span>
                        <span className="text-slate-400 text-[11px]">Consulter &rarr;</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* MODE 2 : APERÇU OFFICIEL IMPRIMABLE (OU IMPRESSION PAPIER) */}
        {/* ========================================================= */}
        {(modeVue === "apercu" || typeof window !== "undefined") && (
          <div
            className={`bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm text-slate-900 print:shadow-none print:border-none print:p-0 print:m-0 print:block ${
              modeVue === "formulaire" ? "hidden print:block" : "block"
            }`}
          >
            {/* NOUVEL EN-TÊTE OFFICIEL CNLS-TP & ASC SANTÉ COMMUNAUTAIRE DU BÉNIN */}
            <div className="pb-2 mb-4">
              {/* LIGNE DES LOGOS OFFICIELS */}
              <div className="flex items-center justify-between gap-4 mb-2">
                {/* BANNIÈRE CNLS-TP (Armoiries, CNLS-TP, Présidence du Bénin, Barre tricolore) */}
                <div className="relative w-64 sm:w-80 h-14 print:w-72 print:h-14 shrink-0">
                  <Image
                    src="/banniere-cnlstp.png"
                    alt="CNLS-TP Présidence de la République du Bénin"
                    fill
                    className="object-contain object-left"
                    priority
                  />
                </div>

                {/* CONTACTS + LOGO ASC SANTÉ COMMUNAUTAIRE DU BÉNIN */}
                <div className="flex items-center gap-2 sm:gap-3 text-right shrink-0">
                  <div className="flex flex-col text-[10.5px] sm:text-[12px] leading-tight font-bold text-slate-900">
                    <span className="font-mono tracking-tight font-extrabold text-slate-950">
                      0141285050/0196830551
                    </span>
                    <span className="text-[10px] sm:text-[11px] text-slate-800 font-semibold lowercase">
                      ascqbenin@gmail.com
                    </span>
                  </div>
                  <div className="relative w-12 sm:w-14 h-12 sm:h-14 shrink-0">
                    <Image
                      src="/logo-ascq.png"
                      alt="ASC Santé Communautaire du Bénin"
                      fill
                      className="object-contain object-right"
                      priority
                    />
                  </div>
                </div>
              </div>

              {/* LIGNE VERTE BÉNIN OFFICIELLE */}
              <div className="h-[2px] bg-[#008751] w-full my-2"></div>

              {/* LOCALISATION TERRITORIALE OFFICIELLE EN BLEU NUIT SOULIGNÉ */}
              <div className="text-center my-2">
                <p className="text-xs sm:text-sm font-black text-[#002d62] uppercase tracking-wide inline-block border-b-2 border-[#002d62] pb-0.5">
                  DÉPARTEMENT : {currentUser?.departement_nom || currentUser?.departements?.nom || "ZOU"} — COMMUNE : {currentUser?.commune_nom || currentUser?.communes?.nom || "OUINHI"} — ARRONDISSEMENT : {currentUser?.arrondissement_nom || currentUser?.arrondissements?.nom || "TOHOUÈS"}
                </p>
              </div>

              {/* TITRE ET SOUS-TITRE DU RAPPORT */}
              <div className="text-center mt-1">
                <h1 className="text-base sm:text-xl font-black uppercase tracking-tight text-[#005c30]">
                  RAPPORT MENSUEL D'ACTIVITÉ DES ASCQ (RMA)
                </h1>
                <p className="text-[11px] sm:text-xs font-bold text-slate-700 mt-0.5">
                  Agents de santé communautaire qualifiés • Mois de : <span className="uppercase text-[#005c30]">{MOIS_NOMS[mois - 1]} {annee}</span> • N° {numeroRapport || `RMA-${annee}-${String(mois).padStart(2, "0")}`}
                </p>
                <div className="flex items-center justify-center gap-2 mt-1.5 print:hidden">
                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                    statut === "VALIDE" 
                      ? "bg-emerald-100 text-[#005c30] border-emerald-300" 
                      : "bg-amber-100 text-amber-800 border-amber-300"
                  }`}>
                    {statut === "VALIDE" ? "Document Officiel Validé" : "Brouillon en cours de consolidation"}
                  </span>
                </div>
              </div>
            </div>

            {/* IDENTIFICATION DE L'ASCQ ET DU PÉRIMÈTRE */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-200 mb-4 print:bg-white print:border-slate-300">
              <div>
                <span className="text-slate-500 block font-medium">Nom & Prénoms ASCQ :</span>
                <span className="font-bold text-slate-900 uppercase">
                  {currentUser?.nom_complet || `${currentUser?.prenoms || currentUser?.prenom || ""} ${currentUser?.nom || ""}`.trim() || "ASCQ Bénin"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block font-medium">Téléphone :</span>
                <span className="font-bold text-slate-900">
                  {currentUser?.telephone || "Non renseigné"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block font-medium">Arrondissement / Commune :</span>
                <span className="font-bold text-slate-900 uppercase">
                  {currentUser?.arrondissement_nom || currentUser?.arrondissements?.nom || "Arrondissement"} / {currentUser?.commune_nom || currentUser?.communes?.nom || "Commune"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block font-medium">Financement & CS :</span>
                <span className="font-bold text-slate-900">
                  {currentUser?.source_financement || "LLF"} • {currentUser?.structure_sante_nom || "CSC"}
                </span>
              </div>
            </div>

            {/* TABLEAU 1 : EFFECTIFS RC ET MÉNAGES */}
            <div className="mb-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-1.5 bg-slate-100 p-1.5 rounded">
                1. Effectifs Relais Communautaires & Ménages Visités
              </h3>
              <table className="w-full text-[11px] border border-slate-300">
                <tbody>
                  <tr className="border-b border-slate-300">
                    <td className="p-1.5 font-medium bg-slate-50 w-1/3">RC en charge :</td>
                    <td className="p-1.5 font-bold w-1/6">{rcEnCharge}</td>
                    <td className="p-1.5 font-medium bg-slate-50 w-1/3">RC actifs ce mois :</td>
                    <td className="p-1.5 font-bold w-1/6">{rcActifs}</td>
                  </tr>
                  <tr className="border-b border-slate-300">
                    <td className="p-1.5 font-medium bg-slate-50">Ménages en charge :</td>
                    <td className="p-1.5 font-bold">{menagesEnCharge}</td>
                    <td className="p-1.5 font-medium bg-slate-50">Ménages visités :</td>
                    <td className="p-1.5 font-bold">{menagesVisites}</td>
                  </tr>
                  <tr className="border-b border-slate-300">
                    <td className="p-1.5 font-medium bg-slate-50">Personnes touchées :</td>
                    <td className="p-1.5 font-bold">{personnesToucheesTotal}</td>
                    <td className="p-1.5 font-medium bg-slate-50">Ménages avec eau potable :</td>
                    <td className="p-1.5 font-bold">{menagesEauPotable}</td>
                  </tr>
                  <tr>
                    <td className="p-1.5 font-medium bg-slate-50">Latrines hygiéniques :</td>
                    <td className="p-1.5 font-bold">{menagesLatrines}</td>
                    <td className="p-1.5 font-medium bg-slate-50">MILD en bon état :</td>
                    <td className="p-1.5 font-bold">{menagesMildBonEtat}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* TABLEAU 2 : SANTÉ MÈRE-ENFANT & PRISE EN CHARGE iCCM */}
            <div className="mb-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-1.5 bg-slate-100 p-1.5 rounded">
                2. Santé Mère-Enfant & Prise en charge des maladies (iCCM)
              </h3>
              <table className="w-full text-[11px] border border-slate-300">
                <tbody>
                  <tr className="border-b border-slate-300">
                    <td className="p-1.5 font-medium bg-slate-50">Enfants de 0 à 5 ans suivis :</td>
                    <td className="p-1.5 font-bold">{enfants05Ans}</td>
                    <td className="p-1.5 font-medium bg-slate-50">Femmes enceintes suivies :</td>
                    <td className="p-1.5 font-bold">{femmesEnceintes}</td>
                  </tr>
                  <tr className="border-b border-slate-300">
                    <td className="p-1.5 font-medium bg-slate-50">Enfants sous-vaccinés orientés :</td>
                    <td className="p-1.5 font-bold">{enfantsSousVaccinesOrientes}</td>
                    <td className="p-1.5 font-medium bg-slate-50">Cas de Diarrhée (SRO/Zinc) :</td>
                    <td className="p-1.5 font-bold">{casDiarrhee}</td>
                  </tr>
                  <tr className="border-b border-slate-300">
                    <td className="p-1.5 font-medium bg-slate-50">Cas d'IRA (Pneumonie) :</td>
                    <td className="p-1.5 font-bold">{casIra}</td>
                    <td className="p-1.5 font-medium bg-slate-50">Cas de Malnutrition :</td>
                    <td className="p-1.5 font-bold">{casMalnutrition}</td>
                  </tr>
                  <tr className="border-b border-slate-300">
                    <td className="p-1.5 font-medium bg-slate-50">Palu : TDR Positifs :</td>
                    <td className="p-1.5 font-bold text-emerald-800">{casPaluTdrPositif}</td>
                    <td className="p-1.5 font-medium bg-slate-50">Palu : TDR Négatifs :</td>
                    <td className="p-1.5 font-bold">{casPaluTdrNegatif}</td>
                  </tr>
                  <tr>
                    <td className="p-1.5 font-medium bg-slate-50">Suspicion Tuberculose :</td>
                    <td className="p-1.5 font-bold">{casTuberculose}</td>
                    <td className="p-1.5 font-medium bg-slate-50">Suspicion HTA / Diabète :</td>
                    <td className="p-1.5 font-bold">{casHta} / {casDiabete}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* TABLEAU 3 : SURVEILLANCE COMMUNAUTAIRE ONE HEALTH (17 PATHOLOGIES) */}
            <div className="mb-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-1.5 bg-slate-100 p-1.5 rounded">
                3. Surveillance épidémiologique à base communautaire (17 signaux)
              </h3>
              <table className="w-full text-[10px] border border-slate-300">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-left">
                    <th className="p-1 font-bold">Pathologie / Signal</th>
                    <th className="p-1 font-bold text-center">Cas</th>
                    <th className="p-1 font-bold">Pathologie / Signal</th>
                    <th className="p-1 font-bold text-center">Cas</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: Math.ceil(PATHOLOGIES_SURVEILLANCE.length / 2) }).map((_, i) => {
                    const p1 = PATHOLOGIES_SURVEILLANCE[i * 2];
                    const p2 = PATHOLOGIES_SURVEILLANCE[i * 2 + 1];
                    return (
                      <tr key={i} className="border-b border-slate-300">
                        <td className="p-1 font-medium">{p1 ? p1.label : ""}</td>
                        <td className="p-1 text-center font-bold">
                          {p1 ? donneesSurveillance[p1.key] || 0 : ""}
                        </td>
                        <td className="p-1 font-medium">{p2 ? p2.label : ""}</td>
                        <td className="p-1 text-center font-bold">
                          {p2 ? donneesSurveillance[p2.key] || 0 : ""}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* TABLEAU 4 : SANTÉ ANIMALE & RÉFÉRENCES */}
            <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-1.5 bg-slate-100 p-1.5 rounded">
                  4. Santé Animale & Zoonoses
                </h3>
                <table className="w-full text-[10px] border border-slate-300">
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <td className="p-1 bg-slate-50">Chiens recensés / vaccinés :</td>
                      <td className="p-1 font-bold text-right">{santeAnimale.chiens_recenses} / {santeAnimale.chiens_vaccines}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-1 bg-slate-50">Morsures de chiens :</td>
                      <td className="p-1 font-bold text-right">{santeAnimale.morsures_chiens}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-1 bg-slate-50">Chats vaccinés rage :</td>
                      <td className="p-1 font-bold text-right">{santeAnimale.chats_vaccines}</td>
                    </tr>
                    <tr>
                      <td className="p-1 bg-slate-50">Mortalités bétail / troupeaux :</td>
                      <td className="p-1 font-bold text-right">{santeAnimale.mortalites_cheptels}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-1.5 bg-slate-100 p-1.5 rounded">
                  5. Références & Prise en charge
                </h3>
                <table className="w-full text-[10px] border border-slate-300">
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <td className="p-1 bg-slate-50">Cas référés au Centre de Santé (CSC) :</td>
                      <td className="p-1 font-bold text-right">{casReferesCs}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-1 bg-slate-50">Cas référés au GUPS (Affaires Sociales) :</td>
                      <td className="p-1 font-bold text-right">{casReferesGups}</td>
                    </tr>
                    <tr>
                      <td className="p-1 bg-slate-50">Cas pris en charge dans la communauté :</td>
                      <td className="p-1 font-bold text-right">{casPrisEnChargeCommunaute}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* TABLEAU 5 : SYNTHÈSE DES ACTIONS, DIFFICULTÉS & RECOMMANDATIONS */}
            <div className="mb-6 space-y-2 text-[10px]">
              <div className="bg-slate-50 p-2 rounded border border-slate-300">
                <span className="font-bold block uppercase text-slate-800">Autres activités notables :</span>
                {autresActivites.map((a, i) => (
                  <p key={i}>• {a.activite} ({a.participants} participants) {a.observation && `- ${a.observation}`}</p>
                ))}
              </div>
              <div className="bg-slate-50 p-2 rounded border border-slate-300">
                <span className="font-bold block uppercase text-slate-800">Difficultés & Recommandations :</span>
                {difficultes.map((d, i) => (
                  <p key={i}>• Problème : {d.difficulte} {d.solution && `(Solution : ${d.solution})`}</p>
                ))}
                {recommandations.map((r, i) => (
                  <p key={i} className="font-semibold text-slate-900">• Recommandation ({r.cible}) : {r.recommandation}</p>
                ))}
              </div>
            </div>

            {/* SIGNATURE OFFICIELLE UNIQUE DE L'ASCQ */}
            <div className="pt-4 border-t-2 border-slate-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-extrabold uppercase text-slate-900 text-sm">
                  Signature & Engagement de l'ASCQ :
                </p>
                <p className="text-xs text-slate-600">
                  Fait à <strong className="text-slate-900">{currentUser?.commune_nom || "la commune"}</strong>, le <strong className="text-slate-900">{dateValidation ? new Date(dateValidation).toLocaleDateString("fr-FR") : new Date().toLocaleDateString("fr-FR")}</strong>
                </p>
                <p className="text-[11px] text-slate-500 italic max-w-md">
                  « Je soussigné(e), Agent de Santé Communautaire Qualifié (ASCQ), certifie sur l'honneur l'exactitude des informations et chiffres consignés dans le présent rapport. »
                </p>
                <p className="font-black text-slate-900 uppercase text-sm pt-1">
                  {currentUser?.nom_complet || `${currentUser?.prenoms || currentUser?.prenom || ""} ${currentUser?.nom || ""}`.trim() || "ASCQ Bénin"}
                </p>
              </div>

              <div className="shrink-0 sm:text-right">
                {signatureTactile ? (
                  <div className="border border-slate-300 rounded-xl p-2 inline-block bg-white shadow-2xs">
                    <img
                      src={signatureTactile}
                      alt="Signature officielle de l'ASCQ"
                      className="h-20 max-w-[240px] object-contain"
                    />
                  </div>
                ) : (
                  <div className="h-20 w-48 border border-dashed border-slate-300 rounded-xl flex items-center justify-center text-slate-400 text-xs italic bg-slate-50">
                    Signature tactile non enregistrée
                  </div>
                )}
              </div>
            </div>

            {/* PIED DE PAGE OFFICIEL */}
            <div className="w-full text-center pt-4 pb-2 mt-8 border-t border-slate-200 print:border-slate-300">
              <span className="text-xs text-slate-600 font-semibold tracking-wide lowercase">
                ascqbenin@gmail.com
              </span>
            </div>
          </div>
        )}

        {/* COMPILATION COMMUNALE DES RMA (TOUS ARRONDISSEMENTS DE LA COMMUNE) */}
        {compilationRma.length > 0 && (
          <section className="mt-6 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-sm space-y-3 print:hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-900">
                  Compilation Communale • {currentUser?.commune_nom || "Commune"}
                </span>
                <h2 className="text-base font-black text-slate-900 mt-1">
                  Synthèse des RMA de tous les arrondissements ({MOIS_NOMS[mois - 1]} {annee})
                </h2>
              </div>
              <span className="text-xs font-bold text-slate-500">
                {compilationRma.length} arrondissement(s) remonté(s)
              </span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 text-xs">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 text-[11px] text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-2.5">Arrondissement</th>
                    <th className="p-2.5">ASCQ</th>
                    <th className="p-2.5 text-center">RC Actifs</th>
                    <th className="p-2.5 text-center">Ménages visités</th>
                    <th className="p-2.5 text-center">Personnes touchées</th>
                    <th className="p-2.5 text-center">Référés CS</th>
                    <th className="p-2.5 text-center">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {compilationRma.map((r, idx) => (
                    <tr key={r.id || idx} className="hover:bg-slate-50/70">
                      <td className="p-2.5 font-bold text-slate-900">{r.arrondissement_nom}</td>
                      <td className="p-2.5">{r.ascq_nom_complet}</td>
                      <td className="p-2.5 text-center font-bold">{r.rc_actifs ?? 0}</td>
                      <td className="p-2.5 text-center font-bold">{r.menages_visites ?? 0}</td>
                      <td className="p-2.5 text-center font-bold">{r.personnes_touchees_total ?? 0}</td>
                      <td className="p-2.5 text-center font-bold">{r.cas_referes_centre_sante ?? 0}</td>
                      <td className="p-2.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            r.statut === "VALIDE"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {r.statut === "VALIDE" ? "Validé" : "Brouillon"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
