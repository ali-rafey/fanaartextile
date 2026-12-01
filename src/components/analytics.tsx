import Script from "next/script";
import MetaPixelEvents from "@/components/analytics/meta-pixel-events";
import Tracker from "@/components/analytics/tracker";
import { SITE_HOST } from "@/lib/seo";
import { META_PIXEL_ID } from "@/lib/meta-pixel";

/**
 * Measurement layer.
 *
 * - Meta pixel: audience building and conversion attribution for Meta ads.
 * - First-party tracker: the bot-filtered numbers behind /admin/analytics.
 * - Google Analytics 4: optional, driven by NEXT_PUBLIC_GA4_ID.
 *
 * The pixel and the tracker only run on the live host (SITE_HOST) and never in
 * the admin portal, so local development, Vercel previews and the owner's own
 * admin sessions don't pollute ad audiences or the numbers.
 */

const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID;

// Meta's standard base code, wrapped in two guards. Meta's <noscript> image
// fallback is deliberately left out: it can't be kept off the admin portal or
// preview deployments, and with JavaScript off the "visitors" it counts are
// overwhelmingly crawlers.
const META_PIXEL_SNIPPET = `
(function (w, d) {
  if (w.location.host !== ${JSON.stringify(SITE_HOST)}) return;
  if (w.location.pathname.indexOf("/admin") === 0) return;
  !function(f,b,e,v,n,t,s)
  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(w, d,'script',
  'https://connect.facebook.net/en_US/fbevents.js');
  w.fbq.disablePushState = true;
  w.fbq('init', ${JSON.stringify(META_PIXEL_ID)});
  w.fbq('track', 'PageView');
})(window, document);
`;

export default function Analytics() {
  return (
    <>
      {GA4_ID ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA4_ID}');
            `}
          </Script>
        </>
      ) : null}

      <Script id="meta-pixel" strategy="afterInteractive">
        {META_PIXEL_SNIPPET}
      </Script>
      <MetaPixelEvents />
      <Tracker host={SITE_HOST} />
    </>
  );
}
