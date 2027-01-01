import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, EyeOff, Lock, HelpCircle, Scale, FileText } from 'lucide-react';

interface PrivacyConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyConsentModal: React.FC<PrivacyConsentModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="bg-white rounded-3xl w-full max-w-2xl h-[85vh] md:h-auto md:max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
        >
          {/* Header */}
          <div className="bg-slate-950 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-indigo-700 flex items-center justify-center text-white shadow-md">
                <ShieldCheck className="w-5 h-5 text-brand-300" />
              </div>
              <div>
                <h3 className="text-sm md:text-base font-extrabold tracking-wide text-white flex items-center gap-1.5">
                  Informed Consent & PDPA Statement
                </h3>
                <p className="text-[10px] text-slate-400 font-light">
                  Sri Lankan Personal Data Protection Act, No. 9 of 2022 Compliance
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-all cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-grow overflow-y-auto p-6 space-y-6 text-slate-700 bg-slate-50/50">
            
            {/* Core Legal Guarantee Alert */}
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex gap-3 text-xs text-emerald-800">
              <Lock className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-extrabold block mb-1">Local Edge Privacy Guarantee</strong>
                All calculations and image processing occur 100% locally in your web browser. 
                <strong> No images, live video streams, or raw biometric templates are transmitted to our servers or saved on disk.</strong>
              </div>
            </div>

            {/* Structured Sections */}
            <div className="space-y-5">
              
              {/* section 1 */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-brand-700" /> 1. Sri Lankan PDPA Compliance (No. 9 of 2022)
                </h4>
                <p className="text-xs font-light leading-relaxed text-slate-600">
                  Under <strong>Section 10</strong> of the Sri Lanka Personal Data Protection Act (PDPA), biometric data (such as joint coordinates and posture geometry) is classified as <strong>Sensitive Personal Data</strong>. The processing of such data is strictly prohibited unless the data subject (you) provides <strong>explicit, informed, and written/digital consent</strong>. This modal and the corresponding scanner checkbox serve as your legally aligned informed consent mechanism.
                </p>
              </div>

              {/* section 2 */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest flex items-center gap-1.5">
                  <EyeOff className="w-4 h-4 text-indigo-600" /> 2. Biometric Data Collection & Processing Scope
                </h4>
                <div className="space-y-2 text-xs font-light text-slate-600">
                  <p>
                    When you grant camera access, the <strong>Hayleys SleepMatch AI</strong> engine analyzes the camera stream frame-by-frame on your device:
                  </p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      <strong>Landmark Extraction:</strong> MediaPipe Vision detects skeletal landmark coordinates (shoulders, spine plumbline, and hips) locally in active browser memory.
                    </li>
                    <li>
                      <strong>Bilateral Symmetry Calculation:</strong> Converts raw pixel distances to structural angles (e.g. Shoulder Drop in degrees and Spine Coronal Curve in pixels).
                    </li>
                    <li>
                      <strong>Immediate Purging:</strong> Once calculation ends or you navigate away, the camera stream stops and all memory structures containing coordinate matrices are cleared. We do not store any photos.
                    </li>
                  </ul>
                </div>
              </div>

              {/* section 3 */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-emerald-600" /> 3. Data Protection and Zero-Retention
                </h4>
                <p className="text-xs font-light leading-relaxed text-slate-600">
                  Since the application works entirely in the client-side sandbox:
                  <br />
                  1. There is <strong>no database storage</strong> of your facial structures or skeletal images.
                  <br />
                  2. There is <strong>no tracking cookie</strong> or user profile linking your physical features to your identity.
                  <br />
                  3. The name and sleeping arrangement inputs are optionally stored in local session storage to personalize recommendations, and are never sent to external servers.
                </p>
              </div>

              {/* section 4 */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-amber-600" /> 4. Your Rights under the PDPA
                </h4>
                <div className="space-y-2 text-xs font-light text-slate-600">
                  <p>
                    As a Sri Lankan consumer, you hold clear rights under the Personal Data Protection Act:
                  </p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      <strong>Right to Withdraw Consent:</strong> You can withdraw consent at any time. Simply switch back to the "Simulator" mode, revoke browser camera permissions, or close the page.
                    </li>
                    <li>
                      <strong>Right to Object:</strong> You have the right to object to biometric processing. In such cases, please use the mathematical preset simulator to receive your recommendations.
                    </li>
                  </ul>
                </div>
              </div>

            </div>

            {/* Official Contact Info */}
            <div className="pt-4 border-t border-slate-200 space-y-2.5 text-[11px] text-slate-600 font-light">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 text-xs">
                <FileText className="w-3.5 h-3.5 text-brand-700" /> Contact our Data Protection Officer
              </div>
              <p>
                If you have any questions, concerns, or wish to exercise your rights, please contact:
              </p>
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1 text-xs text-slate-700">
                <div className="font-bold text-slate-900">Data Protection Officer</div>
                <div>Hayleys PLC</div>
                <div>No. 400, Deans Road, Colombo 10, Sri Lanka</div>
                <div className="pt-1">
                  <a href="mailto:dpo@hayleys.com" className="text-brand-700 underline font-semibold hover:text-brand-850">
                    dpo@hayleys.com
                  </a>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 italic leading-relaxed pt-1">
                Your trust matters deeply to us. This commitment to privacy reflects our identity as a responsible corporate citizen, that values people and integrity in everything we do.
              </p>
            </div>

          </div>

          {/* Footer */}
          <div className="bg-slate-950 text-slate-300 px-6 py-3 border-t border-slate-800 flex items-center justify-between text-xs">
            <span className="text-[10px] text-slate-400 font-light">
              PDPA Compliance Framework • Version 1.0 (August 2026)
            </span>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold transition-all cursor-pointer shadow-md"
            >
              Understand & Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default PrivacyConsentModal;
