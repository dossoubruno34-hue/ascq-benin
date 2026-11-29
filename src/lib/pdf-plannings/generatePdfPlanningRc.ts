import { PDFDocument, rgb } from "pdf-lib";
import { RcPlanningData, RcPlanningSlot } from "./types";
import { 
  loadPlanningFonts, 
  loadPlanningImages, 
  embedDataUrlImage, 
  sanitizeWinAnsi,
  wrapText,
  fitText
} from "./assets";

interface RcActivityRowDef {
  key: string;
  label: string;
  getSlot: (data: RcPlanningData) => RcPlanningSlot | undefined;
}

const ACTIVITES_RC_DEFS: RcActivityRowDef[] = [
  {
    key: "vad",
    label: "Visites à domicile",
    getSlot: (d) => d.act_vad?.[0],
  },
  {
    key: "causerie",
    label: "Causeries/Sensibilisation",
    getSlot: (d) => d.act_causerie?.[0],
  },
  {
    key: "salubrite",
    label: "Salubrité",
    getSlot: (d) => d.act_salubrite?.[0] || (d.act_causerie && d.act_causerie.length > 1 ? d.act_causerie[1] : undefined),
  },
  {
    key: "animale",
    label: "Santé animale",
    getSlot: (d) => d.act_animale?.[0],
  },
  {
    key: "sociales",
    label: "Affaires sociales",
    getSlot: (d) => d.act_sociales?.[0],
  },
  {
    key: "femmes",
    label: "Suivi des femmes enceintes",
    getSlot: (d) => d.act_femmes?.[0],
  },
  {
    key: "enfants",
    label: "Suivi des enfants de 0 à 59 mois",
    getSlot: (d) => d.act_enfants?.[0],
  },
  {
    key: "referees",
    label: "Personnes référées",
    getSlot: (d) => d.act_referees?.[0],
  },
  {
    key: "autres",
    label: "Autres",
    getSlot: (d) => d.act_autres?.[0],
  },
];

function formatDateFr(dStr?: string): string {
  if (!dStr) return "";
  if (dStr.includes("/")) return dStr;
  const parts = dStr.split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dStr;
}

/**
 * Génère le PDF officiel du planning hebdomadaire du Relais Communautaire (RC)
 * REPRODUCTION TRAIT POUR TRAIT DU MODÈLE OFFICIEL VALIDÉ CNLS-TP / MINISTÈRE DE LA SANTÉ
 * FORMAT IMPOSÉ : A4 Paysage [841.89, 595.28] - STRICTEMENT SUR 1 PAGE
 */
