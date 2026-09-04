import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Sparkles, 
  ShieldCheck, 
  Download, 
  RefreshCw, 
  Eye, 
  Maximize2, 
  Plus, 
  Minus, 
  Calculator, 
  Cpu,
  Layers,
  BookOpen
} from 'lucide-react';
import type { BodyProfile, RecommendationResult, Mattress, UserPreferences } from '../types';
import { analyzeMediaPipePosture, getMockLandmarks } from '../cv/mediaPipeAnalysis';
import { calculateRecommendations } from '../engine/recommendationEngine';
import { getMattressAsset } from '../data/mattressAssets';
import PrescriptionReportModal from './PrescriptionReportModal';
import DerivationDetailModal from './DerivationDetailModal';

interface AssessmentResultsModalProps {
  isOpen: boolean;
  onClose: () => void;
  capturedCanvas: HTMLCanvasElement | null;
  preferences: UserPreferences | null;
  isSimulator: boolean;
  simulatorPosture?: 'neutral' | 'tilted' | 'curved';
  landmarks: any[] | null;
  compareList: Mattress[];
  onAddToCompare: (mattress: Mattress) => void;
  onRemoveFromCompare: (id: string) => void;
  onClearCompare: () => void;
  onRetake: () => void;
  onOpenCatalogue?: () => void;
}

