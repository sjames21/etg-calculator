import React, { useEffect } from "react";

declare global {
  interface Window { adsbygoogle: any[]; }
}

type Props = {
  slot: string;
  style?: React.CSSProperties;
  className?: string;
};

let adsScriptInjected = false;

export default function AdSlot({ slot, style, className }: Props) {
  useEffect(() => {
    const client = import.meta.env.VITE_ADSENSE_CLIENT;
    if (client && !adsScriptInjected) {
      const existing = document.querySelector('script[src*="googlesyndication.com/pagead/js/adsbygoogle.js"]') as HTMLScriptElement | null;
      if (!existing) {
        const s = document.createElement("script");
        s.async = true;
        s.crossOrigin = "anonymous";
        s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1684224416438879`;
        document.head.appendChild(s);
      }
      adsScriptInjected = true;
    }
  }, []);

  useEffect(() => {
    try {
      // @ts-ignore
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {}
  });

  const client = import.meta.env.VITE_ADSENSE_CLIENT;

  return (
    <div className={className}>
      <ins
        className="adsbygoogle"
        style={style || { display: "block" }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
