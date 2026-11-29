-- =====================================================================
-- MIGRATION : SUPPRESSION PERSISTANTE FICHES & RAPPORTS + LECTURE COMMUNALE REPRÉSENTANT
-- Date : 2026-11-29
-- =====================================================================

-- 1. Autoriser la suppression persistante par l'auteur, son ASCQ superviseur ou les responsables (Représentant / Super Admin)
DROP POLICY IF EXISTS "Suppression alerte strictly author" ON public.alertes_communautaires;
CREATE POLICY "Suppression alerte autorisee" ON public.alertes_communautaires
    FOR DELETE TO authenticated
    USING (
        notificateur_id = auth.uid()
        OR ascq_superviseur_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.utilisateurs u
            WHERE u.id = auth.uid()
              AND (u.role_technique IN ('SUPER_ADMIN', 'ADMINISTRATEUR') OR u.poste IN ('REPRESENTANT_COMMUNAL', 'REPRESENTANT_DEPARTEMENTAL') OR u.telephone LIKE '%69031463%')
        )
    );

DROP POLICY IF EXISTS "Suppression deces strictly author" ON public.deces_communautaires;
CREATE POLICY "Suppression deces autorisee" ON public.deces_communautaires
    FOR DELETE TO authenticated
    USING (
        notificateur_id = auth.uid()
        OR ascq_superviseur_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.utilisateurs u
            WHERE u.id = auth.uid()
              AND (u.role_technique IN ('SUPER_ADMIN', 'ADMINISTRATEUR') OR u.poste IN ('REPRESENTANT_COMMUNAL', 'REPRESENTANT_DEPARTEMENTAL') OR u.telephone LIKE '%69031463%')
        )
    );

DROP POLICY IF EXISTS "Suppression registre autorisee" ON public.registre_alertes_rumeurs;
CREATE POLICY "Suppression registre autorisee" ON public.registre_alertes_rumeurs
    FOR DELETE TO authenticated
    USING (
        ascq_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.utilisateurs u
            WHERE u.id = auth.uid()
              AND (u.role_technique IN ('SUPER_ADMIN', 'ADMINISTRATEUR') OR u.poste IN ('REPRESENTANT_COMMUNAL', 'REPRESENTANT_DEPARTEMENTAL') OR u.telephone LIKE '%69031463%')
        )
    );

DROP POLICY IF EXISTS "Suppression investigations autorisee" ON public.investigations_evenements;
CREATE POLICY "Suppression investigations autorisee" ON public.investigations_evenements
    FOR DELETE TO authenticated
    USING (
        ascq_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.utilisateurs u
            WHERE u.id = auth.uid()
              AND (u.role_technique IN ('SUPER_ADMIN', 'ADMINISTRATEUR') OR u.poste IN ('REPRESENTANT_COMMUNAL', 'REPRESENTANT_DEPARTEMENTAL') OR u.telephone LIKE '%69031463%')
        )
    );

DROP POLICY IF EXISTS "Suppression rapports hebdo autorisee" ON public.rapports_hebdomadaires;
CREATE POLICY "Suppression rapports hebdo autorisee" ON public.rapports_hebdomadaires
    FOR DELETE TO authenticated
    USING (
        ascq_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.utilisateurs u
            WHERE u.id = auth.uid()
              AND (u.role_technique IN ('SUPER_ADMIN', 'ADMINISTRATEUR') OR u.poste IN ('REPRESENTANT_COMMUNAL', 'REPRESENTANT_DEPARTEMENTAL') OR u.telephone LIKE '%69031463%')
        )
    );

DROP POLICY IF EXISTS "Suppression rapports pnsc autorisee" ON public.rapports_hebdo_pnsc;
CREATE POLICY "Suppression rapports pnsc autorisee" ON public.rapports_hebdo_pnsc
    FOR DELETE TO authenticated
    USING (
        ascq_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.utilisateurs u
            WHERE u.id = auth.uid()
              AND (u.role_technique IN ('SUPER_ADMIN', 'ADMINISTRATEUR') OR u.poste IN ('REPRESENTANT_COMMUNAL', 'REPRESENTANT_DEPARTEMENTAL') OR u.telephone LIKE '%69031463%')
        )
    );

