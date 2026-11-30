"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogIn, UserPlus, UserCheck, ArrowRight, ShieldCheck, ChevronDown } from "lucide-react";
import { getCachedUserSession } from "@/lib/offline-sync";
import { estCadreNonAscq } from "@/lib/cadre-roles";
import { supabase } from "@/lib/supabase";

export default function HomeAuthButtons() {
  const [sessionUser, setSessionUser] = useState<any | null>(null);
  const [targetUrl, setTargetUrl] = useState<string>("/espace-ascq");
  const [menuOuvert, setMenuOuvert] = useState<boolean>(false);

  useEffect(() => {
    const { profile } = getCachedUserSession();
    if (profile && profile.statut_compte === "VALIDE") {
      setSessionUser(profile);
      determinerEspace(profile);
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        supabase.rpc("obtenir_mon_profil").then(({ data }) => {
          if (data && data.length > 0 && data[0].statut_compte === "VALIDE") {
            setSessionUser(data[0]);
            determinerEspace(data[0]);
          }
        });
      }
    });
  }, []);

  const determinerEspace = (userProfile: any) => {
    const cleanTel = (userProfile.telephone || "").replace(/\D/g, "");
    if (cleanTel.includes("69031463")) {
      setTargetUrl("/espace-ascq");
      return;
    }
    if (estCadreNonAscq(userProfile)) {
      setTargetUrl("/perimetre");
      return;
    }
    if (userProfile.role_technique === "SUPER_ADMIN" || userProfile.role_technique === "ADMINISTRATEUR") {
      setTargetUrl("/admin");
      return;
    }
    if (userProfile.poste === "RC") {
      setTargetUrl("/espace-rc");
      return;
    }
    setTargetUrl("/espace-ascq");
  };

  return (
    <section className="pt-1 w-full max-w-md mx-auto space-y-2.5">
      <button
        type="button"
        onClick={() => setMenuOuvert((v) => !v)}
        aria-expanded={menuOuvert}
        className="w-full py-3 px-5 rounded-2xl font-extrabold text-xs sm:text-sm text-center text-white bg-[#0e7f47] hover:bg-[#0b6d3c] shadow-sm transition-all active:scale-[0.99] flex items-center justify-center gap-2"
      >
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>Portail professionnel</span>
        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${menuOuvert ? "rotate-180" : ""}`} />
      </button>

      {menuOuvert && (
        <div className="bg-white rounded-2xl p-3 border border-emerald-200 shadow-md space-y-2 animate-in fade-in duration-150">
          {sessionUser && (
            <Link
              href={targetUrl}
              className="w-full py-2.5 px-4 rounded-xl font-bold text-xs text-white bg-[#005c30] hover:bg-[#004724] flex items-center justify-center gap-2 transition-colors"
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>Continuer vers mon espace ({sessionUser.poste || "Agent"})</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/connexion?action=login"
              className="py-2.5 px-3 rounded-xl font-bold text-xs text-center text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-all flex items-center justify-center gap-1.5"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Connexion</span>
            </Link>

            <Link
              href="/inscription"
              className="py-2.5 px-3 rounded-xl font-bold text-xs text-center text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-300 shadow-xs transition-all flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#0e7f47]" />
              <span>Inscription</span>
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