export const AssessmentResultsModal: React.FC<AssessmentResultsModalProps> = ({
  isOpen,
  onClose,
  capturedCanvas,
  preferences,
  isSimulator,
  simulatorPosture = 'neutral',
  landmarks,
  compareList,
  onAddToCompare,
  onRemoveFromCompare,
  onClearCompare,
  onRetake,
  onOpenCatalogue
}) => {
  const [phase, setPhase] = useState<'analyzing' | 'results'>('analyzing');
  const [analysisProgress, setAnalysisProgress] = useState<number>(0);
  const [analysisStepIndex, setAnalysisStepIndex] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'recommendations' | 'compare'>('recommendations');
  
  const [bodyProfile, setBodyProfile] = useState<BodyProfile | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationResult[]>([]);
  const [debugCanvasUrl, setDebugCanvasUrl] = useState<string>('');

  const [selectedMattress, setSelectedMattress] = useState<Mattress | null>(null);
  const [selectedDerivation, setSelectedDerivation] = useState<RecommendationResult | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [activeImageView, setActiveImageView] = useState<Record<string, 'photo' | 'crossSection'>>({});
  const [zoomImage, setZoomImage] = useState<{ title: string; src: string } | null>(null);

  const processedCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const compareFeatures = [
    { label: 'Mattress Category', key: 'category', sub: 'Core Construction' },
    { label: 'Thickness / Height', key: 'thickness', sub: 'Vertical Profile' },
    { label: 'Warranty Period', key: 'warranty', sub: 'Manufacturer Guarantee' },
    { label: 'Firmness Rating', key: 'firmness', suffix: ' / 10', sub: '1-10 ILD Ergonomic Scale' },
    { label: 'Support Grade', key: 'supportLevel', sub: 'Spinal Resistance' },
    { label: 'Cooling Index', key: 'coolingRating', suffix: ' / 5', sub: 'Convective Airflow' },
    { label: 'Pressure Relief', key: 'pressureReliefRating', suffix: ' / 5', sub: 'Surface Contouring' },
    { label: 'Motion Isolation', key: 'motionIsolationRating', suffix: ' / 5', sub: 'Kinetic Damping' },
    { label: 'Key Features', key: 'keyTechnologies', isArray: true, sub: 'Engineered Layers' },
    { label: 'Ideal Sleeping Positions', key: 'idealPositions', isArray: true, sub: 'Posture Compatibility' },
    { label: 'Quality Certifications', key: 'certifications', isArray: true, sub: 'Global Standards' }
  ];

  const steps = [
    { label: "Decoding optical coordinate frame...", icon: <Cpu className="w-4 h-4" /> },
    { label: "Generating skeletal neural landmarks...", icon: <Sparkles className="w-4 h-4" /> },
    { label: "Measuring shoulder tilt & hip geometry...", icon: <Eye className="w-4 h-4" /> },
    { label: "Mapping 5-point support load zones...", icon: <ShieldCheck className="w-4 h-4" /> }
  ];

  // Run snappy analysis when modal opens
  useEffect(() => {
    if (!isOpen || !capturedCanvas || !preferences) return;

    setPhase('analyzing');
    setActiveTab('recommendations');
    setAnalysisProgress(0);
    setAnalysisStepIndex(0);
    setBodyProfile(null);
    setRecommendations([]);
    setDebugCanvasUrl('');

    const totalDuration = 1300; // Snappy 1.3s calculation
    const intervalTime = 30;
    const increment = (intervalTime / totalDuration) * 100;

    const timer = setInterval(() => {
      setAnalysisProgress((prev) => {
        const next = prev + increment;
        if (next >= 100) {
          clearInterval(timer);
          return 100;
        }
        return next;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [isOpen, capturedCanvas, preferences]);

  useEffect(() => {
    const stepIdx = Math.min(Math.floor((analysisProgress / 100) * steps.length), steps.length - 1);
    setAnalysisStepIndex(stepIdx);
  }, [analysisProgress, steps.length]);

  // Execute MediaPipe calculation upon reaching 100%
  useEffect(() => {
    if (analysisProgress < 100 || !capturedCanvas || !preferences || phase !== 'analyzing') return;

    const executeAnalysis = setTimeout(() => {
      try {
        let debugCanvas = processedCanvasRef.current;
        if (!debugCanvas) {
          debugCanvas = document.createElement('canvas');
        }

        let actualLandmarks = landmarks;
        if (isSimulator || !actualLandmarks) {
          actualLandmarks = getMockLandmarks(simulatorPosture);
        }

        const profile = analyzeMediaPipePosture(actualLandmarks, capturedCanvas, debugCanvas);
        const recs = calculateRecommendations(profile, preferences);
        const debugUrl = debugCanvas.toDataURL('image/jpeg');

        setBodyProfile(profile);
        setRecommendations(recs);
        setDebugCanvasUrl(debugUrl);
        setPhase('results');
      } catch (err) {
        console.error('Error during modal posture analysis:', err);
      }
    }, 150);

    return () => clearTimeout(executeAnalysis);
  }, [analysisProgress, capturedCanvas, preferences, isSimulator, simulatorPosture, landmarks, phase]);

  if (!isOpen) return null;

  const toggleImageView = (id: string, view: 'photo' | 'crossSection') => {
    setActiveImageView(prev => ({ ...prev, [id]: view }));
  };

  const getPressureColor = (status: string) => {
    switch (status) {
      case 'high-pressure': return 'bg-rose-500';
      case 'moderate': return 'bg-amber-500';
      default: return 'bg-emerald-500';
    }
  };

  const getPressureBadgeClass = (status: string) => {
    switch (status) {
      case 'high-pressure': return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'moderate': return 'bg-amber-50 text-amber-700 border-amber-200';
      default: return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  const getPressureLabel = (status: string) => {
    switch (status) {
      case 'high-pressure': return 'High Load';
      case 'moderate': return 'Moderate';
      default: return 'Optimal';
    }
  };

  const primaryMatch = recommendations[0];
  const runnerUps = recommendations.slice(1, 4);

  const firmnessScore = bodyProfile?.calculatedFirmnessScore || 6.5;
  const firmnessCategory = firmnessScore >= 7 
    ? 'Firm / Orthopaedic' 
    : firmnessScore >= 5 
      ? 'Medium-Firm' 
      : 'Plush / Cushioning';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
        >
          {/* Modal Header */}
          <div className="bg-slate-950 text-white px-5 sm:px-7 py-3.5 flex items-center justify-between border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#194983] to-blue-600 flex items-center justify-center text-white shadow-md">
                <Sparkles className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-white leading-tight">
                  {phase === 'analyzing' ? 'Analyzing Posture & Biometrics' : 'Hayleys Sleep Prescription'}
                </h3>
                <p className="text-[10px] sm:text-[11px] text-slate-400 font-light">
                  {preferences?.customerName 
                    ? `Personalized match for ${preferences.customerName}`
                    : 'Deterministic Biomechanical Posture & Mattress Recommendation'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {phase === 'results' && (
                <>
                  <button
                    onClick={() => setIsReportModalOpen(true)}
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-bold transition-all cursor-pointer shadow-md"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Report</span>
                  </button>

                  <button
                    onClick={() => {
                      onRetake();
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retake</span>
                  </button>
                </>
              )}

              <button
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-all cursor-pointer ml-1"
                title="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tab Navigation (Results vs Compare) */}
          {phase === 'results' && (
            <div className="bg-slate-900 px-5 sm:px-7 py-2 flex items-center justify-between border-b border-slate-800 text-xs shrink-0">
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveTab('recommendations')}
                  className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'recommendations'
                      ? 'bg-[#194983] text-white shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Prescribed Matches</span>
                </button>

                <button
                  onClick={() => setActiveTab('compare')}
                  className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'compare'
                      ? 'bg-[#194983] text-white shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 text-sky-400" />
                  <span>Compare Models</span>
                  {compareList.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                      {compareList.length}
                    </span>
                  )}
                </button>
              </div>

              {activeTab === 'compare' && compareList.length > 0 && (
                <button
                  onClick={onClearCompare}
                  className="text-[11px] text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>
          )}

          {/* Modal Content */}
          <div className="flex-grow overflow-y-auto bg-slate-50">
            {phase === 'analyzing' ? (
              /* Phase 1: Rapid Neural Calculation Animation */
              <div className="min-h-[420px] flex flex-col items-center justify-center p-8 text-center space-y-8 bg-slate-950 text-white">
                <div className="relative w-32 h-32 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border border-slate-800" />
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                    className="absolute inset-1 rounded-full border-2 border-[#4A90E2] border-t-transparent"
                  />
                  <motion.div 
                    animate={{ rotate: -360 }}
                    transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
                    className="absolute inset-4 rounded-full border border-amber-400/40 border-b-transparent"
                  />
                  <div className="text-xl font-bold tracking-wider font-mono text-amber-300">
                    {Math.round(analysisProgress)}%
                  </div>
                </div>

                <div className="space-y-2 max-w-sm">
                  <div className="flex items-center justify-center gap-2 text-sm font-bold text-slate-200">
                    <span className="text-amber-400">{steps[analysisStepIndex]?.icon}</span>
                    <span>{steps[analysisStepIndex]?.label}</span>
                  </div>
                  <p className="text-xs text-slate-500 font-light">
                    Calculating spinal plumb deviation and 5-zone load distribution client-side.
                  </p>
                </div>

                <div className="w-full max-w-xs h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                  <div 
                    className="h-full bg-gradient-to-r from-[#194983] via-[#4A90E2] to-amber-400 transition-all duration-75"
                    style={{ width: `${analysisProgress}%` }}
                  />
                </div>

                <canvas ref={processedCanvasRef} className="hidden" />
              </div>
            ) : activeTab === 'compare' ? (
              /* Phase 2 (Tab B): Side-by-Side Comparison Matrix inside Modal */
              <div className="p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-4">
                  <div>
                    <h4 className="text-lg font-black text-slate-900">
                      Side-by-Side Mattress Comparison
                    </h4>
                    <p className="text-xs text-slate-500 font-light">
                      Compare specs, firmness levels, cooling indices, and internal construction side-by-side.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('recommendations')}
                    className="self-start sm:self-auto text-xs font-bold text-[#194983] hover:underline cursor-pointer"
                  >
                    ← Back to Recommendations
                  </button>
                </div>

                {compareList.length === 0 ? (
                  <div className="border-2 border-dashed border-slate-200 rounded-3xl p-10 text-center max-w-md mx-auto space-y-4 bg-white">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mx-auto text-[#194983]">
                      <Layers className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h5 className="text-sm font-bold text-slate-900">No Mattresses in Comparison</h5>
                      <p className="text-xs text-slate-500 font-light">
                        Click the <strong>"+ Compare"</strong> button on any recommended model to compare features side-by-side.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
                      <button
                        onClick={() => setActiveTab('recommendations')}
                        className="px-4 py-2 rounded-xl bg-[#194983] hover:bg-[#133867] text-white text-xs font-bold cursor-pointer transition-all"
                      >
                        Browse Recommended Mattresses
                      </button>

                      {onOpenCatalogue && (
                        <button
                          onClick={() => {
                            onOpenCatalogue();
                            onClose();
                          }}
                          className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-1.5"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-[#194983]" />
                          <span>Full Catalogue</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#0c2444] text-white">
                          <th className="p-4 text-xs font-bold uppercase tracking-wider text-slate-300 w-1/4">
                            Specifications
                          </th>
                          {compareList.map((mattress) => {
                            const assets = getMattressAsset(mattress.id);
                            return (
                              <th key={mattress.id} className="p-4 text-center relative w-1/4 min-w-[180px] border-l border-white/10">
                                <button
                                  onClick={() => onRemoveFromCompare(mattress.id)}
                                  className="absolute top-3 right-3 p-1 rounded-full bg-white/10 hover:bg-rose-500 text-white transition-all cursor-pointer"
                                  title="Remove"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                                
                                <div className="w-16 h-12 rounded-xl overflow-hidden mx-auto mb-2 border border-white/20">
                                  <img src={assets.photo} alt={mattress.name} className="w-full h-full object-cover" />
                                </div>

                                <span className="px-2 py-0.5 rounded-full bg-[#4A90E2]/20 text-[#4A90E2] text-[9px] font-mono font-bold uppercase">
                                  {mattress.category}
                                </span>
                                <h5 className="text-sm font-black text-white mt-1">{mattress.name}</h5>
                                <span className="text-[11px] text-slate-300 font-semibold block mt-0.5">
                                  {mattress.thickness}
                                </span>
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {compareFeatures.map((feat) => (
                          <tr key={feat.label} className="border-b border-slate-100 hover:bg-slate-50/70 transition-all text-xs">
                            <td className="p-3.5 font-bold text-slate-800 bg-slate-50/50">
                              <div>{feat.label}</div>
                              {feat.sub && (
                                <span className="text-[10px] font-normal text-slate-400 block mt-0.5">{feat.sub}</span>
                              )}
                            </td>
                            {compareList.map((mattress) => {
                              const val = (mattress as any)[feat.key];
                              return (
                                <td key={mattress.id + feat.key} className="p-3.5 text-center text-slate-600 font-light border-l border-slate-100">
                                  {feat.isArray ? (
                                    <div className="flex flex-wrap justify-center gap-1">
                                      {(val as string[]).map((v) => (
                                        <span key={v} className="px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-[10px] font-medium text-slate-700">
                                          {v}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="font-bold text-slate-900">
                                      {val}{feat.suffix || ''}
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              /* Phase 2 (Tab A): Complete Recommendations Presented Right in Modal */
              <div className="p-6 sm:p-8 space-y-8">
                
                {/* Comparison Bar Shortcut if items are selected */}
                {compareList.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 to-[#194983] text-white flex flex-wrap items-center justify-between gap-3 shadow-md">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-amber-400" />
                      <span className="text-xs font-bold">
                        {compareList.length} mattress{compareList.length > 1 ? 'es' : ''} added to comparison
                      </span>
                    </div>
                    <button
                      onClick={() => setActiveTab('compare')}
                      className="px-3.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-all cursor-pointer"
                    >
                      Compare Side-by-Side →
                    </button>
                  </div>
                )}

                {/* 1. Biometric Diagnostic Summary Card */}
                {bodyProfile && (
                  <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      
                      {/* Left Metrics */}
                      <div className="lg:col-span-7 space-y-5">
                        <div className="p-4.5 rounded-2xl bg-gradient-to-r from-blue-50/90 via-indigo-50/40 to-slate-50 border border-blue-100 space-y-1.5">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <span className="text-[11px] font-black text-[#194983] uppercase tracking-wider block">
                              Biometric Summary
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#194983] text-white text-[10px] font-bold">
                              Target Feel: {firmnessCategory}
                            </span>
                          </div>
                          <h4 className="text-xl sm:text-2xl font-black text-slate-900">
                            Target Firmness Score: <span className="text-[#194983]">{firmnessScore.toFixed(1)} / 10</span>
                          </h4>
                          <p className="text-xs text-slate-600 font-light leading-relaxed">
                            Your posture profile benefits most from a <strong className="text-slate-900 font-bold">{firmnessCategory}</strong> sleeping surface.
                          </p>
                        </div>

                        {/* 3 Posture Stat Chips */}
                        <div className="grid grid-cols-3 gap-2.5">
                          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                            <span className="text-[9px] text-slate-400 uppercase font-bold block">Spine Alignment</span>
                            <span className="text-xs font-bold text-slate-800 capitalize mt-0.5 block">
                              {bodyProfile.spineAlignmentRating}
                            </span>
                          </div>

                          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                            <span className="text-[9px] text-slate-400 uppercase font-bold block">Shoulder Balance</span>
                            <span className="text-xs font-bold text-slate-800 capitalize mt-0.5 block">
                              {bodyProfile.shoulderAlignmentRating}
                            </span>
                          </div>

                          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                            <span className="text-[9px] text-slate-400 uppercase font-bold block">Body Morphology</span>
                            <span className="text-xs font-bold text-slate-800 capitalize mt-0.5 block">
                              {bodyProfile.bodyType}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right 2D Optical Posture Viewer */}
                      <div className="lg:col-span-5 bg-slate-950 text-white rounded-2xl p-3.5 border border-slate-800 space-y-2.5 shadow-md flex flex-col justify-between">
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="font-bold text-[#4A90E2] uppercase tracking-wider">
                            Calibrated Posture Scan
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[9px]">
                            2D Optical Plumb
                          </span>
                        </div>
                        <div className="rounded-xl overflow-hidden bg-slate-900 border border-slate-800 h-[220px] sm:h-[250px] flex items-center justify-center p-1">
                          {debugCanvasUrl ? (
                            <img 
                              src={debugCanvasUrl} 
                              alt="2D Calibrated Posture Scan" 
                              className="w-full h-full object-contain" 
                            />
                          ) : (
                            <span className="text-xs text-slate-400">Scan Loaded</span>
                          )}
                        </div>
                      </div>

                    </div>

                    {/* 5-Zone Body Weight Distribution Bar: Full Text Wrapping */}
                    {bodyProfile.pressureZones && bodyProfile.pressureZones.length > 0 && (
                      <div className="space-y-3 pt-4 border-t border-slate-100">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <h5 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                            5-Zone Body Weight Distribution
                          </h5>
                          <span className="text-[10px] text-slate-500 font-light">
                            Calculated ergonomic load points and biomechanical support outcomes
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                          {bodyProfile.pressureZones.map((zone, idx) => (
                            <div 
                              key={zone.name} 
                              className="p-3 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col justify-between space-y-2"
                            >
                              <div className="space-y-1">
                                <div className="flex items-start justify-between gap-1">
                                  <span className="text-[9px] font-mono font-bold text-slate-400 uppercase">Zone {idx + 1}</span>
                                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-md border shrink-0 ${getPressureBadgeClass(zone.status)}`}>
                                    {getPressureLabel(zone.status)}
                                  </span>
                                </div>
                                <h6 className="text-[11px] font-bold text-slate-900 leading-snug break-words">
                                  {zone.name}
                                </h6>
                              </div>

                              <div className="space-y-1.5 pt-1">
                                <div className="flex items-baseline justify-between text-xs">
                                  <span className="text-[10px] text-slate-500 font-medium">Load:</span>
                                  <span className="text-sm font-black text-[#194983]">{zone.loadPercentage}%</span>
                                </div>
                                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full ${getPressureColor(zone.status)} rounded-full`}
                                    style={{ width: `${Math.min(zone.loadPercentage * 2.8, 100)}%` }}
                                  />
                                </div>
                                {zone.description && (
                                  <p className="text-[10px] text-slate-500 font-light leading-tight pt-1 break-words">
                                    {zone.description}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  </div>
                )}

                {/* 2. Top Recommended Hayleys Match Card */}
                {primaryMatch && (() => {
                  const mattress = primaryMatch.mattress;
                  const assets = getMattressAsset(mattress.id);
                  const currentView = activeImageView[mattress.id] || 'photo';
                  const displayImage = currentView === 'photo' ? assets.photo : assets.crossSection;
                  const isCompared = compareList.some(m => m.id === mattress.id);

                  return (
                    <div className="bg-white rounded-3xl border-2 border-[#4A90E2] overflow-hidden shadow-xl space-y-0">
                      {/* Card Header Banner */}
                      <div className="bg-gradient-to-r from-[#194983] via-[#2566b4] to-[#4A90E2] text-white px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-amber-300" />
                          <span className="text-xs sm:text-sm font-black tracking-wide uppercase">
                            ⭐ #1 Top Recommended Match ({primaryMatch.matchPercentage}% Match Score)
                          </span>
                        </div>
                        <span className="px-3 py-0.5 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-bold border border-white/20">
                          {mattress.category} Series
                        </span>
                      </div>

                      {/* Card Body Grid */}
                      <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                        
                        {/* Image Preview */}
                        <div className="lg:col-span-5 space-y-3">
                          <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-900/5 border border-slate-200 flex items-center justify-center p-2 group">
                            <img
                              src={displayImage}
                              alt={mattress.name}
                              className="w-full h-full object-contain group-hover:scale-103 transition-transform duration-300"
                            />

                            {/* View Switcher Overlay Pills */}
                            <div className="absolute top-3 right-3 flex items-center bg-black/60 backdrop-blur-md p-0.5 rounded-xl border border-white/20 text-[10px]">
                              <button
                                onClick={() => toggleImageView(mattress.id, 'photo')}
                                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                                  currentView === 'photo' ? 'bg-[#4A90E2] text-white shadow-xs' : 'text-white/80 hover:text-white'
                                }`}
                              >
                                Mattress
                              </button>
                              <button
                                onClick={() => toggleImageView(mattress.id, 'crossSection')}
                                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                                  currentView === 'crossSection' ? 'bg-[#4A90E2] text-white shadow-xs' : 'text-white/80 hover:text-white'
                                }`}
                              >
                                Cross Section
                              </button>
                            </div>

                            <button
                              onClick={() => setZoomImage({ title: `${mattress.name} (${currentView === 'photo' ? 'Exterior' : 'Layers'})`, src: displayImage })}
                              className="absolute bottom-3 right-3 p-1.5 rounded-lg bg-black/50 hover:bg-black/75 text-white backdrop-blur-sm transition-all cursor-pointer"
                              title="Zoom Image"
                            >
                              <Maximize2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex justify-between items-center text-xs text-slate-500">
                            <span>Thickness: <strong className="text-slate-800">{mattress.thickness}</strong></span>
                            <span>Warranty: <strong className="text-slate-800">{mattress.warranty}</strong></span>
                          </div>
                        </div>

                        {/* Match Description & Spec Bars */}
                        <div className="lg:col-span-7 space-y-4">
                          <div>
                            <span className="text-[11px] font-bold text-[#194983] uppercase tracking-wider block mb-1">
                              {mattress.category} Series • {mattress.supportLevel}
                            </span>
                            <h4 className="text-2xl sm:text-3xl font-black text-slate-950">
                              {mattress.name}
                            </h4>
                            <p className="text-xs sm:text-sm text-slate-600 font-light leading-relaxed mt-1.5">
                              {mattress.description}
                            </p>
                          </div>

                          {/* 3 Core Calibrated Rating Bars */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                            <div className="space-y-1">
                              <div className="flex justify-between text-[11px]">
                                <span className="text-slate-500 font-medium">Firmness</span>
                                <strong className="text-slate-800 font-bold">{mattress.firmness} / 10</strong>
                              </div>
                              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                <div className="h-full bg-[#194983] rounded-full" style={{ width: `${(mattress.firmness / 10) * 100}%` }} />
                              </div>
                              <span className="text-[9px] text-slate-400 block truncate">{mattress.supportLevel}</span>
                            </div>

                            <div className="space-y-1">
                              <div className="flex justify-between text-[11px]">
                                <span className="text-slate-500 font-medium">Airflow & Cooling</span>
                                <strong className="text-slate-800 font-bold">{mattress.coolingRating} / 5</strong>
                              </div>
                              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                <div className="h-full bg-sky-500 rounded-full" style={{ width: `${(mattress.coolingRating / 5) * 100}%` }} />
                              </div>
                              <span className="text-[9px] text-slate-400 block truncate">Thermal Convection</span>
                            </div>

                            <div className="space-y-1">
                              <div className="flex justify-between text-[11px]">
                                <span className="text-slate-500 font-medium">Motion Isolation</span>
                                <strong className="text-slate-800 font-bold">{mattress.motionIsolationRating} / 5</strong>
                              </div>
                              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${(mattress.motionIsolationRating / 5) * 100}%` }} />
                              </div>
                              <span className="text-[9px] text-slate-400 block truncate">Zero Disturbance</span>
                            </div>
                          </div>

                          {/* Biomechanical Rationale */}
                          <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-1">
                            <h5 className="text-xs font-bold text-[#194983] flex items-center gap-1.5">
                              <ShieldCheck className="w-4 h-4 text-[#194983]" />
                              Biomechanical Recommendation:
                            </h5>
                            <p className="text-xs text-slate-700 font-light leading-relaxed">
                              {primaryMatch.reasons?.[0] || mattress.whyMatchExplain}
                            </p>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <button
                              onClick={() => onAddToCompare(mattress)}
                              className={`px-4 py-2 rounded-xl font-bold text-xs transition-all flex items-center gap-2 cursor-pointer ${
                                isCompared
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                                  : 'bg-[#194983] text-white hover:bg-[#133867] shadow-md'
                              }`}
                            >
                              {isCompared ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                              <span>{isCompared ? 'Remove from Compare' : 'Add to Compare'}</span>
                            </button>

                            <button
                              onClick={() => setSelectedDerivation(primaryMatch)}
                              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-[#194983]/10 text-[#194983] font-bold text-xs border border-slate-200 transition-all flex items-center gap-2 cursor-pointer"
                            >
                              <Calculator className="w-4 h-4" />
                              <span>Why this {primaryMatch.matchPercentage}% Score?</span>
                            </button>

                            <button
                              onClick={() => setSelectedMattress(mattress)}
                              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all flex items-center gap-2 cursor-pointer"
                            >
                              <Eye className="w-4 h-4 text-slate-500" />
                              <span>View Layers</span>
                            </button>

                            <button
                              onClick={() => setIsReportModalOpen(true)}
                              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                            >
                              <Download className="w-4 h-4" />
                              <span>Download PDF</span>
                            </button>
                          </div>

                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* 3. Runner-Up Alternative Matches */}
                {runnerUps.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <div>
                        <h4 className="text-lg font-black text-slate-900">
                          Alternative Evaluated Hayleys Models
                        </h4>
                        <span className="text-xs text-slate-500 font-light">
                          Scientifically ranked alternatives matching your biometric profile
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      {runnerUps.map((rec) => {
                        const mattress = rec.mattress;
                        const assets = getMattressAsset(mattress.id);
                        const currentView = activeImageView[mattress.id] || 'photo';
                        const displayImage = currentView === 'photo' ? assets.photo : assets.crossSection;
                        const isCompared = compareList.some(m => m.id === mattress.id);

                        return (
                          <div
                            key={mattress.id}
                            className="bg-white rounded-3xl border border-slate-200 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-all"
                          >
                            <div>
                              <div className="relative aspect-[16/10] bg-slate-900/5 overflow-hidden border-b border-slate-100 flex items-center justify-center p-2">
                                <img
                                  src={displayImage}
                                  alt={mattress.name}
                                  className="w-full h-full object-contain"
                                />
                                <div className="absolute top-2.5 left-2.5">
                                  <span className="px-2.5 py-0.5 rounded-full bg-[#194983] text-white text-[10px] font-extrabold uppercase">
                                    {rec.matchPercentage}% Match
                                  </span>
                                </div>
                              </div>

                              <div className="p-4 space-y-2.5">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <span className="text-[10px] font-bold text-[#194983] uppercase">{mattress.category} • {mattress.supportLevel}</span>
                                    <h5 className="text-sm font-black text-slate-900">{mattress.name}</h5>
                                  </div>
                                  <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                                    {mattress.firmness}/10
                                  </span>
                                </div>

                                {mattress.bestFor && (
                                  <p className="text-[11px] text-slate-600 font-light line-clamp-2">
                                    <strong className="text-slate-800 font-medium">Best for:</strong> {mattress.bestFor}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="p-4 pt-0 flex gap-2">
                              <button
                                onClick={() => onAddToCompare(mattress)}
                                className={`flex-1 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                  isCompared
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : 'bg-slate-100 hover:bg-[#194983] text-slate-700 hover:text-white'
                                }`}
                              >
                                {isCompared ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                                <span>{isCompared ? 'Compared' : '+ Compare'}</span>
                              </button>

                              <button
                                onClick={() => setSelectedMattress(mattress)}
                                className="py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            </div>

                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>

          {/* Layer Viewer Slideout */}
          {selectedMattress && (
            <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 relative"
              >
                <button
                  onClick={() => setSelectedMattress(null)}
                  className="absolute top-5 right-5 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="space-y-4">
                  {(() => {
                    const assets = getMattressAsset(selectedMattress.id);
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-900/5 border border-slate-200 relative flex items-center justify-center p-2">
                          <img src={assets.photo} alt={selectedMattress.name} className="w-full h-full object-contain" />
                          <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-bold">
                            Exterior
                          </span>
                        </div>
                        <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-900/5 border border-slate-200 relative flex items-center justify-center p-2">
                          <img src={assets.crossSection} alt={`${selectedMattress.name} Layers`} className="w-full h-full object-contain" />
                          <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-bold">
                            Cross Section
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  <div>
                    <span className="text-xs font-bold text-[#194983] uppercase tracking-wider">
                      {selectedMattress.category} Series • {selectedMattress.warranty}
                    </span>
                    <h3 className="text-xl font-black text-slate-900 mt-1">{selectedMattress.name}</h3>
                    <p className="text-xs text-slate-500 font-light mt-2 leading-relaxed">
                      {selectedMattress.description}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <h5 className="text-xs font-bold text-slate-900">Internal Structural Layers:</h5>
                    <div className="space-y-1.5">
                      {selectedMattress.layers.map((layer, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 font-medium">
                          {layer}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          )}

          {/* Image Zoom Preview */}
          {zoomImage && (
            <div className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
              <div className="relative max-w-4xl w-full bg-slate-900 rounded-3xl p-4 space-y-3 shadow-2xl border border-slate-800 max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center text-white px-2 shrink-0">
                  <span className="text-sm font-bold">{zoomImage.title}</span>
                  <button
                    onClick={() => setZoomImage(null)}
                    className="p-1.5 rounded-full hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="rounded-2xl overflow-y-auto max-h-[78vh] flex items-center justify-center bg-black p-2">
                  <img src={zoomImage.src} alt={zoomImage.title} className="max-w-full max-h-[75vh] w-auto h-auto object-contain" />
                </div>
              </div>
            </div>
          )}

          {/* Official Sleep Prescription Report Modal */}
          {bodyProfile && (
            <PrescriptionReportModal
              isOpen={isReportModalOpen}
              onClose={() => setIsReportModalOpen(false)}
              bodyProfile={bodyProfile}
              recommendations={recommendations}
              debugCanvasUrl={debugCanvasUrl}
              customerName={preferences?.customerName}
            />
          )}

          {/* Derivation Calculation Modal */}
          {bodyProfile && (
            <DerivationDetailModal
              recommendation={selectedDerivation}
              bodyProfile={bodyProfile}
              onClose={() => setSelectedDerivation(null)}
            />
          )}

        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default AssessmentResultsModal;
