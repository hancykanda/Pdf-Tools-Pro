import Link from 'next/link';
import type { CvCountry, CvLocale } from '@/lib/cv/countries';
import { cvUi } from '@/lib/cv/locales';
import { CV_TOOLS, cvToolUrl, type CvTool } from '@/lib/cv/urls';
import { CV_TOOL_ICONS } from './CvShell';

/**
 * Tool navigation bar for every CV page: plain server-rendered links so every
 * pill works immediately on slow connections, before any JS hydrates.
 * When country/locale are passed (most pages) the active pill is highlighted
 * server-side; when omitted (hub + a few tools) a tiny inline script highlights
 * the active pill after hydration without gating navigation.
 */
export function CvToolNav({
  country: countryProp,
  locale: localeProp,
  current,
  className = '',
}: {
  country?: CvCountry;
  locale?: CvLocale;
  current?: CvTool;
  className?: string;
}) {
  const fallbackCountry: CvCountry = countryProp ?? 'tz';
  const fallbackLocale: CvLocale = localeProp ?? 'sw';
  // Always use English tool labels for server-rendered fallback pills when no locale is passed;
  // the inline script rewires hrefs to the visitor's cookie/path locale pre-hydration.
  const ui = cvUi(localeProp ?? 'en');
  const activeTool = current;

  const autoScript = countryProp && localeProp ? '' : `(function(){function init(){var c=(document.cookie.match(/(?:^|; )cv-pref=([^;]*)/)||[])[1]||'';var parts=c.split('|'),ct='',lc='';for(var i=0;i<parts.length;i++){if(parts[i].indexOf('c=')===0)ct=parts[i].slice(2);if(parts[i].indexOf('l=')===0)lc=parts[i].slice(2);}var p=location.pathname.split('/');if(!ct&&p[1]==='cv'&&p[2])ct=p[2];if(!ct)ct='tz';if(!lc)lc=ct==='tz'?'sw':'en';var seg=p[3]||'';var nav=document.getElementById('cv-tool-nav');if(!nav||!nav.dataset.zvAuto){nav.dataset.zvAuto='1';nav.querySelectorAll('a[data-tool]').forEach(function(a){var tool=a.getAttribute('data-tool');var params=new URLSearchParams(location.search);params.set('lang',lc);var prefix='/cv/'+ct+'/';a.href=prefix+tool+'?'+params.toString();if(tool===seg)a.setAttribute('aria-current','page');});}}if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',init);}else{init();}})();`;

  return (
    <nav
      id="cv-tool-nav"
      aria-label={ui.toolNav.label}
      className={`sticky top-16 z-30 -mx-4 border-y border-[#ecd8e1] bg-white/95 px-4 py-2.5 shadow-[0_2px_10px_rgba(92,6,50,0.06)] backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 ${className}`}
    >
      <script dangerouslySetInnerHTML={{ __html: autoScript }} />
      <ul className="flex flex-nowrap items-center gap-1.5 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {CV_TOOLS.map((tool) => {
          const active = activeTool === tool;
          const Icon = CV_TOOL_ICONS[tool];
          return (
            <li key={tool} className="shrink-0">
              <Link
                href={cvToolUrl(fallbackCountry, tool, fallbackLocale)}
                data-tool={tool}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-10 cursor-pointer touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'border-[#5c0632] bg-[#5c0632] text-white shadow-sm'
                    : 'border-[#dcc3cf] bg-white text-[#3a2030] hover:border-[#c8a45c] hover:bg-[#fbf2f5] hover:text-[#5c0632]'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#f3d9a4]' : 'text-[#8a6b7b]'}`} aria-hidden="true" />
                {ui.tools[tool].name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
