import { useState } from 'react';
import Header from './components/Header';
import Hero from './sections/Hero';
import HowItWorks from './sections/HowItWorks';
import CameraScanner from './sections/CameraScanner';
import Comparison from './sections/Comparison';
import TechInfo from './sections/TechInfo';
import Footer from './sections/Footer';
import CatalogueViewerModal from './components/CatalogueViewerModal';
import AlgorithmExplainerModal from './components/AlgorithmExplainerModal';
import SplashScreen from './components/SplashScreen';
import PrivacyConsentModal from './components/PrivacyConsentModal';
import PWABadge from './components/PWABadge';
import AssessmentResultsModal from './components/AssessmentResultsModal';

import type { Mattress } from './types';
import type { UserPreferences } from './engine/recommendationEngine';

function App() {
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  
  // Canvas and calculation outputs
  const [capturedCanvas, setCapturedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [isAssessmentModalOpen, setIsAssessmentModalOpen] = useState<boolean>(false);
  const [isSimulator, setIsSimulator] = useState<boolean>(true);
  const [simulatorPosture, setSimulatorPosture] = useState<'neutral' | 'tilted' | 'curved'>('neutral');
  const [capturedLandmarks, setCapturedLandmarks] = useState<any[] | null>(null);
  const [retakeTrigger, setRetakeTrigger] = useState<number>(0);
  
  // Comparison deck
  const [compareList, setCompareList] = useState<Mattress[]>([]);

  // Modals state
  const [isCatalogueOpen, setIsCatalogueOpen] = useState<boolean>(false);
  const [isExplainerOpen, setIsExplainerOpen] = useState<boolean>(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState<boolean>(false);

  // Smooth scroll handler to target elements
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleStartAssessment = () => {
    scrollToSection('scanner');
  };

  const handleRetake = () => {
    setIsAssessmentModalOpen(false);
    setRetakeTrigger((prev) => prev + 1);
    scrollToSection('scanner');
  };

  const handleCloseAssessmentModal = () => {
    setIsAssessmentModalOpen(false);
    setRetakeTrigger((prev) => prev + 1);
  };

  // Called immediately when camera captures frame successfully
  const handleCaptureCompleted = (
    canvas: HTMLCanvasElement,
    prefs: UserPreferences,
    isSim: boolean,
    posture?: 'neutral' | 'tilted' | 'curved',
    landmarks?: any[]
  ) => {
    setCapturedCanvas(canvas);
    setPreferences(prefs);
    setIsSimulator(isSim);
    if (posture) setSimulatorPosture(posture);
    setCapturedLandmarks(landmarks || null);
    setIsAssessmentModalOpen(true);
    // Notice: NO erratic webpage auto-scrolling; popup modal presents analysis and results directly!
  };

  const handleAddToCompare = (mattress: Mattress) => {
    setCompareList((prev) => {
      const exists = prev.some((m) => m.id === mattress.id);
      if (exists) {
        // Remove
        return prev.filter((m) => m.id !== mattress.id);
      } else {
        // Add (Limit comparison to 3 models max)
        if (prev.length >= 3) {
          alert('You can compare a maximum of 3 mattresses at a time.');
          return prev;
        }
        return [...prev, mattress];
      }
    });
  };

  const handleRemoveFromCompare = (id: string) => {
    setCompareList((prev) => prev.filter((m) => m.id !== id));
  };

  const handleClearCompare = () => {
    setCompareList([]);
  };

  return (
    <div className="flex flex-col min-h-screen bg-brand-50/20 font-sans">
      {/* 0. Business Splash Screen on Initial Visit */}
      {showSplash && (
        <SplashScreen
          onStartAssessment={() => {
            setShowSplash(false);
            setTimeout(() => scrollToSection('scanner'), 150);
          }}
          onOpenCatalogue={() => setIsCatalogueOpen(true)}
          onOpenExplainer={() => setIsExplainerOpen(true)}
          onOpenPrivacy={() => setIsPrivacyOpen(true)}
        />
      )}

      {/* Hayleys Premium Header */}
      <Header 
        onStartAssessment={handleStartAssessment} 
        onOpenCatalogue={() => setIsCatalogueOpen(true)}
        onOpenExplainer={() => setIsExplainerOpen(true)}
        onOpenSplash={() => setShowSplash(true)}
        compareCount={compareList.length}
      />

      {/* Main Content Sections */}
      <main className="flex-grow pt-20">
        {/* 1. Hero Section */}
        <Hero 
          onStartAssessment={handleStartAssessment} 
          onOpenCatalogue={() => setIsCatalogueOpen(true)}
          onOpenExplainer={() => setIsExplainerOpen(true)}
        />

        {/* 2. How It Works Section */}
        <HowItWorks onOpenExplainer={() => setIsExplainerOpen(true)} />

        {/* 3. Interactive Camera Scanner Arena */}
        <div id="scanner" className="scroll-mt-28">
          <CameraScanner 
            onCaptureCompleted={handleCaptureCompleted} 
            onOpenPrivacy={() => setIsPrivacyOpen(true)}
            retakeTrigger={retakeTrigger}
          />
        </div>

        {/* 4. Comparison Section */}
        <Comparison
          compareList={compareList}
          onRemove={handleRemoveFromCompare}
          onClear={handleClearCompare}
          onOpenCatalogue={() => setIsCatalogueOpen(true)}
        />

        {/* 5. Sleep Science & Tech Info */}
        <TechInfo />
      </main>

      {/* Footer */}
      <Footer 
        onOpenCatalogue={() => setIsCatalogueOpen(true)}
        onOpenExplainer={() => setIsExplainerOpen(true)}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
      />

      {/* Dedicated In-Modal Biometric Analysis & Recommendations Presentation */}
      <AssessmentResultsModal
        isOpen={isAssessmentModalOpen}
        onClose={handleCloseAssessmentModal}
        capturedCanvas={capturedCanvas}
        preferences={preferences}
        isSimulator={isSimulator}
        simulatorPosture={simulatorPosture}
        landmarks={capturedLandmarks}
        compareList={compareList}
        onAddToCompare={handleAddToCompare}
        onRemoveFromCompare={handleRemoveFromCompare}
        onClearCompare={handleClearCompare}
        onRetake={handleRetake}
        onOpenCatalogue={() => setIsCatalogueOpen(true)}
      />

      {/* Interactive Catalogue Modal */}
      <CatalogueViewerModal
        isOpen={isCatalogueOpen}
        onClose={() => setIsCatalogueOpen(false)}
      />

      {/* Algorithm Science & Mathematical Derivation Modal */}
      <AlgorithmExplainerModal
        isOpen={isExplainerOpen}
        onClose={() => setIsExplainerOpen(false)}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
      />

      {/* Privacy Policy & Informed Consent Modal */}
      <PrivacyConsentModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
      />

      {/* PWA Update & Install Prompt Badge */}
      <PWABadge />
    </div>
  );
}

export default App;
