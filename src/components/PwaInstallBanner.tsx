import { useEffect, useState } from "react";
import { X, Download, Share } from "lucide-react";
import logo from "@/assets/eduself-logo.png";

const STORAGE_KEY = "eduself-pwa-banner-dismissed";

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  // @ts-ignore iOS
  window.navigator.standalone === true;

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

const PwaInstallBanner = () => {
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === "1") return;
    } catch {}

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BIPEvent);
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", handler);

    // Fallback: show banner for iOS/other browsers where BIP never fires
    const t = setTimeout(() => setVisible(true), 1200);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      clearTimeout(t);
    };
  }, []);

  const dismiss = () => {
    setVisible(false);
    try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch {}
  };

  const install = async () => {
    if (deferred) {
      await deferred.prompt();
      await deferred.userChoice;
      dismiss();
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-24 left-3 right-3 z-[60] max-w-md mx-auto lg:max-w-2xl">
      <div className="bg-card border-2 border-border rounded-2xl shadow-elevated p-3 flex items-center gap-3">
        <img src={logo} alt="EduSelf" className="w-12 h-12 rounded-xl shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-display font-black text-sm text-foreground">EduSelf ilovasini o'rnating</p>
          <p className="text-[11px] text-muted-foreground font-semibold leading-snug">
            {isIOS()
              ? <>Ulashish <Share className="inline w-3 h-3 -mt-0.5" /> → "Add to Home Screen"</>
              : "Tezroq va offline foydalanish uchun"}
          </p>
        </div>
        {deferred ? (
          <button onClick={install} className="btn-3d-green text-primary-foreground rounded-xl px-3 py-2 font-display font-black text-xs flex items-center gap-1">
            <Download className="w-3.5 h-3.5" /> O'rnatish
          </button>
        ) : null}
        <button onClick={dismiss} className="p-2 rounded-lg hover:bg-muted/60">
          <X className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>
    </div>
  );
};

export default PwaInstallBanner;
