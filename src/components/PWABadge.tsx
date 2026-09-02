import { useState, useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Download, RefreshCw, X, Sparkles, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export default function PWABadge() {
  // Service Worker auto-update / reload hook
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      if (r) {
        console.log('[PWA] Service Worker registered successfully');
      }
    },
    onRegisterError(error) {
      console.error('[PWA] Service Worker registration failed:', error);
    },
  });

  // Native Install Prompt State
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallBanner, setShowInstallBanner] = useState<boolean>(false);
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [showIOSTip, setShowIOSTip] = useState<boolean>(false);

  useEffect(() => {
    // Check if running in standalone mode (already installed)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (isStandalone) {
      return;
    }

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIosDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
      // Show install prompt banner after a brief initial delay
      const timer = setTimeout(() => {
        setShowInstallBanner(true);
      }, 3000);
      return () => clearTimeout(timer);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowInstallBanner(false);
        setInstallPrompt(null);
      }
    } else if (isIOS) {
      setShowIOSTip(true);
    }
  };

  const closeToast = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  return (
    <>
      {/* 1. App Update / Offline Ready Notification */}
      {(needRefresh || offlineReady) && (
        <div
          role="alert"
          className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] sm:w-auto bg-brand-950/95 backdrop-blur-md text-white p-4 rounded-2xl shadow-2xl border border-brand-700/60 transition-all duration-300 animate-in fade-in slide-in-from-bottom-5"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 bg-brand-800/80 rounded-xl text-amber-400 mt-0.5 border border-brand-700/40">
              {needRefresh ? <RefreshCw className="w-5 h-5 animate-spin text-amber-400" /> : <Sparkles className="w-5 h-5 text-emerald-400" />}
            </div>

            <div className="flex-1 text-xs">
              <div className="font-semibold text-sm text-brand-100">
                {needRefresh ? 'New Version Available' : 'Offline Ready'}
              </div>
              <p className="text-brand-300 mt-0.5">
                {needRefresh
                  ? 'An update is available with new mattresses & algorithm enhancements.'
                  : 'App is cached and ready to work seamlessly offline.'}
              </p>

              <div className="flex items-center gap-2 mt-3">
                {needRefresh && (
                  <button
                    onClick={() => updateServiceWorker(true)}
                    className="px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-brand-950 font-bold text-xs rounded-lg transition-all shadow-md active:scale-95"
                  >
                    Update Now
                  </button>
                )}
                <button
                  onClick={closeToast}
                  className="px-3 py-1.5 bg-brand-800 hover:bg-brand-700 text-brand-200 text-xs rounded-lg transition-colors"
                >
                  Dismiss
                </button>
              </div>
            </div>

            <button
              onClick={closeToast}
              aria-label="Close"
              className="text-brand-400 hover:text-white p-1 rounded-lg hover:bg-brand-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Install App Floating Prompt */}
      {showInstallBanner && !needRefresh && (
        <div
          role="dialog"
          aria-label="Install Hayleys Sleep App"
          className="fixed bottom-5 left-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] sm:w-auto bg-gradient-to-br from-brand-900 via-brand-950 to-brand-900 backdrop-blur-md text-white p-4 rounded-2xl shadow-2xl border border-brand-700/60 transition-all duration-300 animate-in fade-in slide-in-from-bottom-5"
        >
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-brand-800/80 rounded-xl text-amber-400 border border-brand-700/50">
              <Download className="w-5 h-5" />
            </div>

            <div className="flex-1 text-xs">
              <div className="font-semibold text-sm text-brand-100 flex items-center gap-1.5">
                <span>Install Hayleys Sleep App</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-md">
                  PWA
                </span>
              </div>
              <p className="text-brand-300 mt-1">
                Install as a standalone app on your home screen for rapid camera access and offline recommendations.
              </p>

              <div className="flex items-center gap-2 mt-3">
                <button
                  onClick={handleInstallClick}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-brand-950 font-bold text-xs rounded-lg transition-all shadow-md active:scale-95"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Install App
                </button>
                <button
                  onClick={() => setShowInstallBanner(false)}
                  className="px-3 py-1.5 bg-brand-800 hover:bg-brand-700 text-brand-200 text-xs rounded-lg transition-colors"
                >
                  Maybe Later
                </button>
              </div>
            </div>

            <button
              onClick={() => setShowInstallBanner(false)}
              aria-label="Close"
              className="text-brand-400 hover:text-white p-1 rounded-lg hover:bg-brand-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 3. iOS Install Guide Modal */}
      {showIOSTip && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="bg-brand-950 border border-brand-700 text-white rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-bold text-brand-100 text-base">Install on iOS / Safari</h3>
              <button
                onClick={() => setShowIOSTip(false)}
                className="text-brand-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-brand-300 mb-4">
              To install this app on your iPhone or iPad:
            </p>
            <ol className="text-xs text-brand-200 space-y-2.5 list-decimal pl-4 mb-6">
              <li>Tap the <strong className="text-amber-400">Share</strong> button at the bottom of Safari (the box with an upward arrow).</li>
              <li>Scroll down and tap <strong className="text-amber-400">Add to Home Screen</strong>.</li>
              <li>Tap <strong className="text-amber-400">Add</strong> in the top right corner.</li>
            </ol>
            <button
              onClick={() => setShowIOSTip(false)}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-brand-950 font-bold text-sm rounded-xl transition-all"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