export async function generatePdfPlanningRc(data: RcPlanningData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([841.89, 595.28]); // A4 Paysage
  const { width: pageWidth, height: pageHeight } = page.getSize();

  const { regular, bold } = await loadPlanningFonts(pdfDoc);
  const { bannerImg, logoImg } = await loadPlanningImages(pdfDoc);
  const sigRcImg = await embedDataUrlImage(pdfDoc, data.signatureRc);
  const sigAscqImg = await embedDataUrlImage(pdfDoc, data.signatureAscq);

  // Palette officielle sobre et réglementaire + Bleu Bic pour les données saisies
  const cBlack = rgb(0, 0, 0);
  const cBleuBic = rgb(0.0, 0.25, 0.80); // Bleu Bic intense (#0040CC)
  const cHeaderBg = rgb(233 / 255, 239 / 255, 247 / 255); // #e9eff7
  const cWhite = rgb(1, 1, 1);
  const cGrayFooter = rgb(100 / 255, 116 / 255, 139 / 255); // #64748b

  const marginX = 35;
  const contentWidth = pageWidth - 2 * marginX; // 771.89 pt

  // =========================================================================
  // 1. EN-TÊTE SUPÉRIEUR HARMONISÉ AVEC LE RAM ASCQ
  // CNLS-TP À GAUCHE | NUMÉRO + EMAIL + LOGO ASC À DROITE + FILET VERT #008751
  // =========================================================================
  const headerTopY = pageHeight - 14;
  const cVertBenin = rgb(0 / 255, 135 / 255, 81 / 255);

  // Bannière CNLS-TP à gauche
  if (bannerImg) {
    const bAsp = bannerImg.width / bannerImg.height;
    const bH = 38;
    const bW = bH * bAsp;
    page.drawImage(bannerImg, {
      x: marginX,
      y: headerTopY - bH,
      width: Math.min(bW, 235),
      height: bH,
    });
  }

  // Logo ASC Santé Communautaire + Numéro & Email à droite (identique au RAM ASCQ)
  let logoW = 0;
  if (logoImg) {
    const lAsp = logoImg.width / logoImg.height;
    const lH = 38;
    logoW = lH * lAsp;
    page.drawImage(logoImg, {
      x: pageWidth - marginX - logoW,
      y: headerTopY - lH,
      width: logoW,
      height: lH,
    });
  }

  const telText = "0141285050/0196830551";
  const mailText = "ascqbenin@gmail.com";
  const rightInfoX = pageWidth - marginX - logoW - 8;
  const telW = bold.widthOfTextAtSize(telText, 8);
  const mailW = regular.widthOfTextAtSize(mailText, 7.5);
  page.drawText(telText, {
    x: rightInfoX - telW,
    y: headerTopY - 16,
    size: 8,
    font: bold,
    color: cBlack,
  });
  page.drawText(mailText, {
    x: rightInfoX - mailW,
    y: headerTopY - 28,
    size: 7.5,
    font: regular,
    color: rgb(71 / 255, 85 / 255, 105 / 255),
  });

  // Ligne de séparation verte officielle (#008751)
  page.drawLine({
    start: { x: marginX, y: headerTopY - 41 },
    end: { x: pageWidth - marginX, y: headerTopY - 41 },
    thickness: 1.5,
    color: cVertBenin,
  });

  // =========================================================================
  // 2. TITRE OFFICIEL AU CENTRE (PARFAITEMENT DÉGAGÉ DES LOGOS)
  // =========================================================================
  // Ligne 1 : POLITIQUE NATIONALE DE SANTÉ COMMUNAUTAIRE
  const t1 = "POLITIQUE NATIONALE DE SANTÉ COMMUNAUTAIRE";
  const t1W = bold.widthOfTextAtSize(t1, 11.5);
  const t1Y = headerTopY - 54;

  page.drawText(t1, {
    x: (pageWidth - t1W) / 2,
    y: t1Y,
    size: 11.5,
    font: bold,
    color: cBlack,
  });

  // Ligne 2 : Fiche hebdomadaire d'activités du relais communautaire (Souligné)
  const t2 = "Fiche hebdomadaire d'activités du relais communautaire";
  const t2W = bold.widthOfTextAtSize(t2, 11.5);
  const t2Y = t1Y - 14;

  page.drawText(t2, {
    x: (pageWidth - t2W) / 2,
    y: t2Y,
    size: 11.5,
    font: bold,
    color: cBlack,
  });

  page.drawLine({
    start: { x: (pageWidth - t2W) / 2, y: t2Y - 2 },
    end: { x: (pageWidth + t2W) / 2, y: t2Y - 2 },
    thickness: 1,
    color: cBlack,
  });

  // =========================================================================
  // 3. CARTOUCHE DE MÉTADONNÉES (2 LIGNES AVEC SOULIGNEMENTS)
  // =========================================================================
  const cartoucheY1 = t2Y - 18; // ~484 pt
  const cartoucheY2 = cartoucheY1 - 14; // ~470 pt

  // Helper pour dessiner un champ "Libellé : Valeur" avec valeur en Bleu Bic et Gras
  const drawField = (label: string, value: string, x: number, y: number): number => {
    const cleanVal = sanitizeWinAnsi(value);
    page.drawText(label, { x, y, size: 8, font: bold, color: cBlack });
    const lblW = bold.widthOfTextAtSize(label, 8);
    const valX = x + lblW;
    page.drawText(cleanVal, { x: valX, y, size: 8, font: bold, color: cBleuBic });
    const valW = bold.widthOfTextAtSize(cleanVal, 8);
    // Soulignement discret de la valeur
    page.drawLine({
      start: { x: valX, y: y - 1.5 },
      end: { x: valX + Math.max(valW, 15), y: y - 1.5 },
      thickness: 0.75,
      color: cBlack,
    });
    return lblW + Math.max(valW, 15);
  };

  // Ligne 1 : Département | Zone sanitaire | Commune | Arrondissement | Village
  const fDept = sanitizeWinAnsi(data.departement) || "Zou";
  const fZone = sanitizeWinAnsi(data.zoneSanitaire) || "Covè-Zagnanado-Ouinhi";
  const fCommune = sanitizeWinAnsi(data.commune) || "Ouinhi";
  const fArr = sanitizeWinAnsi(data.arrondissement) || "Tohouès";
  const fVillage = sanitizeWinAnsi(data.village) || "Tohouès (centre)";

  let curL1X = marginX;
  curL1X += drawField("Département : ", fDept, curL1X, cartoucheY1) + 14;
  curL1X += drawField("Zone sanitaire : ", fZone, curL1X, cartoucheY1) + 14;
  curL1X += drawField("Commune : ", fCommune, curL1X, cartoucheY1) + 14;
  curL1X += drawField("Arrondissement : ", fArr, curL1X, cartoucheY1) + 14;
  drawField("Village : ", fVillage, curL1X, cartoucheY1);

  // Ligne 2 : Grappe | Nom et prénom(s) du RC | Tél | Semaine de
  const fGrappe = String(data.grappe || "G12");
  const fRcName = sanitizeWinAnsi(data.rcName) || "HOUNKPATIN Rosine";
  const fPhone = sanitizeWinAnsi(data.rcPhone) || "01 96 00 00 00";
  const dDeb = formatDateFr(data.dateDebutStr) || "16/11/2026";
  const dFin = formatDateFr(data.dateFinStr) || "22/11/2026";
  const fSemaine = `${dDeb} au ${dFin}`;

  let curL2X = marginX;
  curL2X += drawField("Grappe : ", fGrappe, curL2X, cartoucheY2) + 20;
  curL2X += drawField("Nom et prénom(s) du RC : ", fRcName, curL2X, cartoucheY2) + 20;
  curL2X += drawField("Tél : ", fPhone, curL2X, cartoucheY2) + 20;
  drawField("Semaine de : ", fSemaine, curL2X, cartoucheY2);

  // =========================================================================
  // 4. TABLEAU DES ACTIVITÉS DU RELAIS (TRAIT POUR TRAIT)
  // BORDURES NOIRES 1 PT, FOND D'ENTÊTE #e9eff7, FOND DE LIGNES BLANC
  // =========================================================================
  const tblTopY = cartoucheY2 - 12; // ~452 pt

  const colW_Date = 66;
  const colW_Heure = 52;
  const colW_Act = 165;
  const colW_Zone = 205;
  const colW_Qte = 115;
  const colW_Obs = contentWidth - (colW_Date + colW_Heure + colW_Act + colW_Zone + colW_Qte); // 168.89 pt

  const thH = 20;

  // Calcul dynamique des hauteurs de lignes pour que TOUTES les cases retournent à la ligne sans débordement
  const rowHeights: number[] = ACTIVITES_RC_DEFS.map((def, idx) => {
    const slot = def.getSlot(data);
    let actLabel = def.label;
    if (def.key === "autres" && data.autreActiviteLabel) {
      actLabel = data.autreActiviteLabel;
    }
    const actLinesCount = wrapText(sanitizeWinAnsi(actLabel), bold, 7.8, colW_Act - 12).length;
    if (!slot) return Math.max(33, 12 + actLinesCount * 10);

    const dateLinesCount = slot.date ? wrapText(sanitizeWinAnsi(formatDateFr(slot.date)), bold, 7.4, colW_Date - 6).length : 0;
    const heureLinesCount = slot.heure ? wrapText(sanitizeWinAnsi(slot.heure), bold, 7.4, colW_Heure - 6).length : 0;
    const zoneLinesCount = slot.zone ? wrapText(sanitizeWinAnsi(slot.zone), bold, 7.8, colW_Zone - 12).length : 0;

    const rawQte = slot.qte !== undefined && slot.qte !== null ? String(slot.qte) : "";
    const qteParts = rawQte.includes("\n")
      ? rawQte.split(/[\n\r]+/)
      : rawQte.includes(" | ")
      ? rawQte.split(" | ")
      : rawQte
      ? [rawQte]
      : [];
    const qteLinesCount = qteParts.reduce(
      (acc, part) => acc + Math.max(1, wrapText(sanitizeWinAnsi(part.trim()), bold, 7.6, colW_Qte - 12).length),
      0
    );

    const obsText = slot?.observation || slot?.obs || (idx === 0 && data.observations ? data.observations : "");
    const obsLinesCount = obsText ? wrapText(sanitizeWinAnsi(obsText), bold, 7.6, colW_Obs - 12).length : 0;

    const maxLines = Math.max(actLinesCount, dateLinesCount, heureLinesCount, zoneLinesCount, qteLinesCount, obsLinesCount, 1);
    return Math.max(33, 12 + maxLines * 10);
  });

  const totalRowsH = rowHeights.reduce((acc, h) => acc + h, 0);
  const tblH = thH + totalRowsH;
  const tblBottomY = tblTopY - tblH;

  // --- Entête du tableau ---
  page.drawRectangle({
    x: marginX,
    y: tblTopY - thH,
    width: contentWidth,
    height: thH,
    color: cHeaderBg,
  });

  const drawHeaderTitle = (title: string, x: number, width: number) => {
    const tW = bold.widthOfTextAtSize(title, 8.5);
    page.drawText(title, {
      x: x + (width - tW) / 2,
      y: tblTopY - 14,
      size: 8.5,
      font: bold,
      color: cBlack,
    });
  };

  let headerX = marginX;
  drawHeaderTitle("Date", headerX, colW_Date);
  headerX += colW_Date;
  drawHeaderTitle("Heure", headerX, colW_Heure);
  headerX += colW_Heure;
  drawHeaderTitle("Activités", headerX, colW_Act);
  headerX += colW_Act;
  drawHeaderTitle("Zone ciblée", headerX, colW_Zone);
  headerX += colW_Zone;
  drawHeaderTitle("Quantité prévue", headerX, colW_Qte);
  headerX += colW_Qte;
  drawHeaderTitle("Observations", headerX, colW_Obs);

  // Ligne horizontale sous l'en-tête
  page.drawLine({
    start: { x: marginX, y: tblTopY - thH },
    end: { x: marginX + contentWidth, y: tblTopY - thH },
    thickness: 1,
    color: cBlack,
  });

  // --- Lignes de contenu ---
  let curRowY = tblTopY - thH;

  ACTIVITES_RC_DEFS.forEach((def, idx) => {
    const h = rowHeights[idx];
    const rY = curRowY - h;
    const slot = def.getSlot(data);

    // Fond blanc
    page.drawRectangle({
      x: marginX,
      y: rY,
      width: contentWidth,
      height: h,
      color: cWhite,
    });

    // 1. Colonne Date (Bleu Bic + Gras, retour à la ligne automatique si débordement)
    const dateText = slot?.date ? sanitizeWinAnsi(formatDateFr(slot.date)) : "";
    if (dateText) {
      const dateSize = bold.widthOfTextAtSize(dateText, 8.2) <= colW_Date - 6 ? 8.2 : 7.4;
      const dateLines = wrapText(dateText, bold, dateSize, colW_Date - 6).slice(0, 3);
      let dY = dateLines.length === 1 ? rY + h - 16 : rY + h - 12;
      dateLines.forEach((line) => {
        const dW = bold.widthOfTextAtSize(line, dateSize);
        page.drawText(line, {
          x: marginX + Math.max(3, (colW_Date - dW) / 2),
          y: dY,
          size: dateSize,
          font: bold,
          color: cBleuBic,
        });
        dY -= 9.5;
      });
    }

    // 2. Colonne Heure (Bleu Bic + Gras, retour à la ligne automatique si "Toute la journée", etc.)
    const heureText = slot?.heure ? sanitizeWinAnsi(slot.heure) : "";
    if (heureText) {
      const heureSize = bold.widthOfTextAtSize(heureText, 8.2) <= colW_Heure - 6 ? 8.2 : 7.4;
      const heureLines = wrapText(heureText, bold, heureSize, colW_Heure - 6).slice(0, 3);
      let hY = heureLines.length === 1 ? rY + h - 16 : rY + h - 12;
      heureLines.forEach((line) => {
        const hW = bold.widthOfTextAtSize(line, heureSize);
        page.drawText(line, {
          x: marginX + colW_Date + Math.max(3, (colW_Heure - hW) / 2),
          y: hY,
          size: heureSize,
          font: bold,
          color: cBleuBic,
        });
        hY -= 9.5;
      });
    }

    // 3. Colonne Activités (Libellé imprimé officiel en noir, retour à la ligne automatique)
    let actLabel = def.label;
    if (def.key === "autres" && data.autreActiviteLabel) {
      actLabel = data.autreActiviteLabel;
    }
    const cleanActLabel = sanitizeWinAnsi(actLabel);
    const actLines = wrapText(cleanActLabel, bold, 7.8, colW_Act - 12);
    let actY = actLines.length === 1 ? rY + h - 16 : rY + h - 12;
    actLines.forEach((line) => {
      page.drawText(line, {
        x: marginX + colW_Date + colW_Heure + 6,
        y: actY,
        size: 7.8,
        font: bold,
        color: def.key === "autres" && data.autreActiviteLabel ? cBleuBic : cBlack,
      });
      actY -= 10;
    });

    // 4. Colonne Zone ciblée (Bleu Bic + Gras, retour à la ligne automatique)
    const zoneText = slot?.zone ? sanitizeWinAnsi(slot.zone) : "";
    if (zoneText) {
      const zoneLines = wrapText(zoneText, bold, 7.8, colW_Zone - 12);
      let zoneY = zoneLines.length === 1 ? rY + h - 16 : rY + h - 12;
      zoneLines.forEach((line) => {
        page.drawText(line, {
          x: marginX + colW_Date + colW_Heure + colW_Act + 6,
          y: zoneY,
          size: 7.8,
          font: bold,
          color: cBleuBic,
        });
        zoneY -= 10;
      });
    }

    // 5. Colonne Quantité prévue (retour à la ligne automatique, Bleu Bic + Gras)
    if (slot && slot.qte !== undefined && slot.qte !== null && String(slot.qte).trim() !== "") {
      const rawQte = String(slot.qte);
      const qteRawLines = rawQte.includes("\n")
        ? rawQte.split(/[\n\r]+/)
        : rawQte.includes(" | ")
        ? rawQte.split(" | ")
        : [rawQte];

      let qteY = qteRawLines.length === 1 && wrapText(sanitizeWinAnsi(qteRawLines[0]), bold, 7.8, colW_Qte - 12).length === 1
        ? rY + h - 16
        : rY + h - 12;

      qteRawLines.forEach((line) => {
        const cleanL = sanitizeWinAnsi(line.trim());
        if (cleanL.includes(" : ")) {
          const [k, v] = cleanL.split(" : ");
          const kStr = `${k} : `;
          const wrappedPair = wrapText(`${kStr}${v}`, bold, 7.5, colW_Qte - 12);
          if (wrappedPair.length === 1) {
            page.drawText(kStr, {
              x: marginX + colW_Date + colW_Heure + colW_Act + colW_Zone + 6,
              y: qteY,
              size: 7.5,
              font: regular,
              color: cBlack,
            });
            const kW = regular.widthOfTextAtSize(kStr, 7.5);
            page.drawText(boldText(v), {
              x: marginX + colW_Date + colW_Heure + colW_Act + colW_Zone + 6 + kW,
              y: qteY,
              size: 7.5,
              font: bold,
              color: cBleuBic,
            });
            qteY -= 10;
          } else {
            wrappedPair.forEach((wl) => {
              page.drawText(wl, {
                x: marginX + colW_Date + colW_Heure + colW_Act + colW_Zone + 6,
                y: qteY,
                size: 7.5,
                font: bold,
                color: cBleuBic,
              });
              qteY -= 10;
            });
          }
        } else {
          const wrappedQ = wrapText(cleanL, bold, 7.8, colW_Qte - 12);
          wrappedQ.forEach((wl) => {
            page.drawText(wl, {
              x: marginX + colW_Date + colW_Heure + colW_Act + colW_Zone + 6,
              y: qteY,
              size: 7.8,
              font: bold,
              color: cBleuBic,
            });
            qteY -= 10;
          });
        }
      });
    }

    // 6. Colonne Observations (Bleu Bic + Gras, retour à la ligne automatique)
    const obsText = slot?.observation || slot?.obs || (idx === 0 && data.observations ? data.observations : "");
    if (obsText) {
      const obsLines = wrapText(sanitizeWinAnsi(obsText), bold, 7.6, colW_Obs - 12);
      let obsY = obsLines.length === 1 ? rY + h - 16 : rY + h - 12;
      obsLines.forEach((line) => {
        page.drawText(line, {
          x: marginX + colW_Date + colW_Heure + colW_Act + colW_Zone + colW_Qte + 6,
          y: obsY,
          size: 7.6,
          font: bold,
          color: cBleuBic,
        });
        obsY -= 10;
      });
    }

    // Ligne horizontale sous chaque ligne
    page.drawLine({
      start: { x: marginX, y: rY },
      end: { x: marginX + contentWidth, y: rY },
      thickness: 1,
      color: cBlack,
    });

    curRowY -= h;
  });

  // Grille verticale complète du tableau en noir 1 pt
  const colSeparators = [
    colW_Date,
    colW_Heure,
    colW_Act,
    colW_Zone,
    colW_Qte,
    colW_Obs,
  ];

  let curX = marginX;
  colSeparators.forEach((w) => {
    curX += w;
    page.drawLine({
      start: { x: curX, y: tblBottomY },
      end: { x: curX, y: tblTopY },
      thickness: 1,
      color: cBlack,
    });
  });

  // Contour complet du tableau en noir 1 pt
  page.drawRectangle({
    x: marginX,
    y: tblBottomY,
    width: contentWidth,
    height: tblH,
    borderColor: cBlack,
    borderWidth: 1,
  });

  // =========================================================================
  // 5. BAS DE PAGE (SOUS LE TABLEAU - TRAIT POUR TRAIT)
  // GAUCHE : Signature RC | DROITE : Lu et approuvé par l'ASCQ
  // =========================================================================
  const footerSecY = tblBottomY - 22;

  // Gauche : Signature RC + Nom et prénom du RC en bas
  page.drawText("Signature RC", {
    x: marginX + 40,
    y: footerSecY,
    size: 9,
    font: bold,
    color: cBlack,
  });

  if (sigRcImg) {
    const sAsp = sigRcImg.width / sigRcImg.height;
    let sW = 28 * sAsp;
    let sH = 28;
    if (sW > 90) {
      sW = 90;
      sH = sW / sAsp;
    }
    page.drawImage(sigRcImg, {
      x: marginX + 40,
      y: footerSecY - 30,
      width: sW,
      height: sH,
    });
  }

  if (fRcName) {
    page.drawText(fRcName, {
      x: marginX + 40,
      y: footerSecY - 40,
      size: 8.5,
      font: bold,
      color: cBleuBic,
    });
  }

  // Droite : Lu et approuvé par l'ASCQ + Signature + Nom et prénom de l'ASCQ en bas
  const luStr = "Lu et approuvé par l'ASCQ";
  const luW = bold.widthOfTextAtSize(luStr, 9);
  const luX = pageWidth - marginX - 40 - luW;

  page.drawText(luStr, {
    x: luX,
    y: footerSecY,
    size: 9,
    font: bold,
    color: cBlack,
  });

  if (sigAscqImg) {
    const sAsp = sigAscqImg.width / sigAscqImg.height;
    let sW = 28 * sAsp;
    let sH = 28;
    if (sW > 90) {
      sW = 90;
      sH = sW / sAsp;
    }
    page.drawImage(sigAscqImg, {
      x: luX + (luW - sW) / 2,
      y: footerSecY - 30,
      width: sW,
      height: sH,
    });
  }

  const nomAscqVisa = sanitizeWinAnsi(data.ascqName || "");
  if (nomAscqVisa && (sigAscqImg || data.luEtApprouveAscq)) {
    const ascqW = bold.widthOfTextAtSize(nomAscqVisa, 8.5);
    page.drawText(nomAscqVisa, {
      x: luX + (luW - ascqW) / 2,
      y: footerSecY - 40,
      size: 8.5,
      font: bold,
      color: cBleuBic,
    });
  }

  // =========================================================================
  // 6. NOTE DE PIED DE PAGE CENTRÉE
  // "SantéCom Bénin — fiche éditée le 17 novembre 2026"
  // =========================================================================
  const footerDateStr = new Date().toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
  const footerText = `SantéCom Bénin — fiche éditée le ${footerDateStr}`;
  const fW = regular.widthOfTextAtSize(footerText, 7.5);

  page.drawText(footerText, {
    x: (pageWidth - fW) / 2,
    y: 18,
    size: 7.5,
    font: regular,
    color: cGrayFooter,
  });

  return await pdfDoc.save();
}

function boldText(s: string): string {
  return sanitizeWinAnsi(s || "");
}
