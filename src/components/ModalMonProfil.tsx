"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  User,
  Camera,
  Trash2,
  ShieldCheck,
  Phone,
  MapPin,
  Building2,
  Lock,
  Unlock,
  Edit3,
  MessageSquareText,
  KeyRound,
  Info,
  LogOut,
  X,
  Check,
  RefreshCw,
  ShieldAlert
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import BeninPhoneAction from "@/components/BeninPhoneAction";
import BoutonVerifierMiseAJour from "@/components/BoutonVerifierMiseAJour";
import { SHARED_DEVICE_KEY } from "@/components/ModalModuleDeconnexion";
import { obtenirNomEtRoleCourt } from "@/lib/navigation-registry";
import { saveCachedMonEspace, getCachedMonEspace, getCachedUserSession, saveCachedUserSession } from "@/lib/offline-sync";

interface ModalMonProfilProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile?: any;
  onOpenDeconnexion?: () => void;
  onOpenLogout?: () => void;
  onProfileUpdated?: (updated: any) => void;
}

export default function ModalMonProfil({
  isOpen,
  onClose,
  userProfile,
  onOpenDeconnexion,
  onOpenLogout,
  onProfileUpdated
}: ModalMonProfilProps) {
  const [profilComplet, setProfilComplet] = useState<any>(userProfile || null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(userProfile?.photo_url || null);
  const [photoLoading, setPhotoLoading] = useState<boolean>(false);

  // Changement de mot de passe
  const [afficherMdp, setAfficherMdp] = useState<boolean>(false);
  const [nouveauMdp, setNouveauMdp] = useState<string>("");
  const [confirmerMdp, setConfirmerMdp] = useState<string>("");
  const [mdpLoading, setMdpLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<{ texte: string; erreur: boolean } | null>(null);

  // Option Appareil partagé
  const [appareilPartage, setAppareilPartage] = useState<boolean>(false);

  // Édition déverrouillée des informations personnelles & zone d'intervention
  const [editionZoneOuverte, setEditionZoneOuverte] = useState<boolean>(false);
  const [savingProfil, setSavingProfil] = useState<boolean>(false);
  const [editNom, setEditNom] = useState<string>("");
  const [editPrenoms, setEditPrenoms] = useState<string>("");
  const [editTelephone, setEditTelephone] = useState<string>("");
  const [editDepartementId, setEditDepartementId] = useState<string>("");
  const [editCommuneId, setEditCommuneId] = useState<string>("");
  const [editArrondissementId, setEditArrondissementId] = useState<string>("");
  const [editZoneSanitaire, setEditZoneSanitaire] = useState<string>("");
  const [editStructure, setEditStructure] = useState<string>("");

  const [listeDepartements, setListeDepartements] = useState<any[]>([]);
  const [listeCommunes, setListeCommunes] = useState<any[]>([]);
  const [listeArrondissements, setListeArrondissements] = useState<any[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const cached = getCachedMonEspace();
    const merged = { ...(cached || {}), ...(userProfile || {}) };
    setProfilComplet(merged);
    setPhotoUrl(merged?.photo_url || null);
    if (typeof window !== "undefined") {
      setAppareilPartage(localStorage.getItem(SHARED_DEVICE_KEY) === "true");
    }
    setMessage(null);
    setEditionZoneOuverte(false);
    setEditNom(merged?.nom || "");
    setEditPrenoms(merged?.prenoms || merged?.prenom || "");
    setEditTelephone(merged?.telephone || "");
    setEditDepartementId(merged?.departement_id ? String(merged.departement_id) : "");
    setEditCommuneId(merged?.commune_id ? String(merged.commune_id) : "");
    setEditArrondissementId(merged?.arrondissement_id ? String(merged.arrondissement_id) : "");
    setEditZoneSanitaire(merged?.zone_sanitaire_nom || merged?.zone_sanitaire || "");
    setEditStructure(merged?.structure_sante_nom || merged?.structure_sante || "");

    // Enrichir avec les noms territoriaux et référentiels
    const chargerTerritoire = async () => {
      if (!navigator.onLine) return;
      try {
        const { data: deps } = await supabase.from("departements").select("id, nom").order("nom");
        if (deps) setListeDepartements(deps);
      } catch {}
      if (!merged?.id) return;
      try {
        const { data: rpcData } = await supabase.rpc("obtenir_mon_espace");
        if (rpcData && rpcData.nom) {
          setProfilComplet((prev: any) => ({ ...prev, ...rpcData }));
          setEditNom(rpcData.nom || merged?.nom || "");
          setEditPrenoms(rpcData.prenoms || rpcData.prenom || merged?.prenoms || "");
          setEditTelephone(rpcData.telephone || merged?.telephone || "");
          if (rpcData.departement_id) setEditDepartementId(String(rpcData.departement_id));
          if (rpcData.commune_id) setEditCommuneId(String(rpcData.commune_id));
          if (rpcData.arrondissement_id) setEditArrondissementId(String(rpcData.arrondissement_id));
          if (rpcData.zone_sanitaire_nom || rpcData.zone_sanitaire) {
            setEditZoneSanitaire(rpcData.zone_sanitaire_nom || rpcData.zone_sanitaire);
          }
          if (rpcData.structure_sante_nom || rpcData.structure_sante) {
            setEditStructure(rpcData.structure_sante_nom || rpcData.structure_sante);
          }
          if (rpcData.photo_url) setPhotoUrl(rpcData.photo_url);
          saveCachedMonEspace(rpcData);
        }
      } catch {}
    };
    chargerTerritoire();
  }, [isOpen, userProfile]);

  useEffect(() => {
    if (!editionZoneOuverte || !editDepartementId || !navigator.onLine) return;
    supabase
      .from("communes")
      .select("id, nom")
      .eq("departement_id", editDepartementId)
      .order("nom")
      .then(({ data }) => {
        if (data) setListeCommunes(data);
      });
  }, [editionZoneOuverte, editDepartementId]);

  useEffect(() => {
    if (!editionZoneOuverte || !editCommuneId || !navigator.onLine) return;
    supabase
      .from("arrondissements")
      .select("id, nom")
      .eq("commune_id", editCommuneId)
      .order("nom")
      .then(({ data }) => {
        if (data) setListeArrondissements(data);
      });
  }, [editionZoneOuverte, editCommuneId]);

  if (!isOpen) return null;

  const { nomCourt, roleCourt } = obtenirNomEtRoleCourt(profilComplet);
  const nomComplet = `${profilComplet?.prenoms || profilComplet?.prenom || ""} ${profilComplet?.nom || ""}`.trim() || nomCourt;
  const telephone = profilComplet?.telephone || "0169031463";

  const departement = profilComplet?.departement_nom || profilComplet?.departement || "Zou";
  const zoneSanitaire = profilComplet?.zone_sanitaire_nom || profilComplet?.zone_sanitaire || "Covè-Zagnanado-Ouinhi (COZO)";
  const commune = profilComplet?.commune_nom || profilComplet?.commune || "Ouinhi";
  const arrondissement = profilComplet?.arrondissement_nom || profilComplet?.arrondissement || "Tohouès";
  const structure = profilComplet?.structure_sante_nom || profilComplet?.structure_sante || `CS ${arrondissement}`;

  const handleChangerPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoLoading(true);
    setMessage(null);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = reader.result as string;
        setPhotoUrl(dataUrl);
        if (profilComplet?.id && navigator.onLine) {
          try {
            await supabase.from("utilisateurs").update({ photo_url: dataUrl }).eq("id", profilComplet.id);
          } catch {}
        }
        const nextProf = { ...profilComplet, photo_url: dataUrl };
        setProfilComplet(nextProf);
        saveCachedMonEspace(nextProf);
        if (onProfileUpdated) onProfileUpdated(nextProf);
        setMessage({ texte: "Photo de profil mise à jour avec succès.", erreur: false });
        setPhotoLoading(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setPhotoLoading(false);
    }
  };

  const handleRetirerPhoto = async () => {
    setPhotoLoading(true);
    try {
      setPhotoUrl(null);
      if (profilComplet?.id && navigator.onLine) {
        try {
          await supabase.from("utilisateurs").update({ photo_url: null }).eq("id", profilComplet.id);
        } catch {}
      }
      const nextProf = { ...profilComplet, photo_url: null };
      setProfilComplet(nextProf);
      saveCachedMonEspace(nextProf);
      if (onProfileUpdated) onProfileUpdated(nextProf);
      setMessage({ texte: "Photo de profil retirée.", erreur: false });
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleChangerMotDePasse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nouveauMdp.length < 6) {
      setMessage({ texte: "Le nouveau mot de passe doit contenir au moins 6 caractères.", erreur: true });
      return;
    }
    if (nouveauMdp !== confirmerMdp) {
      setMessage({ texte: "Les deux mots de passe ne correspondent pas.", erreur: true });
      return;
    }
    setMdpLoading(true);
    setMessage(null);
    try {
      const { error } = await supabase.auth.updateUser({ password: nouveauMdp });
      if (error) throw error;
      setNouveauMdp("");
      setConfirmerMdp("");
      setAfficherMdp(false);
      setMessage({ texte: "Votre mot de passe a été modifié avec succès.", erreur: false });
    } catch (err: any) {
      setMessage({ texte: err?.message || "Impossible de modifier le mot de passe actuellement.", erreur: true });
    } finally {
      setMdpLoading(false);
    }
  };

  const toggleAppareilPartage = (checked: boolean) => {
    setAppareilPartage(checked);
    if (typeof window !== "undefined") {
      localStorage.setItem(SHARED_DEVICE_KEY, String(checked));
    }
  };

  const handleEnregistrerInfosProfil = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfil(true);
    setMessage(null);
    try {
      const depObj = listeDepartements.find((d) => String(d.id) === String(editDepartementId));
      const comObj = listeCommunes.find((c) => String(c.id) === String(editCommuneId));
      const arrObj = listeArrondissements.find((a) => String(a.id) === String(editArrondissementId));

      const depNom = depObj?.nom || profilComplet?.departement_nom || profilComplet?.departement || "";
      const comNom = comObj?.nom || profilComplet?.commune_nom || profilComplet?.commune || "";
      const arrNom = arrObj?.nom || profilComplet?.arrondissement_nom || profilComplet?.arrondissement || "";

      const payloadDb: Record<string, any> = {
        nom: editNom.trim(),
        prenoms: editPrenoms.trim(),
        telephone: editTelephone.trim(),
      };
      if (editDepartementId) payloadDb.departement_id = editDepartementId;
      if (editCommuneId) payloadDb.commune_id = editCommuneId;
      if (editArrondissementId) payloadDb.arrondissement_id = editArrondissementId;

      if (profilComplet?.id && navigator.onLine) {
        const { error: updErr } = await supabase
          .from("utilisateurs")
          .update(payloadDb)
          .eq("id", profilComplet.id);
        if (updErr) {
          throw updErr;
        }
      }

      const nextProf = {
        ...profilComplet,
        ...payloadDb,
        nom_complet: `${editPrenoms.trim()} ${editNom.trim()}`.trim(),
        departement_nom: depNom,
        departement: depNom,
        commune_nom: comNom,
        commune: comNom,
        arrondissement_nom: arrNom,
        arrondissement: arrNom,
        zone_sanitaire_nom: editZoneSanitaire.trim() || zoneSanitaire,
        zone_sanitaire: editZoneSanitaire.trim() || zoneSanitaire,
        structure_sante_nom: editStructure.trim() || structure,
        structure_sante: editStructure.trim() || structure,
      };

      setProfilComplet(nextProf);
      saveCachedMonEspace(nextProf);
      const cachedSess = getCachedUserSession();
      if (cachedSess?.user) {
        saveCachedUserSession(cachedSess.user, nextProf);
      }
      if (onProfileUpdated) onProfileUpdated(nextProf);
      setEditionZoneOuverte(false);
      setMessage({ texte: "Vos informations et votre zone d'intervention ont été mises à jour.", erreur: false });
    } catch (err: any) {
      setMessage({
        texte: err?.message || "Impossible d'enregistrer les modifications actuellement.",
        erreur: true,
      });
    } finally {
      setSavingProfil(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 border border-slate-200 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barre de titre */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#005c30]" />
            <h2 className="text-base font-black text-slate-900">Mon profil</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Fermer Mon profil"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Photo (changer, retirer), Nom, Badge "Compte validé", Poste */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative w-20 h-20 rounded-full bg-white border-2 border-[#008751] shadow-sm overflow-hidden flex items-center justify-center shrink-0">
            {photoUrl ? (
              <img src={photoUrl} alt={nomComplet} className="w-full h-full object-cover" />
            ) : (
              <Image src="/logo-asc.png" alt="SantéCom Bénin" width={64} height={64} className="object-contain" />
            )}
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <h3 className="text-base font-black text-slate-900">{nomComplet}</h3>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#005c30] text-[11px] font-black border border-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Compte validé</span>
              </span>
            </div>

            <p className="text-xs font-bold text-slate-600">
              Poste : <span className="text-slate-900">{roleCourt}</span>
            </p>

            <div className="flex items-center justify-center sm:justify-start gap-2 pt-1 flex-wrap">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#005c30] hover:bg-[#004724] text-white font-bold text-xs cursor-pointer transition-all min-h-[38px]">
                <Camera className="w-3.5 h-3.5" />
                <span>{photoLoading ? "Chargement..." : "Changer la photo"}</span>
                <input type="file" accept="image/*" onChange={handleChangerPhoto} className="hidden" />
              </label>

              {photoUrl && (
                <button
                  type="button"
                  onClick={handleRetirerPhoto}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs transition-all min-h-[38px]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Retirer</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Message de notification */}
        {message && (
          <div className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
            message.erreur ? "bg-red-50 text-red-800 border-red-200" : "bg-emerald-50 text-emerald-900 border-emerald-200"
          }`}>
            <Check className="w-4 h-4 shrink-0" />
            <span>{message.texte}</span>
          </div>
        )}

        {/* 2. Téléphone avec boutons Appel et WhatsApp */}
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#005c30] flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Téléphone professionnel</span>
              <span className="font-mono font-black text-xs text-slate-900">{telephone}</span>
            </div>
          </div>
          <BeninPhoneAction telephone={telephone} variant="button-group" />
        </div>

        {/* 3. Zone d'intervention et affectation (Déverrouillée pour mise à jour directe par l'ASCQ) */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-black text-slate-900 flex items-center gap-1.5">
              <Unlock className="w-4 h-4 text-emerald-600" />
              <span>Zone d&apos;intervention &amp; Informations ASCQ</span>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditionZoneOuverte((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-white bg-[#005c30] hover:bg-[#004724] px-2.5 py-1 rounded-lg transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{editionZoneOuverte ? "Annuler" : "Mettre à jour"}</span>
              </button>
              <Link
                href="/espace-ascq/requetes"
                onClick={onClose}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#005c30] hover:underline bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200"
              >
                <MessageSquareText className="w-3.5 h-3.5" />
                <span>Requête</span>
              </Link>
            </div>
          </div>

          {editionZoneOuverte ? (
            <form onSubmit={handleEnregistrerInfosProfil} className="space-y-2.5 pt-2 border-t border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Nom *</label>
                  <input
                    type="text"
                    value={editNom}
                    onChange={(e) => setEditNom(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Prénoms *</label>
                  <input
                    type="text"
                    value={editPrenoms}
                    onChange={(e) => setEditPrenoms(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Téléphone professionnel *</label>
                  <input
                    type="tel"
                    value={editTelephone}
                    onChange={(e) => setEditTelephone(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Département</label>
                  <select
                    value={editDepartementId}
                    onChange={(e) => {
                      setEditDepartementId(e.target.value);
                      setEditCommuneId("");
                      setEditArrondissementId("");
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900"
                  >
                    <option value="">-- Sélectionner --</option>
                    {listeDepartements.map((d) => (
                      <option key={d.id} value={d.id}>{d.nom}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Commune</label>
                  <select
                    value={editCommuneId}
                    onChange={(e) => {
                      setEditCommuneId(e.target.value);
                      setEditArrondissementId("");
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900"
                  >
                    <option value="">-- Sélectionner --</option>
                    {listeCommunes.map((c) => (
                      <option key={c.id} value={c.id}>{c.nom}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Arrondissement</label>
                  <select
                    value={editArrondissementId}
                    onChange={(e) => setEditArrondissementId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900"
                  >
                    <option value="">-- Sélectionner --</option>
                    {listeArrondissements.map((a) => (
                      <option key={a.id} value={a.id}>{a.nom}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Zone sanitaire</label>
                  <input
                    type="text"
                    value={editZoneSanitaire}
                    onChange={(e) => setEditZoneSanitaire(e.target.value)}
                    placeholder="Ex: Covè-Zagnanado-Ouinhi"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Structure de référence</label>
                  <input
                    type="text"
                    value={editStructure}
                    onChange={(e) => setEditStructure(e.target.value)}
                    placeholder="Ex: CS Tohouès"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingProfil}
                className="w-full min-h-[42px] py-2 rounded-xl bg-[#005c30] hover:bg-[#004724] text-white font-black text-xs flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {savingProfil ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>{savingProfil ? "Enregistrement..." : "Enregistrer mes informations"}</span>
              </button>
            </form>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-bold block">Département</span>
                <strong className="font-extrabold text-slate-900">{departement}</strong>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-bold block">Zone sanitaire</span>
                <strong className="font-extrabold text-slate-900 truncate block">{zoneSanitaire}</strong>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-bold block">Commune</span>
                <strong className="font-extrabold text-slate-900">{commune}</strong>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                <span className="text-[10px] text-slate-500 font-bold block">Arrondissement</span>
                <strong className="font-extrabold text-slate-900">{arrondissement}</strong>
              </div>
              <div className="col-span-2 p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#005c30] shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block">Structure de référence</span>
                  <strong className="font-extrabold text-slate-900">{structure}</strong>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. Changer le mot de passe */}
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-slate-900 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#005c30]" />
              <span>Sécurité & Mot de passe</span>
            </span>
            <button
              type="button"
              onClick={() => setAfficherMdp(!afficherMdp)}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all"
            >
              {afficherMdp ? "Fermer" : "Changer le mot de passe"}
            </button>
          </div>

          {afficherMdp && (
            <form onSubmit={handleChangerMotDePasse} className="space-y-2.5 pt-2 border-t border-slate-100">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nouveau mot de passe *</label>
                <input
                  type="password"
                  value={nouveauMdp}
                  onChange={(e) => setNouveauMdp(e.target.value)}
                  placeholder="Minimum 6 caractères"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Confirmer le mot de passe *</label>
                <input
                  type="password"
                  value={confirmerMdp}
                  onChange={(e) => setConfirmerMdp(e.target.value)}
                  placeholder="Retapez le mot de passe"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={mdpLoading}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#005c30] hover:bg-[#004724] text-white font-black text-xs flex items-center justify-center gap-2"
              >
                {mdpLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>Enregistrer le nouveau mot de passe</span>
              </button>
            </form>
          )}
        </div>

        {/* 5. Option "Appareil partagé" */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Appareil partagé</span>
              </span>
              <span className="text-[11px] text-slate-500 block">
                Purge toutes les données locales à la déconnexion
              </span>
            </div>
            <input
              type="checkbox"
              checked={appareilPartage}
              onChange={(e) => toggleAppareilPartage(e.target.checked)}
              className="w-5 h-5 accent-[#005c30] rounded cursor-pointer"
            />
          </label>
        </div>

        {/* 6. À propos (Version déplacée depuis le bandeau d'en-tête) */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 flex-wrap text-xs">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#005c30]" />
            <div>
              <span className="font-black text-slate-900 block">À propos — SantéCom Bénin</span>
              <span className="text-[11px] text-slate-500 font-mono">Version officielle v2.7.0 • Phase Pilote Zou</span>
            </div>
          </div>
          <BoutonVerifierMiseAJour variant="card" />
        </div>

        {/* 7. Bouton Déconnexion */}
        <button
          type="button"
          onClick={() => {
            onClose();
            if (onOpenDeconnexion) onOpenDeconnexion();
            if (onOpenLogout) onOpenLogout();
          }}
          className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-black text-xs transition-all flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          <span>Se déconnecter de SantéCom Bénin</span>
        </button>
      </div>
    </div>
  );
}
