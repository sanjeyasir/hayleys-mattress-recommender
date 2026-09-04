import { useState, useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Download, RefreshCw, X, Sparkles, Smartphone, Share2, PlusSquare, Compass } from 'lucide-react';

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
  const [isIOSChrome, setIsIOSChrome] = useState<boolean>(false);
  const [showInstallGuide, setShowInstallGuide] = useState<boolean>(false);
  const [activeGuideTab, setActiveGuideTab] = useState<'ios-chrome' | 'ios-safari' | 'android'>('ios-chrome');

  useEffect(() => {
    // Check if running in standalone mode (already installed)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (isStandalone) {
      return;
    }

    // Detect iOS (iPhone, iPad, iPod)
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    
    // Detect Chrome on iOS (CriOS) vs Safari
    const isChromeOnIos = isIosDevice && /crios/.test(userAgent);

    setIsIOS(isIosDevice);
    setIsIOSChrome(isChromeOnIos);
    if (isChromeOnIos) {
      setActiveGuideTab('ios-chrome');
    } else if (isIosDevice) {
      setActiveGuideTab('ios-safari');
    } else {
      setActiveGuideTab('android');
    }

    // On iOS WebKit, 'beforeinstallprompt' is NEVER fired by Apple.
    // Therefore, we proactively show the install banner after 2.5 seconds on iOS devices!
    const isDismissed = sessionStorage.getItem('hayleys_pwa_banner_dismissed') === 'true';
    if (isIosDevice && !isDismissed) {
      const timer = setTimeout(() => {
        setShowInstallBanner(true);
      }, 2500);
      return () => clearTimeout(timer);
    }

    // On Android / Desktop Chromium: listen for standard beforeinstallprompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
      if (!isDismissed) {
        const timer = setTimeout(() => {
          setShowInstallBanner(true);
        }, 2500);
        return () => clearTimeout(timer);
      }
    };

    // Listen for custom trigger from Header / Menu / Footer "Install App" button
    const handleOpenPwaTrigger = async () => {
      if (installPrompt) {
        try {
          await installPrompt.prompt();
          const { outcome } = await installPrompt.userChoice;
          if (outcome === 'accepted') {
            setShowInstallBanner(false);
            setInstallPrompt(null);
          }
        } catch (err) {
          console.error('Error invoking prompt from trigger:', err);
          setShowInstallGuide(true);
        }
      } else {
        setShowInstallGuide(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('open-pwa-install', handleOpenPwaTrigger);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('open-pwa-install', handleOpenPwaTrigger);
    };
  }, [installPrompt]);

  const handleInstallClick = async () => {
    if (installPrompt) {
      try {
        await installPrompt.prompt();
        const { outcome } = await installPrompt.userChoice;
        if (outcome === 'accepted') {
          setShowInstallBanner(false);
          setInstallPrompt(null);
        }
      } catch (err) {
        console.error('Error invoking native install prompt:', err);
        setShowInstallGuide(true);
      }
    } else {
      setShowInstallGuide(true);
    }
  };

  const handleDismissBanner = () => {
    setShowInstallBanner(false);
    sessionStorage.setItem('hayleys_pwa_banner_dismissed', 'true');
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
          className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] sm:w-auto bg-slate-950/95 backdrop-blur-md text-white p-4 rounded-2xl shadow-2xl border border-slate-800 transition-all duration-300 animate-in fade-in slide-in-from-bottom-5"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 bg-slate-800 rounded-xl text-amber-400 mt-0.5 border border-slate-700">
              {needRefresh ? <RefreshCw className="w-5 h-5 animate-spin text-amber-400" /> : <Sparkles className="w-5 h-5 text-emerald-400" />}
            </div>

            <div className="flex-1 text-xs">
              <div className="font-semibold text-sm text-slate-100">
                {needRefresh ? 'New Version Available' : 'Offline Ready'}
              </div>
              <p className="text-slate-300 mt-0.5">
                {needRefresh
                  ? 'An update is available with new mattresses & algorithm enhancements.'
                  : 'App is cached and ready to work seamlessly offline.'}
              </p>

              <div className="flex items-center gap-2 mt-3">
                {needRefresh && (
                  <button
                    onClick={() => updateServiceWorker(true)}
                    className="px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs rounded-lg transition-all shadow-md active:scale-95 cursor-pointer"
                  >
                    Update Now
                  </button>
                )}
                <button
                  onClick={closeToast}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>

            <button
              onClick={closeToast}
              aria-label="Close"
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Install App Floating Banner (Works on iOS Chrome, iOS Safari, Android, Desktop) */}
      {showInstallBanner && !needRefresh && (
        <div
          role="dialog"
          aria-label="Install Hayleys Sleep App"
          className="fixed bottom-20 lg:bottom-5 left-4 sm:left-5 z-50 max-w-sm w-[calc(100vw-2rem)] sm:w-auto bg-gradient-to-br from-[#0c2444] via-[#133560] to-[#0c2444] backdrop-blur-md text-white p-4 sm:p-4.5 rounded-2xl shadow-2xl border border-blue-400/30 transition-all duration-300 animate-in fade-in slide-in-from-bottom-5"
        >
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-blue-500/20 rounded-xl text-amber-400 border border-blue-400/30 shrink-0">
              <Download className="w-5 h-5 text-[#4A90E2]" />
            </div>

            <div className="flex-1 text-xs">
              <div className="font-bold text-sm text-white flex items-center gap-1.5 flex-wrap">
                <span>Install Hayleys Sleep App</span>
                <span className="text-[9px] uppercase font-extrabold tracking-wider px-1.5 py-0.5 bg-amber-400/20 text-amber-300 border border-amber-400/40 rounded-md">
                  {isIOSChrome ? 'iPhone Chrome' : isIOS ? 'iPhone PWA' : 'Fast PWA'}
                </span>
              </div>
              <p className="text-blue-100/80 mt-1 text-[11px] leading-relaxed">
                Add to your home screen for instant camera posture scanning, offline catalogue, and fast access.
              </p>

              <div className="flex items-center gap-2 mt-3">
                <button
                  onClick={handleInstallClick}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Install App</span>
                </button>
                <button
                  onClick={handleDismissBanner}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/15 text-white/90 text-xs rounded-xl transition-colors cursor-pointer"
                >
                  Maybe Later
                </button>
              </div>
            </div>

            <button
              onClick={handleDismissBanner}
              aria-label="Close"
              className="text-white/60 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 3. Comprehensive Installation Guide Modal (Specialized for iPhone Chrome & Safari) */}
      {showInstallGuide && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-950 border border-slate-800 text-white rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-2xl animate-in zoom-in-95 space-y-4">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-[#4A90E2] flex items-center justify-center border border-blue-400/30">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-white text-base">Install Hayleys Sleep App</h3>
                  <p className="text-[11px] text-slate-400">Add directly to your mobile home screen</p>
                </div>
              </div>
              <button
                onClick={() => setShowInstallGuide(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Device / Browser Switcher Tabs */}
            <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-[11px] font-bold">
              <button
                onClick={() => setActiveGuideTab('ios-chrome')}
                className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center ${
                  activeGuideTab === 'ios-chrome'
                    ? 'bg-[#194983] text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Chrome on iPhone
              </button>
              <button
                onClick={() => setActiveGuideTab('ios-safari')}
                className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center ${
                  activeGuideTab === 'ios-safari'
                    ? 'bg-[#194983] text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Safari on iPhone
              </button>
              <button
                onClick={() => setActiveGuideTab('android')}
                className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center ${
                  activeGuideTab === 'android'
                    ? 'bg-[#194983] text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Android / PC
              </button>
            </div>

            {/* Tab 1: Chrome on iPhone (CriOS) Specific Guide */}
            {activeGuideTab === 'ios-chrome' && (
              <div className="space-y-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                  <Compass className="w-4 h-4" />
                  <span>Instructions for Google Chrome on iOS</span>
                </div>
                <ol className="text-xs text-slate-200 space-y-2.5 list-decimal pl-4 leading-relaxed">
                  <li>
                    Tap the <strong className="text-white">Share</strong> icon in the top right corner of the address bar (or tap the <strong className="text-white">•••</strong> menu button at the bottom-right and select <strong className="text-white">Share...</strong>).
                  </li>
                  <li>
                    In the iOS share sheet, scroll down and tap <strong className="text-amber-400 font-bold">Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong className="text-amber-400 font-bold">Add</strong> in the top-right corner to finish installing.
                  </li>
                </ol>
                <div className="p-2.5 rounded-xl bg-blue-950/50 border border-blue-800/40 text-[11px] text-blue-200/90 flex items-start gap-2">
                  <Share2 className="w-4 h-4 text-[#4A90E2] shrink-0 mt-0.5" />
                  <span>Works seamlessly as a standalone app with full camera and offline features!</span>
                </div>
              </div>
            )}

            {/* Tab 2: Safari on iPhone Specific Guide */}
            {activeGuideTab === 'ios-safari' && (
              <div className="space-y-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                  <Share2 className="w-4 h-4" />
                  <span>Instructions for Apple Safari</span>
                </div>
                <ol className="text-xs text-slate-200 space-y-2.5 list-decimal pl-4 leading-relaxed">
                  <li>
                    Tap the <strong className="text-white">Share</strong> icon (the square with an upward arrow) at the bottom toolbar of Safari.
                  </li>
                  <li>
                    Scroll down and tap <strong className="text-amber-400 font-bold">Add to Home Screen</strong> <PlusSquare className="w-3.5 h-3.5 inline text-amber-400 ml-0.5" />.
                  </li>
                  <li>
                    Tap <strong className="text-amber-400 font-bold">Add</strong> in the top right corner.
                  </li>
                </ol>
              </div>
            )}

            {/* Tab 3: Android / PC */}
            {activeGuideTab === 'android' && (
              <div className="space-y-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                  <Smartphone className="w-4 h-4" />
                  <span>Android Chrome & Desktop Chrome / Edge</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Tap the <strong className="text-white">Install</strong> prompt in your browser menu (or three dots <strong className="text-white">⋮</strong> menu → <strong className="text-emerald-400">Install app / Add to Home screen</strong>).
                </p>
              </div>
            )}

            {/* CTA Button */}
            <button
              onClick={() => setShowInstallGuide(false)}
              className="w-full py-3 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md"
            >
              Got it, Close Guide
            </button>
          </div>
        </div>
      )}
    </>
  );
}

