"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { 
  ArrowLeft, 
  FileSpreadsheet, 
  MapPin, 
  Calendar, 
  Send, 
  Check, 
  AlertTriangle, 
  Sparkles, 
  CheckCircle2, 
  RefreshCw,
  Info,
  Printer,
  Download,
  FileText
} from "lucide-react";
import SignatureCanvas from "@/components/SignatureCanvas";
import ModalApercuFidelePdf from "@/components/ModalApercuFidelePdf";
import { getEpidemiologicalWeek, calculerDatesSemaine } from "@/lib/fiches";
import { exporterFicheSurveillanceIndividuelleExcel } from "@/lib/excelExport";

export default function NouveauRapportHebdoPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [preLoading, setPreLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<any>(null);
  const [modalPdfOuvert, setModalPdfOuvert] = useState(false);

  // Profil & géographie
  const [userProfile, setUserProfile] = useState<any>(null);
  const [departements, setDepartements] = useState<any[]>([]);
  const [communes, setCommunes] = useState<any[]>([]);
  const [arrondissements, setArrondissements] = useState<any[]>([]);

  // Semaine épidémiologique courante
  const epidemioNow = getEpidemiologicalWeek();
  const [annee, setAnnee] = useState<number | string>(epidemioNow.annee);
  const [semaine, setSemaine] = useState<number | string>(epidemioNow.semaine);

  const datesSemaine = calculerDatesSemaine(Number(annee) || epidemioNow.annee, Number(semaine) || epidemioNow.semaine);
  const [dateDebut, setDateDebut] = useState(datesSemaine.dateDebut);
  const [dateFin, setDateFin] = useState(datesSemaine.dateFin);

  // Localisation
  const [departementId, setDepartementId] = useState("");
  const [communeId, setCommuneId] = useState("");
  const [arrondissementId, setArrondissementId] = useState("");
  const [villageNom, setVillageNom] = useState("");

  // Synthèse Alertes
  const [alertesDetectees, setAlertesDetectees] = useState<number>(0);
  const [personnesTouchees, setPersonnesTouchees] = useState<number>(0);
  const [personnesDecedees, setPersonnesDecedees] = useState<number>(0);
  const [alertesVerifiees48h, setAlertesVerifiees48h] = useState<number>(0);
  const [alertesAverees, setAlertesAverees] = useState<number>(0);

  // Synthèse Décès
  const [decesMaternels, setDecesMaternels] = useState<number>(0);
  const [decesNeonatals, setDecesNeonatals] = useState<number>(0);
  const [decesInfantiles, setDecesInfantiles] = useState<number>(0);
  const [decesInfantoJuveniles, setDecesInfantoJuveniles] = useState<number>(0);
  const [decesPlus5Ans, setDecesPlus5Ans] = useState<number>(0);

  const [rapportZeroConfirme, setRapportZeroConfirme] = useState(false);
  const [actionsMenees, setActionsMenees] = useState("");
  const [difficultes, setDifficultes] = useState("");
  const [signatureTactile, setSignatureTactile] = useState<string | null>(null);

  // Mise à jour des dates quand la semaine change
  useEffect(() => {
    const d = calculerDatesSemaine(Number(annee) || epidemioNow.annee, Number(semaine) || epidemioNow.semaine);
    setDateDebut(d.dateDebut);
    setDateFin(d.dateFin);
  }, [annee, semaine]);

  useEffect(() => {
    async function init() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { router.push("/connexion"); return; }

        const { data: profil } = await supabase.from("utilisateurs").select("*").eq("id", user.id).single();
        setUserProfile(profil);

        const { data: deps } = await supabase.from("departements").select("id, nom").order("nom");
        setDepartements(deps || []);

        if (profil?.departement_id) {
          setDepartementId(profil.departement_id);
          const { data: coms } = await supabase.from("communes").select("id, nom").eq("departement_id", profil.departement_id).order("nom");
          setCommunes(coms || []);

          if (profil?.commune_id) {
            setCommuneId(profil.commune_id);
            const { data: arrs } = await supabase.from("arrondissements").select("id, nom").eq("commune_id", profil.commune_id).order("nom");
            setArrondissements(arrs || []);

            if (profil?.arrondissement_id) {
              setArrondissementId(profil.arrondissement_id);
              const arrNom = (arrs || []).find((a: any) => a.id === profil.arrondissement_id)?.nom || "";
              setVillageNom(profil.village_nom || profil.village || arrNom || "");
            }
          }
        }
      } catch (err) {
        console.error("Erreur init rapport hebdo:", err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [router]);

  // Comptabilisation directe & automatique des notifications faites par les RC et validées par l'ASCQ
  const calculerDonneesSurveillanceSemaine = async (silencieux: boolean = false) => {
    if (!silencieux) setPreLoading(true);
    setErrorMessage(null);
    try {
      const anneeNum = Number(annee) || new Date().getFullYear();
      const semNum = Number(semaine) || 1;
      const d = calculerDatesSemaine(anneeNum, semNum);
      const deb = d.dateDebut;
      const fin = d.dateFin;
      const ascqId = userProfile?.id;
      const arrId = arrondissementId || userProfile?.arrondissement_id;
      const comId = communeId || userProfile?.commune_id;

      // 1. Récupérer la liste des RC supervisés par cet ASCQ
      let rcIds: string[] = [];
      if (ascqId) {
        try {
          const { data: rcs } = await supabase
            .from("relais_communautaires")
            .select("id, user_id")
            .eq("ascq_id", ascqId);
          if (rcs) {
            rcIds = Array.from(new Set(rcs.flatMap((r: any) => [r.id, r.user_id]).filter(Boolean)));
          }
        } catch {}
      }

      // 2. Charger les alertes, le registre et les décès de la semaine
      const [alrRes, regRes, decRes] = await Promise.all([
        supabase.from("alertes_communautaires").select("*").eq("annee", anneeNum),
        supabase.from("registre_alertes_rumeurs").select("*").eq("annee", anneeNum),
        supabase.from("deces_communautaires").select("*").eq("annee", anneeNum),
      ]);

      const estDansSemaine = (dateStr?: string, itemSem?: number | string) => {
        if (itemSem !== undefined && itemSem !== null && Number(itemSem) === semNum) return true;
        if (!dateStr) return false;
        const cleanD = dateStr.split("T")[0];
        return cleanD >= deb && cleanD <= fin;
      };

      const appartientAuPerimetreAscq = (item: any) => {
        if (!ascqId && !arrId) return true;
        if (ascqId && (item.ascq_superviseur_id === ascqId || item.notificateur_id === ascqId || item.relais_id === ascqId)) return true;
        if (rcIds.length > 0 && (rcIds.includes(item.notificateur_id) || rcIds.includes(item.declare_par_id) || rcIds.includes(item.relais_id))) return true;
        if (arrId && item.arrondissement_id === arrId) return true;
        if (!arrId && comId && item.commune_id === comId) return true;
        return false;
      };

      // A. Alertes communautaires (notifiées par RC ou ASCQ, hors INVALIDE)
      const alertesSemaine = (alrRes.data || []).filter((a: any) =>
        a.statut !== "INVALIDE" &&
        a.resultat_verification !== "NON_AVEREE" &&
        estDansSemaine(a.date_notification || a.date_debut_maladie || a.created_at, a.semaine_epidemio) &&
        appartientAuPerimetreAscq(a)
      );

      // B. Registre des alertes et rumeurs (incluant les lignes locales et validations locales)
      let regAll: any[] = regRes.data || [];
      if (typeof window !== "undefined") {
        try {
          const localRegs: any[] = JSON.parse(localStorage.getItem("ascq_registres_locaux") || "[]");
          const existingIds = new Set(regAll.map((x: any) => x.id));
          localRegs.forEach((lr) => {
            if (lr?.id && !existingIds.has(lr.id)) regAll.push(lr);
          });
          const mapVal: Record<string, any> = JSON.parse(localStorage.getItem("ascq_registres_valides") || "{}");
          regAll = regAll.map((r: any) => {
            const v = mapVal[r.id];
            return v ? { ...r, statut: v.statut_db || v.statut || r.statut, ascq_superviseur_id: v.ascq_superviseur_id || r.ascq_superviseur_id } : r;
          });
        } catch {}
      }

      const registresSemaine = regAll.filter((r: any) =>
        r.statut !== "INVALIDE" &&
        r.statut !== "CLASSEE_SANS_SUITE" &&
        estDansSemaine(r.date_survenue || r.created_at, undefined) &&
        appartientAuPerimetreAscq(r)
      );

      // Séparer dans le registre : les signaux d'alertes (codes 1..9 et 15) vs les décès (codes 10..14)
      const regSignaux = registresSemaine.filter((r: any) => {
        const c = Number(r.type_code) || 1;
        return (c >= 1 && c <= 9) || c === 15;
      });
      const regDeces = registresSemaine.filter((r: any) => {
        const c = Number(r.type_code) || 0;
        return c >= 10 && c <= 14 && !r.deces_lie_id;
      });

      // C. Décès communautaires (notifiés par RC ou ASCQ, hors INVALIDE)
      const decesSemaine = (decRes.data || []).filter((dc: any) =>
        dc.statut !== "INVALIDE" &&
        dc.statut !== "CLOTURE" &&
        estDansSemaine(dc.date_deces || dc.date_notification || dc.created_at, dc.semaine_epidemio) &&
        appartientAuPerimetreAscq(dc)
      );

      // Calcul des compteurs Alertes
      const nbAlertes = alertesSemaine.length + regSignaux.length;
      const nbTouches =
        alertesSemaine.reduce((acc: number, a: any) => acc + (Number(a.nb_personnes_touchees) || 0), 0) +
        regSignaux.reduce((acc: number, r: any) => acc + (Number(r.nb_personnes_touchees) || 0), 0);
      const nbMortsAlertes =
        alertesSemaine.reduce((acc: number, a: any) => acc + (Number(a.nb_personnes_mortes) || 0), 0) +
        regSignaux.reduce((acc: number, r: any) => acc + (Number(r.nb_personnes_decedees) || 0), 0);

      const nbVerifiees48h =
        alertesSemaine.filter((a: any) =>
          a.statut === "VALIDE" ||
          a.resultat_verification === "AVEREE" ||
          (a.delai_detection_notification_heures !== null && Number(a.delai_detection_notification_heures) <= 48)
        ).length +
        regSignaux.filter((r: any) => r.statut === "VALIDE" || r.statut === "TRANSFORMEE_ALERTE").length;

      const nbAverees =
        alertesSemaine.filter((a: any) => a.statut === "VALIDE" || a.resultat_verification === "AVEREE").length +
        regSignaux.filter((r: any) => r.statut === "VALIDE" || r.statut === "TRANSFORMEE_ALERTE").length;

      // Calcul des compteurs Décès (cumulatifs selon la règle officielle : néonatal <= infantile <= infanto-juvénile)
      const nbDecMaternel =
        decesSemaine.filter((dc: any) => Number(dc.type_deces_code) === 1).length +
        regDeces.filter((r: any) => Number(r.type_code) === 13).length;

      const nbDecNeonatal =
        decesSemaine.filter((dc: any) => Number(dc.type_deces_code) === 2).length +
        regDeces.filter((r: any) => Number(r.type_code) === 10).length;

      const nbDecPostNeonatal =
        decesSemaine.filter((dc: any) => Number(dc.type_deces_code) === 3).length +
        regDeces.filter((r: any) => Number(r.type_code) === 11).length;

      const nbDecEnfant1a5 =
        decesSemaine.filter((dc: any) => Number(dc.type_deces_code) === 4).length +
        regDeces.filter((r: any) => Number(r.type_code) === 12).length;

      const nbDecInfantile = nbDecNeonatal + nbDecPostNeonatal;
      const nbDecInfantoJuvenile = nbDecInfantile + nbDecEnfant1a5;

      const nbDecPlus5 =
        decesSemaine.filter((dc: any) => Number(dc.type_deces_code) === 5).length +
        regDeces.filter((r: any) => Number(r.type_code) === 14).length;

      setAlertesDetectees(nbAlertes);
      setPersonnesTouchees(nbTouches);
      setPersonnesDecedees(nbMortsAlertes);
      setAlertesVerifiees48h(Math.max(nbVerifiees48h, nbAverees));
      setAlertesAverees(nbAverees);
      setDecesMaternels(nbDecMaternel);
      setDecesNeonatals(nbDecNeonatal);
      setDecesInfantiles(nbDecInfantile);
      setDecesInfantoJuveniles(nbDecInfantoJuvenile);
      setDecesPlus5Ans(nbDecPlus5);

      if (!actionsMenees.trim() && (!silencieux || nbAlertes > 0 || decesSemaine.length > 0)) {
        const decesTotaux = nbDecMaternel + nbDecInfantoJuvenile + nbDecPlus5;
        const zoneLabel = villageNom.trim() || "l'arrondissement";
        const actionsProposees = [
          `1. Surveillance active communautaire hebdomadaire assurée sur ${zoneLabel} (Semaine ${semNum}).`,
          nbAlertes > 0
            ? `2. Validation et suivi de ${nbAlertes} notification(s) d'alerte/registre des Relais Communautaires (${Math.max(nbVerifiees48h, nbAverees)} vérifiée(s) sous 48h).`
            : `2. Aucune alerte épidémiologique suspecte signalée au cours de la semaine.`,
          nbTouches > 0
            ? `3. Prise en charge, orientation et référence vers le Centre de Santé de ${nbTouches} personne(s) touchée(s).`
            : `3. Poursuite des visites à domicile et dépistages actifs au niveau des ménages.`,
          decesTotaux > 0
            ? `4. Notification et validation de ${decesTotaux} décès communautaire(s) transmis par les RC pour autopsie verbale.`
            : `4. Zéro décès communautaire à signaler pour la présente semaine.`,
          `5. Supervision hebdomadaire des Relais Communautaires et contrôle des registres.`
        ].join("\n");
        setActionsMenees(actionsProposees);
      }
    } catch (err: any) {
      if (!silencieux) {
        alert(err.message || "Erreur lors du calcul du pré-remplissage.");
      }
    } finally {
      if (!silencieux) setPreLoading(false);
    }
  };

  // Déclencher automatiquement le calcul dès le chargement du profil ou changement de semaine
  useEffect(() => {
    if (userProfile?.id) {
      calculerDonneesSurveillanceSemaine(true);
    }
  }, [userProfile?.id, annee, semaine, arrondissementId]);

  const handlePreRemplissage = async () => {
    await calculerDonneesSurveillanceSemaine(false);
  };

  const isRapportZero = alertesDetectees === 0 && personnesTouchees === 0 && decesMaternels === 0 && decesNeonatals === 0 && decesInfantiles === 0 && decesInfantoJuveniles === 0 && decesPlus5Ans === 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      if (!departementId || !communeId || !arrondissementId || !villageNom.trim()) {
        throw new Error("Veuillez renseigner la localisation complète.");
      }
      if (personnesDecedees > personnesTouchees) {
        throw new Error("Les personnes décédées ne peuvent pas dépasser les personnes touchées.");
      }
      if (alertesAverees > alertesVerifiees48h && alertesVerifiees48h > 0) {
        // Warning logic
      }
      if (decesNeonatals > decesInfantiles) {
        throw new Error("Le nombre de décès néonatals (0-28 j) ne peut pas dépasser le nombre de décès infantiles (< 1 an).");
      }
      if (decesInfantiles > decesInfantoJuveniles) {
        throw new Error("Le nombre de décès infantiles (< 1 an) ne peut pas dépasser le nombre de décès infanto-juvéniles (0-5 ans).");
      }
      if (isRapportZero && !rapportZeroConfirme) {
        throw new Error("Toutes les données sont à zéro. Veuillez cocher la confirmation explicite de « Rapport Zéro ».");
      }
      if (!signatureTactile) {
        throw new Error("La signature du rapporteur est requise.");
      }

      const { data, error } = await supabase.rpc("creer_rapport_hebdomadaire", {
        p_annee: Number(annee) || new Date().getFullYear(),
        p_semaine: Number(semaine) || 1,
        p_date_debut: dateDebut,
        p_date_fin: dateFin,
        p_departement_id: departementId,
        p_commune_id: communeId,
        p_arrondissement_id: arrondissementId,
        p_village_nom: villageNom.trim(),
        p_alertes_detectees: alertesDetectees,
        p_personnes_touchees: personnesTouchees,
        p_personnes_decedees: personnesDecedees,
        p_alertes_verifiees_48h: alertesVerifiees48h,
        p_alertes_averees: alertesAverees,
        p_deces_maternels: decesMaternels,
        p_deces_neonatals: decesNeonatals,
        p_deces_infantiles: decesInfantiles,
        p_deces_infanto_juveniles: decesInfantoJuveniles,
        p_deces_plus_5_ans: decesPlus5Ans,
        p_rapport_zero_confirme: rapportZeroConfirme,
        p_actions_menees: actionsMenees.trim() || null,
        p_difficultes: difficultes.trim() || null,
        p_signature_tactile: signatureTactile,
      });

      if (error) throw error;
      setSuccessResult(data);

    } catch (err: any) {
      setErrorMessage(err.message || "Erreur lors de la soumission du rapport hebdomadaire.");
    } finally {
      setSubmitting(false);
    }
  };

  if (successResult) {
    const ficheRapExport = {
      numero: successResult.numero_rapport,
      type: "RAP",
      titre: `Rapport Hebdomadaire Semaine ${semaine} (${annee})`,
      semaine: semaine,
      annee: annee,
      date: dateDebut,
      village: villageNom,
      impact: `${alertesDetectees} alertes • ${decesMaternels + decesNeonatals + decesInfantiles + decesPlus5Ans} décès`,
      notificateur: userProfile?.nom_complet || "Rapporteur ASCQ",
      notificateurTel: userProfile?.telephone || "-",
      statut: "TRANSMIS"
    };

    return (
      <div className="min-h-screen bg-[#f4f7f5] text-slate-800 p-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center animate-bounce">
            <Check className="w-8 h-8 stroke-[3]" />
          </div>

          <div className="space-y-1">
            <span className="text-xs font-mono font-extrabold text-indigo-800 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
              {successResult.numero_rapport}
            </span>
            <h2 className="text-lg font-extrabold text-slate-900 pt-2">
              Rapport Hebdomadaire Transmis !
            </h2>
            <p className="text-xs text-slate-500">
              Le rapport de la Semaine {semaine} ({annee}) a été validé et intégré aux statistiques nationales.
            </p>
          </div>

          {/* BOUTONS D'IMPRESSION & TÉLÉCHARGEMENT DIRECTS */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => setModalPdfOuvert(true)}
              className="w-full py-3 px-4 rounded-2xl bg-[#005c30] hover:bg-[#004724] text-white font-black text-xs shadow-md active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4 text-emerald-300" />
              <span>Télécharger / Imprimer le PDF officiel DDS</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setModalPdfOuvert(true)}
                className="py-2.5 px-3 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold text-xs border border-indigo-200 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Aperçu A4</span>
              </button>

              <button
                type="button"
                onClick={() => exporterFicheSurveillanceIndividuelleExcel(ficheRapExport)}
                className="py-2.5 px-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Export Excel</span>
              </button>
            </div>
          </div>

          {modalPdfOuvert && (
            <ModalApercuFidelePdf
              isOpen={modalPdfOuvert}
              onClose={() => setModalPdfOuvert(false)}
              typeFiche="RAP"
              donnees={{
                numero: successResult.numero_rapport,
                semaine: semaine,
                semaine_num: semaine,
                annee: annee,
                date_debut: dateDebut,
                date_fin: dateFin,
                departement: departements.find(d => d.id === departementId)?.nom || "",
                zone_sanitaire: userProfile?.zone_sanitaire_nom || "",
                commune: communes.find(c => c.id === communeId)?.nom || "",
                arrondissement: arrondissements.find(a => a.id === arrondissementId)?.nom || "",
                village: villageNom,
                alertes_detectees: alertesDetectees,
                personnes_touchees: personnesTouchees,
                personnes_decedees: personnesDecedees,
                alertes_verifiees_48h: alertesVerifiees48h,
                alertes_averees: alertesAverees,
                deces_maternels: decesMaternels,
                deces_neonatals: decesNeonatals,
                deces_infantiles: decesInfantiles,
                deces_infanto_juveniles: decesInfantoJuveniles,
                deces_plus_5_ans: decesPlus5Ans,
                actions_menees: actionsMenees,
                difficultes: difficultes,
                signature_tactile: signatureTactile,
                signature_rapporteur: `${userProfile?.prenoms || ""} ${userProfile?.nom || ""}`.trim() || userProfile?.nom_complet || "",
                signature_nom: `${userProfile?.prenoms || ""} ${userProfile?.nom || ""}`.trim() || userProfile?.nom_complet || ""
              }}
              currentUser={userProfile}
            />
          )}

          <div className="pt-2 flex flex-col gap-2">
            <Link
              href="/fiches/nouvelle"
              className="w-full py-3 rounded-2xl bg-[#005c30] hover:bg-[#004724] text-white text-xs font-extrabold shadow-md active:scale-95 transition-all text-center"
            >
              Ajouter une autre fiche
            </Link>
            <Link
              href="/fiches"
              className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all text-center"
            >
              Retour à la liste des fiches
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-slate-800 antialiased pb-24">
      <header className="bg-[#005c30] text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/fiches/nouvelle" className="flex items-center gap-2 text-white/90 hover:text-white">
            <ArrowLeft className="w-5 h-5" />
            <span className="text-xs font-bold">Retour</span>
          </Link>
          <div className="text-center">
            <h1 className="text-sm font-extrabold">Rapport Hebdomadaire</h1>
            <p className="text-[10px] text-white/80">Semaine {semaine} / {annee} (RAP-)</p>
          </div>
          <div className="w-10"></div>
        </div>
        <div className="h-1 w-full flex">
          <span className="w-1/3 bg-[#008751]"></span>
          <span className="w-1/3 bg-[#FCD116]"></span>
          <span className="w-1/3 bg-[#E8112D]"></span>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-5 space-y-4">
        {errorMessage && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-red-900">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-xs">{errorMessage}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Semaine épidémiologique & Dates */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#005c30]">
                <Calendar className="w-5 h-5" />
                <h2 className="font-extrabold text-sm text-slate-900">Semaine Épidémiologique</h2>
              </div>
              <span className="text-[11px] font-black text-[#005c30] bg-emerald-50 px-2 py-0.5 rounded-lg">
                Norme Lundi
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Année</label>
                <input
                  type="number"
                  value={annee}
                  onChange={(e) => setAnnee(e.target.value === "" ? "" : (parseInt(e.target.value, 10) || ""))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Semaine (1 à 53)</label>
                <input
                  type="number"
                  min={1}
                  max={53}
                  value={semaine}
                  onChange={(e) => setSemaine(e.target.value === "" ? "" : (parseInt(e.target.value, 10) || ""))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                />
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>Période :</span>
              <strong className="text-slate-800">Du lundi {dateDebut} au dimanche {dateFin}</strong>
            </div>
          </div>

          {/* Localisation & Bouton Pré-remplissage */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3.5">
            <h2 className="font-extrabold text-sm text-slate-900">Localisation du rapport</h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Département *</label>
                <select
                  value={departementId}
                  onChange={(e) => setDepartementId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="">Sélectionner</option>
                  {departements.map((d) => <option key={d.id} value={d.id}>{d.nom}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Commune *</label>
                <select
                  value={communeId}
                  onChange={(e) => setCommuneId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="">Sélectionner</option>
                  {communes.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Arrondissement *</label>
                <select
                  value={arrondissementId}
                  onChange={(e) => setArrondissementId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="">Sélectionner</option>
                  {arrondissements.map((a) => <option key={a.id} value={a.id}>{a.nom}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Village / Quartier *</label>
                <input
                  type="text"
                  placeholder="Nom du village"
                  value={villageNom}
                  onChange={(e) => setVillageNom(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                />
              </div>
            </div>

            {/* Bouton Magique : Pré-remplir */}
            <button
              type="button"
              onClick={handlePreRemplissage}
              disabled={preLoading}
              className="w-full py-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-[#005c30] text-xs font-bold border border-emerald-200 flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              {preLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin text-[#005c30]" />
              ) : (
                <Sparkles className="w-4 h-4 text-emerald-600" />
              )}
              <span>Pré-remplir automatiquement depuis les alertes et décès enregistrés</span>
            </button>
          </div>

          {/* Synthèse des Alertes */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3.5">
            <h2 className="font-extrabold text-sm text-slate-900">1. Synthèse des Alertes de la semaine</h2>

            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-center">
                <label className="text-[10px] font-bold text-slate-500 block">Alertes détectées</label>
                <input type="number" min={0} value={alertesDetectees} onChange={(e) => setAlertesDetectees(parseInt(e.target.value)||0)} className="w-full p-1 text-center font-bold text-xs" />
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-center">
                <label className="text-[10px] font-bold text-slate-500 block">Personnes touchées</label>
                <input type="number" min={0} value={personnesTouchees} onChange={(e) => setPersonnesTouchees(parseInt(e.target.value)||0)} className="w-full p-1 text-center font-bold text-xs" />
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-center">
                <label className="text-[10px] font-bold text-slate-500 block">Décès liés</label>
                <input type="number" min={0} value={personnesDecedees} onChange={(e) => setPersonnesDecedees(parseInt(e.target.value)||0)} className="w-full p-1 text-center font-bold text-xs text-red-600" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-center">
                <label className="text-[10px] font-bold text-slate-500 block">Vérifiées en 24-48 h</label>
                <input type="number" min={0} value={alertesVerifiees48h} onChange={(e) => setAlertesVerifiees48h(parseInt(e.target.value)||0)} className="w-full p-1 text-center font-bold text-xs" />
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-center">
                <label className="text-[10px] font-bold text-slate-500 block">Alertes avérées</label>
                <input type="number" min={0} value={alertesAverees} onChange={(e) => setAlertesAverees(parseInt(e.target.value)||0)} className="w-full p-1 text-center font-bold text-xs text-[#005c30]" />
              </div>
            </div>
          </div>

          {/* Synthèse des Décès Communautaires */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3.5">
            <h2 className="font-extrabold text-sm text-slate-900">2. Synthèse des Décès Communautaires</h2>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 bg-pink-50/50 rounded-xl border border-pink-100 flex items-center justify-between">
                <span className="font-bold text-pink-950">Décès maternels</span>
                <input type="number" min={0} value={decesMaternels} onChange={(e) => setDecesMaternels(parseInt(e.target.value)||0)} className="w-14 p-1 text-center font-bold rounded border bg-white" />
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                <span className="font-bold text-slate-700">Néonatals (0-28 j)</span>
                <input type="number" min={0} value={decesNeonatals} onChange={(e) => setDecesNeonatals(parseInt(e.target.value)||0)} className="w-14 p-1 text-center font-bold rounded border bg-white" />
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                <span className="font-bold text-slate-700">Infantiles (&lt; 1 an)</span>
                <input type="number" min={0} value={decesInfantiles} onChange={(e) => setDecesInfantiles(parseInt(e.target.value)||0)} className="w-14 p-1 text-center font-bold rounded border bg-white" />
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                <span className="font-bold text-slate-700">0 à 5 ans</span>
                <input type="number" min={0} value={decesInfantoJuveniles} onChange={(e) => setDecesInfantoJuveniles(parseInt(e.target.value)||0)} className="w-14 p-1 text-center font-bold rounded border bg-white" />
              </div>
            </div>

            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs pt-1">
              <span className="font-bold text-slate-700">Décès ≥ 5 ans (hors maternels)</span>
              <input type="number" min={0} value={decesPlus5Ans} onChange={(e) => setDecesPlus5Ans(parseInt(e.target.value)||0)} className="w-14 p-1 text-center font-bold rounded border bg-white" />
            </div>
          </div>

          {/* Rapport Zéro si tout est à zéro */}
          {isRapportZero && (
            <div className="p-4 bg-amber-50 rounded-3xl border border-amber-200 space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                <Info className="w-4 h-4 text-amber-600" />
                <span>Rapport de surveillance « Zéro » détecté</span>
              </div>
              <label className="flex items-start gap-2 text-xs text-amber-950 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={rapportZeroConfirme}
                  onChange={(e) => setRapportZeroConfirme(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4 mt-0.5"
                />
                <span>Je confirme expressément qu'aucune alerte ni aucun décès communautaire n'a été enregistré cette semaine dans ce village.</span>
              </label>
            </div>
          )}

          {/* 3. Actions menées au cours de la semaine (Section officielle sur lignes pointillées) */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-sm text-slate-900">3. Actions menées au cours de la semaine *</h2>
              <span className="text-[10px] text-[#005c30] font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Lignes pointillées officielles DDS
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Renseignez les activités réalisées (visites à domicile ménages, dépistages TDR, sensibilisations, désinfections, références CS, réunions Relais...). Le texte sera automatiquement posé sur les lignes pointillées du formulaire officiel.
            </p>
            <textarea
              rows={6}
              required
              placeholder="Exemple :
1. Réunion de coordination hebdomadaire tenue avec les Relais Communautaires.
2. Visites à domicile réalisées dans 45 ménages ciblés pour le suivi épidémiologique.
3. Dépistage actif par TDR chez 8 enfants fébriles : 3 cas positifs référés et traités.
4. Sensibilisation collective sur l'hygiène de l'eau et l'assainissement de base..."
              value={actionsMenees}
              onChange={(e) => setActionsMenees(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-[#005c30] leading-relaxed"
            />

            {/* Suggestions d'actions rapides */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-bold text-slate-500">Ajouter rapidement :</span>
              <button
                type="button"
                onClick={() => {
                  const ajout = "- Visites à domicile effectuées dans les ménages pour la surveillance active.";
                  setActionsMenees(prev => prev ? `${prev}\n${ajout}` : ajout);
                }}
                className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                + Visites ménages
              </button>
              <button
                type="button"
                onClick={() => {
                  const ajout = "- Dépistages et orientations des cas fébriles vers le centre de santé.";
                  setActionsMenees(prev => prev ? `${prev}\n${ajout}` : ajout);
                }}
                className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                + Dépistages / Réf. CS
              </button>
              <button
                type="button"
                onClick={() => {
                  const ajout = "- Réunion de coordination hebdomadaire et collecte des registres des Relais.";
                  setActionsMenees(prev => prev ? `${prev}\n${ajout}` : ajout);
                }}
                className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                + Réunion Relais
              </button>
              <button
                type="button"
                onClick={() => {
                  const ajout = "- Sensibilisation communautaire sur l'hygiène de l'eau, le lavage des mains et l'assainissement.";
                  setActionsMenees(prev => prev ? `${prev}\n${ajout}` : ajout);
                }}
                className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                + Sensibilisation
              </button>
            </div>
          </div>

          {/* 4. Difficultés rencontrées et besoins (Facultatif) */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-2">
            <h2 className="font-extrabold text-sm text-slate-900">4. Difficultés rencontrées et besoins (optionnel)</h2>
            <textarea
              rows={2}
              placeholder="Ex: Pénurie temporaire d'Aquatabs, voies d'accès inondées..."
              value={difficultes}
              onChange={(e) => setDifficultes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium"
            />
          </div>

          {/* Signature */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3">
            <h2 className="font-extrabold text-sm text-slate-900">Signature officielle du rapporteur (ASCQ)</h2>
            <SignatureCanvas onSignatureChange={(sig) => setSignatureTactile(sig)} />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-2xl bg-[#005c30] hover:bg-[#004724] text-white text-xs font-extrabold shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            {submitting ? "Transmission en cours..." : (
              <>
                <Send className="w-4 h-4" />
                <span>Soumettre le rapport hebdomadaire officiel</span>
              </>
            )}
          </button>

        </form>
      </main>
    </div>
  );
}