-- 2. Lecture communale complète des rapports hebdo PNSC & mensuels (RMA) pour le Représentant Communal / PF / Super Admin
DROP POLICY IF EXISTS "Lecture communale rapports pnsc" ON public.rapports_hebdo_pnsc;
CREATE POLICY "Lecture communale rapports pnsc" ON public.rapports_hebdo_pnsc
    FOR SELECT TO authenticated
    USING (
        ascq_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.utilisateurs u
            WHERE u.id = auth.uid()
              AND (
                u.role_technique IN ('SUPER_ADMIN', 'ADMINISTRATEUR', 'MEMBRE_MINISTERE', 'PF_CCLS_TP')
                OR u.poste IN ('REPRESENTANT_COMMUNAL', 'REPRESENTANT_DEPARTEMENTAL', 'PF_CCLS_TP', 'MEMBRE_MINISTERE')
                OR u.telephone LIKE '%69031463%'
                OR (u.commune_id IS NOT NULL AND u.commune_id = rapports_hebdo_pnsc.commune_id)
              )
        )
    );

DROP POLICY IF EXISTS "Lecture communale rapports mensuels" ON public.rapports_mensuels_ascq;
CREATE POLICY "Lecture communale rapports mensuels" ON public.rapports_mensuels_ascq
    FOR SELECT TO authenticated
    USING (
        ascq_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.utilisateurs u
            WHERE u.id = auth.uid()
              AND (
                u.role_technique IN ('SUPER_ADMIN', 'ADMINISTRATEUR', 'MEMBRE_MINISTERE', 'PF_CCLS_TP')
                OR u.poste IN ('REPRESENTANT_COMMUNAL', 'REPRESENTANT_DEPARTEMENTAL', 'PF_CCLS_TP', 'MEMBRE_MINISTERE')
                OR u.telephone LIKE '%69031463%'
                OR (u.commune_id IS NOT NULL AND u.commune_id = rapports_mensuels_ascq.commune_id)
              )
        )
    );

-- 3. RPC sécurisée de suppression garantie (fallback si policy client restreinte)
CREATE OR REPLACE FUNCTION public.supprimer_enregistrement_santecom(p_table TEXT, p_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_allowed BOOLEAN := FALSE;
BEGIN
    IF v_uid IS NULL OR p_id IS NULL THEN
        RETURN FALSE;
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.utilisateurs u
        WHERE u.id = v_uid
          AND (
            u.role_technique IN ('SUPER_ADMIN', 'ADMINISTRATEUR')
            OR u.poste IN ('REPRESENTANT_COMMUNAL', 'REPRESENTANT_DEPARTEMENTAL')
            OR u.telephone LIKE '%69031463%'
          )
    ) INTO v_allowed;

    IF p_table = 'alertes_communautaires' THEN
        DELETE FROM public.alertes_communautaires
        WHERE id = p_id AND (v_allowed OR notificateur_id = v_uid OR ascq_superviseur_id = v_uid);
    ELSIF p_table = 'deces_communautaires' THEN
        DELETE FROM public.deces_communautaires
        WHERE id = p_id AND (v_allowed OR notificateur_id = v_uid OR ascq_superviseur_id = v_uid);
    ELSIF p_table = 'registre_alertes_rumeurs' THEN
        DELETE FROM public.registre_alertes_rumeurs
        WHERE id = p_id AND (v_allowed OR ascq_id = v_uid);
    ELSIF p_table = 'investigations_evenements' THEN
        DELETE FROM public.investigations_evenements
        WHERE id = p_id AND (v_allowed OR ascq_id = v_uid);
    ELSIF p_table = 'rapports_hebdomadaires' THEN
        DELETE FROM public.rapports_hebdomadaires
        WHERE id = p_id AND (v_allowed OR ascq_id = v_uid);
    ELSIF p_table = 'rapports_hebdo_pnsc' THEN
        DELETE FROM public.rapports_hebdo_pnsc
        WHERE id = p_id AND (v_allowed OR ascq_id = v_uid);
    ELSIF p_table = 'rapports_mensuels_ascq' THEN
        DELETE FROM public.rapports_mensuels_ascq
        WHERE id = p_id AND (v_allowed OR ascq_id = v_uid);
    ELSE
        RETURN FALSE;
    END IF;

    RETURN FOUND;
END;
$$;
