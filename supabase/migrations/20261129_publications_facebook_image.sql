-- =====================================================================
-- MIGRATION : AJOUT DE L'IMAGE ANNEXÉE (image_url) AUX PUBLICATIONS FACEBOOK
-- Date : 2026-11-29
-- =====================================================================

ALTER TABLE public.publications_facebook
ADD COLUMN IF NOT EXISTS image_url TEXT;
