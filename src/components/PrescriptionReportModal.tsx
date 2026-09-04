import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Download, 
  ShieldCheck, 
  Calendar,
  FileCheck,
  Edit3
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import type { BodyProfile, RecommendationResult } from '../types';

interface PrescriptionReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  bodyProfile: BodyProfile;
  recommendations: RecommendationResult[];
  debugCanvasUrl?: string;
  customerName?: string;
}

export const PrescriptionReportModal: React.FC<PrescriptionReportModalProps> = ({
  isOpen,
  onClose,
  bodyProfile,
  recommendations,
  debugCanvasUrl,
  customerName = ''
}) => {
  const reportRef = useRef<HTMLDivElement | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [patientName, setPatientName] = useState<string>(customerName);
  const [isEditingName, setIsEditingName] = useState<boolean>(false);

  useEffect(() => {
    if (customerName) {
      setPatientName(customerName);
    }
  }, [customerName]);

  const primaryMatch = recommendations[0];
  const runnerUps = recommendations.slice(1, 4);

  if (!isOpen || !primaryMatch) return null;

  const todayStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const rxId = `HAY-RX-${Math.abs(Math.round(bodyProfile.shoulderWidthPx * 17) + Math.round(bodyProfile.spineDeviationPx * 31)) % 9000 + 1000}`;

  const displayName = patientName.trim() || 'Valued Customer';

  const getPressureColor = (status: string) => {
    switch (status) {
      case 'high-pressure': return 'bg-rose-500';
      case 'moderate': return 'bg-amber-500';
      default: return 'bg-emerald-500';
    }
  };

  const firmnessScore = bodyProfile.calculatedFirmnessScore || 6.5;
  const firmnessCategory = firmnessScore >= 7 
    ? 'Firm / Orthopaedic' 
    : firmnessScore >= 5 
      ? 'Medium-Firm' 
      : 'Plush / Cushioning';

  const handleDownloadPdf = () => {
    setIsGeneratingPdf(true);
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 12;
      const contentWidth = pageWidth - margin * 2;
      let y = 12;

      // 1. Header Bar
      doc.setFillColor(15, 23, 42); // #0f172a Deep Navy
      doc.roundedRect(margin, y, contentWidth, 24, 3, 3, 'F');

      // Title & Subtitle
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('HAYLEYS MATTRESSES', margin + 6, y + 8);

      doc.setTextColor(212, 175, 55); // Gold
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.text('SLEEP HAPPILY EVER AFTER  |  CLINICAL SLEEPMATCH PRESCRIPTION', margin + 6, y + 14);

      doc.setTextColor(203, 213, 225);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.text(`PREPARED FOR: ${displayName.toUpperCase()}`, margin + 6, y + 20);

      // Rx ID & Date right aligned
      doc.setTextColor(212, 175, 55);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.text(`Prescription ID: ${rxId}`, pageWidth - margin - 6, y + 8, { align: 'right' });

      doc.setTextColor(203, 213, 225);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.text(`Date: ${todayStr}`, pageWidth - margin - 6, y + 14, { align: 'right' });
      doc.text(`Status: Deterministic Posture Match`, pageWidth - margin - 6, y + 20, { align: 'right' });

      y += 28;

      // 2. Section: Diagnostic Metrics + Posture Image + Prescribed Target
      const hasImage = !!debugCanvasUrl;
      const imgColW = hasImage ? 36 : 0;
      const remainingW = contentWidth - (hasImage ? imgColW + 4 : 0);
      const subColW = (remainingW - 4) / 2;

      // Left Box: Embedded Posture Image (if available)
      if (hasImage && debugCanvasUrl) {
        doc.setFillColor(15, 23, 42);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(margin, y, imgColW, 44, 2, 2, 'FD');
        try {
          doc.addImage(debugCanvasUrl, 'JPEG', margin + 1.5, y + 1.5, imgColW - 3, 36);
        } catch (imgErr) {
          console.warn('Could not embed posture image into PDF:', imgErr);
        }
        doc.setFontSize(6);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(212, 175, 55);
        doc.text('POSTURE MODEL SCAN', margin + imgColW / 2, y + 41, { align: 'center' });
      }

      // Middle Box: Biometrics
      const bioX = margin + (hasImage ? imgColW + 4 : 0);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(bioX, y, subColW, 44, 2, 2, 'FD');

      doc.setTextColor(25, 73, 131); // Brand blue
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('1. BIOMETRIC DIAGNOSTIC SCAN', bioX + 4, y + 6);

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('Spine Plumb Deviation:', bioX + 4, y + 14);
      doc.text('Shoulder Cant Angle:', bioX + 4, y + 21);
      doc.text('Bilateral Symmetry:', bioX + 4, y + 28);
      doc.text('Morphotype / SHR:', bioX + 4, y + 35);
      doc.text('Primary Need:', bioX + 4, y + 41);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`${bodyProfile.spineDeviationPx} px (${bodyProfile.spineAlignmentRating})`, bioX + subColW - 4, y + 14, { align: 'right' });
      doc.text(`${bodyProfile.shoulderTiltAngle}° (${bodyProfile.shoulderAlignmentRating})`, bioX + subColW - 4, y + 21, { align: 'right' });
      doc.text(`${bodyProfile.symmetryRating}% Balance`, bioX + subColW - 4, y + 28, { align: 'right' });
      doc.text(`${bodyProfile.bodyType} (Ratio ${bodyProfile.shoulderHipRatio})`, bioX + subColW - 4, y + 35, { align: 'right' });
      doc.setFontSize(6.5);
      doc.text(`${bodyProfile.primarySupportNeed.substring(0, 20)}...`, bioX + subColW - 4, y + 41, { align: 'right' });

      // Right Box: Target Configuration
      const targetX = bioX + subColW + 4;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(targetX, y, subColW, 44, 2, 2, 'FD');

      doc.setTextColor(25, 73, 131);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('2. PRESCRIBED SURFACE TARGET', targetX + 4, y + 6);

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('Target Firmness Score:', targetX + 4, y + 14);
      doc.text('Recommended Feel:', targetX + 4, y + 21);
      doc.text('Tailored Dimension:', targetX + 4, y + 28);
      doc.text('Motion Isolation:', targetX + 4, y + 35);
      doc.text('Biomechanical Fit:', targetX + 4, y + 41);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`${primaryMatch.targetFirmnessComputed.toFixed(1)} / 10 Scale`, targetX + subColW - 4, y + 14, { align: 'right' });
      doc.text(`${firmnessCategory}`, targetX + subColW - 4, y + 21, { align: 'right' });
      doc.text(`${primaryMatch.recommendedSize}`, targetX + subColW - 4, y + 28, { align: 'right' });
      doc.text(`${primaryMatch.mattress.motionIsolationRating >= 5 ? 'Zero Disturbance' : 'Standard'}`, targetX + subColW - 4, y + 35, { align: 'right' });
      doc.setTextColor(16, 185, 129);
      doc.text(`${primaryMatch.matchPercentage}% Match`, targetX + subColW - 4, y + 41, { align: 'right' });

      y += 48;

      // 3. Section: 5-Zone Body Weight Distribution Breakdown
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('3. 5-ZONE BODY WEIGHT DISTRIBUTION (CALCULATED LOAD POINTS)', margin, y + 3);

      y += 6;

      const zoneW = (contentWidth - 8) / 5;
      if (bodyProfile.pressureZones && bodyProfile.pressureZones.length > 0) {
        bodyProfile.pressureZones.forEach((z, idx) => {
          const zX = margin + idx * (zoneW + 2);
          doc.setFillColor(248, 250, 252);
          doc.setDrawColor(226, 232, 240);
          doc.roundedRect(zX, y, zoneW, 14, 1.5, 1.5, 'FD');

          doc.setFontSize(6);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(100, 116, 139);
          doc.text(`ZONE ${idx + 1}`, zX + 2, y + 4);

          doc.setFontSize(7.5);
          doc.setTextColor(25, 73, 131);
          doc.text(`${z.loadPercentage}%`, zX + zoneW - 2, y + 4.5, { align: 'right' });

          doc.setFontSize(5.5);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(51, 65, 85);
          const shortName = z.name.replace(/\s*\(.*\)/, '');
          doc.text(shortName.substring(0, 17), zX + 2, y + 8.5);

          // Mini load bar
          doc.setFillColor(226, 232, 240);
          doc.rect(zX + 2, y + 10.5, zoneW - 4, 1.5, 'F');
          doc.setFillColor(z.status === 'high-pressure' ? 244 : z.status === 'moderate' ? 245 : 16, z.status === 'high-pressure' ? 63 : z.status === 'moderate' ? 158 : 185, z.status === 'high-pressure' ? 94 : z.status === 'moderate' ? 11 : 129);
          doc.rect(zX + 2, y + 10.5, Math.min((zoneW - 4) * (z.loadPercentage / 40), zoneW - 4), 1.5, 'F');
        });
      }

      y += 18;

      // 4. Section: #1 Clinically Prescribed Model Card (Highlight)
      doc.setFillColor(15, 23, 42);
      doc.roundedRect(margin, y, contentWidth, 48, 3, 3, 'F');

      doc.setTextColor(241, 221, 83); // Gold
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text(`★ #1 CLINICALLY PRESCRIBED MODEL (${primaryMatch.matchPercentage}% BIOMECHANICAL MATCH)`, margin + 6, y + 7);

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(13);
      doc.text(primaryMatch.mattress.name, margin + 6, y + 14);

      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(203, 213, 225);
      const splitRationale = doc.splitTextToSize(primaryMatch.mattress.whyMatchExplain, contentWidth - 12);
      doc.text(splitRationale, margin + 6, y + 20);

      // Spec Pills in dark card
      const pillY = y + 30;
      const specs = [
        `Series: ${primaryMatch.mattress.category}`,
        `Firmness: ${primaryMatch.mattress.firmness} / 10`,
        `Height: ${primaryMatch.mattress.thickness}`,
        `Warranty: ${primaryMatch.mattress.warranty}`
      ];

      let pillX = margin + 6;
      specs.forEach((sp) => {
        doc.setFillColor(30, 41, 59);
        doc.setDrawColor(51, 65, 85);
        doc.roundedRect(pillX, pillY, 40, 6.5, 1.5, 1.5, 'FD');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'bold');
        doc.text(sp, pillX + 20, pillY + 4.3, { align: 'center' });
        pillX += 44;
      });

      // Layer summary text
      doc.setFontSize(6.5);
      doc.setTextColor(148, 163, 184);
      doc.setFont('helvetica', 'normal');
      doc.text(`Architecture: ${primaryMatch.mattress.layers.slice(0, 3).map(l => l.replace(/^\d+\.\s*/, '')).join(' • ')}`, margin + 6, y + 43);

      y += 52;

      // 5. Section: Alternate Suitable Hayleys Portfolio Models
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('4. ALTERNATE SUITABLE HAYLEYS MODELS', margin, y + 3);

      y += 6;

      // Table Header
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(203, 213, 225);
      doc.rect(margin, y, contentWidth, 6, 'FD');

      doc.setTextColor(51, 65, 85);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.text('Model Name', margin + 4, y + 4.2);
      doc.text('Series Category', margin + 65, y + 4.2);
      doc.text('Firmness Index', margin + 115, y + 4.2);
      doc.text('Compatibility Match', margin + contentWidth - 4, y + 4.2, { align: 'right' });

      y += 6;

      // Table Rows
      runnerUps.forEach((r, idx) => {
        doc.setFillColor(idx % 2 === 0 ? 255 : 248, 250, 252);
        doc.setDrawColor(226, 232, 240);
        doc.rect(margin, y, contentWidth, 6, 'FD');

        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.text(r.mattress.name, margin + 4, y + 4.2);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        doc.text(r.mattress.category, margin + 65, y + 4.2);
        doc.text(`${r.mattress.firmness} / 10`, margin + 115, y + 4.2);

        doc.setTextColor(25, 73, 131);
        doc.setFont('helvetica', 'bold');
        doc.text(`${r.matchPercentage}%`, margin + contentWidth - 4, y + 4.2, { align: 'right' });

        y += 6;
      });

      y += 10;

      // 6. Official Showroom Verification & Certifications Footer
      doc.setDrawColor(203, 213, 225);
      doc.line(margin, y, margin + contentWidth, y);

      y += 5;
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text('Hayleys Mattress Showroom Verification', margin, y + 3);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Manufactured under Canadian Springwall Sleep Products License.', margin, y + 7.5);
      doc.text('ISO 9001:2015 Quality & ISO 14001:2015 Environmental Certified Manufacture.', margin, y + 11.5);
      doc.text('Hayleys Fibre PLC / Eco Solutions Division — Sri Lanka.', margin, y + 15.5);

      // Signature line right
      const sigX = margin + contentWidth - 55;
      doc.setDrawColor(148, 163, 184);
      doc.line(sigX, y + 11, margin + contentWidth, y + 11);
      doc.setFontSize(6.5);
      doc.setTextColor(148, 163, 184);
      doc.text('Certified Sleep Specialist Signature', sigX + 27.5, y + 15.5, { align: 'center' });

      // Save PDF directly to user's device with personalized name
      const safeName = displayName.replace(/[^a-zA-Z0-9]/g, '_');
      doc.save(`Hayleys_Sleep_Prescription_${safeName}_${rxId}.pdf`);
    } catch (err) {
      console.error('Error generating PDF document:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 20 }}
          className="bg-white rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
        >
          {/* Modal Top Header with PDF Download CTA */}
          <div className="bg-slate-950 text-white px-5 sm:px-6 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#194983] to-blue-600 flex items-center justify-center text-white shadow-md">
                <FileCheck className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Hayleys Clinical Sleep Prescription</h3>
                <p className="text-[11px] text-slate-400 font-light">Official Showroom Consultation & Diagnostic Document</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Download className="w-4 h-4" />
                <span>{isGeneratingPdf ? 'Generating PDF...' : 'Download Official PDF'}</span>
              </button>

              <button
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-all cursor-pointer ml-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Clean Branded Prescription Document Preview */}
          <div 
            ref={reportRef}
            className="flex-grow overflow-y-auto p-6 sm:p-8 bg-white text-slate-950 space-y-6 select-text"
          >
            {/* Branded Official Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-slate-950 pb-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-950 text-amber-400 flex items-center justify-center font-bold shadow-md shrink-0">
                  <FileCheck className="w-6 h-6 text-amber-400" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 leading-none">
                    HAYLEYS MATTRESSES
                  </h1>
                  <span className="text-[10px] font-bold text-[#194983] uppercase tracking-widest block mt-1">
                    SLEEP HAPPILY EVER AFTER • CLINICAL SLEEPMATCH PRESCRIPTION
                  </span>
                </div>
              </div>

              {/* Patient / Customer Name Banner & Rx ID */}
              <div className="text-left sm:text-right text-xs text-slate-500 space-y-1">
                <div className="flex items-center sm:justify-end gap-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Prepared For:</span>
                  {isEditingName ? (
                    <input
                      type="text"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      onBlur={() => setIsEditingName(false)}
                      onKeyDown={(e) => e.key === 'Enter' && setIsEditingName(false)}
                      autoFocus
                      className="px-2 py-0.5 text-xs font-bold text-slate-900 border border-[#194983] rounded-md focus:outline-none"
                    />
                  ) : (
                    <button
                      onClick={() => setIsEditingName(true)}
                      className="font-bold text-slate-900 text-sm hover:text-[#194983] flex items-center gap-1 cursor-pointer"
                      title="Click to edit name"
                    >
                      <span>{displayName}</span>
                      <Edit3 className="w-3 h-3 text-slate-400" />
                    </button>
                  )}
                </div>
                <div className="font-mono text-xs">Prescription ID: <strong className="text-slate-950">{rxId}</strong></div>
                <div className="flex items-center sm:justify-end gap-1 text-[11px]">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>{todayStr}</span>
                </div>
                <div className="text-[10px] text-emerald-600 font-bold">✓ Deterministic Posture Match</div>
              </div>
            </div>

            {/* Section 1: Posture Scan Visual + Biometric Diagnostics + Prescribed Target */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              
              {/* Posture Scan Image (if available) */}
              {debugCanvasUrl && (
                <div className="md:col-span-4 bg-slate-950 rounded-2xl p-3 text-white flex flex-col justify-between border border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-[#4A90E2] uppercase tracking-wider">
                      Optical Posture Scan
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      Calibrated
                    </span>
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center p-1">
                    <img src={debugCanvasUrl} alt="2D Calibrated Posture Scan" className="w-full h-full object-contain" />
                  </div>
                  <span className="text-[9px] text-slate-400 text-center font-light mt-2 block">
                    Skeletal alignment plumb & load distribution
                  </span>
                </div>
              )}

              {/* Biometrics Box */}
              <div className={`${debugCanvasUrl ? 'md:col-span-4' : 'md:col-span-6'} p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2`}>
                <span className="text-[10px] font-bold text-[#194983] uppercase tracking-wider block">
                  1. Biometric Diagnostic Scan
                </span>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Spine Plumb Deviation:</span>
                    <strong className="text-slate-900">{bodyProfile.spineDeviationPx} px ({bodyProfile.spineAlignmentRating})</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Shoulder Cant Angle:</span>
                    <strong className="text-slate-900">{bodyProfile.shoulderTiltAngle}° ({bodyProfile.shoulderAlignmentRating})</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Bilateral Symmetry:</span>
                    <strong className="text-slate-900">{bodyProfile.symmetryRating}% Balance</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Morphotype / SHR:</span>
                    <strong className="text-slate-900">{bodyProfile.bodyType} (Ratio {bodyProfile.shoulderHipRatio})</strong>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200/60">
                    <span className="text-slate-500">Primary Support:</span>
                    <strong className="text-slate-900 truncate max-w-[130px]">{bodyProfile.primarySupportNeed}</strong>
                  </div>
                </div>
              </div>

              {/* Surface Target Box */}
              <div className={`${debugCanvasUrl ? 'md:col-span-4' : 'md:col-span-6'} p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2`}>
                <span className="text-[10px] font-bold text-[#194983] uppercase tracking-wider block">
                  2. Prescribed Surface Target
                </span>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Target Firmness Score:</span>
                    <strong className="text-[#194983] font-bold text-sm">{primaryMatch.targetFirmnessComputed.toFixed(1)} / 10</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Recommended Feel:</span>
                    <strong className="text-slate-900">{firmnessCategory}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tailored Dimension:</span>
                    <strong className="text-slate-900">{primaryMatch.recommendedSize}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Motion Isolation:</span>
                    <strong className="text-emerald-700">{primaryMatch.mattress.motionIsolationRating >= 5 ? 'Zero Disturbance' : 'Standard'}</strong>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200/60">
                    <span className="text-slate-500">Compatibility:</span>
                    <strong className="text-emerald-700 font-bold">{primaryMatch.matchPercentage}% Match</strong>
                  </div>
                </div>
              </div>

            </div>

            {/* Section 2: 5-Zone Body Weight Distribution Grid */}
            {bodyProfile.pressureZones && bodyProfile.pressureZones.length > 0 && (
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  2. 5-Zone Body Weight Distribution (Calculated Load Points)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {bodyProfile.pressureZones.map((z, idx) => (
                    <div key={z.name} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-slate-400 font-mono font-bold">Zone {idx + 1}</span>
                        <span className="font-bold text-[#194983]">{z.loadPercentage}%</span>
                      </div>
                      <span className="font-bold text-slate-900 block text-[11px] leading-tight break-words">{z.name}</span>
                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${getPressureColor(z.status)}`}
                          style={{ width: `${Math.min(z.loadPercentage * 2.8, 100)}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 font-light leading-tight pt-0.5 break-words">
                        {z.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Section 3: #1 Clinically Prescribed Model */}
            <div className="p-6 rounded-2xl bg-slate-950 text-white space-y-4 shadow-md relative overflow-hidden">
              <div className="space-y-1">
                <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-widest block">
                  ★ #1 PRESCRIBED HAYLEYS MODEL ({primaryMatch.matchPercentage}% BIOMECHANICAL COMPATIBILITY)
                </span>
                <h3 className="text-2xl font-black tracking-tight">{primaryMatch.mattress.name}</h3>
                <p className="text-xs text-slate-300 font-light leading-relaxed">
                  {primaryMatch.mattress.whyMatchExplain}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-xs">
                <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block uppercase font-semibold">Series</span>
                  <strong className="text-white truncate block">{primaryMatch.mattress.category}</strong>
                </div>
                <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block uppercase font-semibold">Firmness</span>
                  <strong className="text-amber-400 block">{primaryMatch.mattress.firmness} / 10</strong>
                </div>
                <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block uppercase font-semibold">Height</span>
                  <strong className="text-white block">{primaryMatch.mattress.thickness}</strong>
                </div>
                <div className="p-2 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block uppercase font-semibold">Warranty</span>
                  <strong className="text-emerald-400 block">{primaryMatch.mattress.warranty}</strong>
                </div>
              </div>

              {/* Layer Architecture Snapshot */}
              <div className="space-y-1 pt-2">
                <span className="text-[10px] font-mono uppercase text-slate-400 block">Internal Layer Architecture:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-300 font-light">
                  {primaryMatch.mattress.layers.slice(0, 4).map((l, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 bg-slate-900/80 px-2 py-1 rounded-lg border border-slate-800">
                      <span className="w-4 h-4 rounded-full bg-[#194983] text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="truncate">{l.replace(/^\d+\.\s*/, '')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Section 4: Alternate Suitable Models Table */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                4. Alternate Evaluated Hayleys Models
              </span>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold">
                      <th className="p-2.5">Model Name</th>
                      <th className="p-2.5">Category</th>
                      <th className="p-2.5">Firmness</th>
                      <th className="p-2.5 text-right">Match Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {runnerUps.map((r) => (
                      <tr key={r.mattress.id} className="border-b border-slate-100">
                        <td className="p-2.5 font-bold text-slate-900">{r.mattress.name}</td>
                        <td className="p-2.5 text-slate-600">{r.mattress.category}</td>
                        <td className="p-2.5 text-slate-600">{r.mattress.firmness} / 10</td>
                        <td className="p-2.5 text-right font-mono font-bold text-[#194983]">{r.matchPercentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 5: Official Showroom Verification & Showroom Stamp */}
            <div className="pt-6 border-t-2 border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 text-xs text-slate-500">
              <div className="space-y-1 max-w-sm">
                <div className="flex items-center gap-1.5 font-bold text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-[#194983]" />
                  <span>Hayleys Fibre PLC / Eco Solutions Division</span>
                </div>
                <p className="text-[10px] text-slate-500 font-light leading-relaxed">
                  Manufactured under Canadian Springwall Sleep Products license. ISO 9001:2015 Quality & ISO 14001:2015 Environmental certified.
                </p>
              </div>

              <div className="text-center sm:text-right space-y-1 self-stretch sm:self-auto">
                <div className="w-48 border-b border-slate-400 mx-auto sm:ml-auto h-8" />
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                  Hayleys Certified Sleep Specialist Signature
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default PrescriptionReportModal;
