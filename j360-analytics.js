/* Jarabacoa 360: GA4, consentimiento básico. Activar solo después de deshabilitar la medición mejorada automática en este flujo. */
(function () {
  'use strict';
  const ENABLED = false;
  const ID = 'G-JCLKVZ2BR6';
  const KEY = 'j360_analytics_consent_v1';
  if (!ENABLED || !['jarabacoa360.com','www.jarabacoa360.com'].includes(location.hostname) || /^\/admin(?:[/.]|$)/i.test(location.pathname)) return;
  let started = false, allowed = false;
  function preference() { try { return localStorage.getItem(KEY); } catch (_) { return null; } }
  function save(value) { try { localStorage.setItem(KEY,value); } catch (_) {} }
  function begin() {
    if (started) return;
    started = true; allowed = true;
    window['ga-disable-'+ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js',new Date());
    let ref = '';
    try { ref = new URL(document.referrer).origin + '/'; } catch (_) {}
    gtag('config',ID,{allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname,page_referrer:ref,page_title:'Jarabacoa 360'});
    const s = document.createElement('script'); s.async=true; s.src='https://www.googletagmanager.com/gtag/js?id='+ID; document.head.append(s);
  }
  function track(event, type) {
    if (!allowed || !started || typeof window.gtag !== 'function') return;
    if (!['view_listing','view_accommodation','view_service','contact_whatsapp','contact_phone','contact_email','booking_request_click'].includes(event)) return;
    const types=['casas_renta','apartamentos_renta','villas_renta','casas_venta','apartamentos_venta','villas_venta','solares','servicios','restaurantes','comercios','turismo','empleos','mercado'];
    const params = types.includes(type) ? {listing_type:type} : {};
    window.gtag('event',event,params);
  }
  function choose(value) {
    save(value);
    if(value==='yes') { if(started){allowed=true;window['ga-disable-'+ID]=false;window.gtag('consent','update',{analytics_storage:'granted'});} else begin(); }
    else { allowed=false; window['ga-disable-'+ID]=true; if(started) window.gtag('consent','update',{analytics_storage:'denied'}); }
    document.getElementById('j360AnalyticsNotice')?.remove();
  }
  function notice() {
    if(document.getElementById('j360AnalyticsNotice')) return;
    const b=document.createElement('section'); b.id='j360AnalyticsNotice'; b.setAttribute('aria-label','Preferencias de estadísticas');
    b.style.cssText='position:fixed;bottom:12px;left:12px;right:12px;max-width:460px;z-index:1000;margin:auto;padding:15px;background:white;color:#17221d;border:1px solid #dce5df;border-radius:12px;box-shadow:0 6px 24px #0003;font:14px system-ui,sans-serif';
    const p=document.createElement('p');p.textContent='Usamos Google Analytics para entender las visitas y mejorar Jarabacoa 360. Las estadísticas son opcionales. Puedes cambiar tu elección cuando quieras.';p.style.margin='0 0 10px';b.append(p);
    for(const [label,value] of [['Aceptar estadísticas','yes'],['Rechazar','no']]) {const btn=document.createElement('button');btn.type='button';btn.textContent=label;btn.style.cssText='padding:9px 12px;margin:3px;border:1px solid #087443;border-radius:7px;background:'+(value==='yes'?'#087443;color:white':'white;color:#087443');btn.onclick=()=>choose(value);b.append(btn);}
    document.body.append(b);
  }
  function init() {
    const footer=document.querySelector('footer');
    if(footer){const btn=document.createElement('button');btn.type='button';btn.textContent='Preferencias de estadísticas';btn.style.cssText='background:transparent;border:1px solid currentColor;border-radius:6px;padding:6px;margin:8px 16px;color:inherit';btn.onclick=notice;footer.append(btn);}
    const pref=preference();if(pref==='yes')begin();else if(pref!=='no')notice();
    document.addEventListener('click',function(e){
      const el=e.target instanceof Element?e.target.closest('a[href],button[onclick]'):null;if(!el)return;
      const href=el.getAttribute('href')||'';
      if(/^tel:/i.test(href))track('contact_phone');
      else if(/^mailto:/i.test(href))track('contact_email');
      else {try{const url=new URL(href,location.origin);if(['wa.me','api.whatsapp.com','web.whatsapp.com','whatsapp.com'].includes(url.hostname))track('contact_whatsapp');}catch(_){}}
      if(/^requestStay\(/.test(el.getAttribute('onclick')||''))track('booking_request_click');
    },true);
    if(typeof window.showDetails==='function'){
      const original=window.showDetails;
      window.showDetails=function(id,...args){
        try {const item=typeof listings!=='undefined'?listings.find(x=>x.id===id):null;if(item?.status==='published'&&!String(id).startsWith('s')){track('view_listing',item.type);if(['casas_renta','apartamentos_renta','villas_renta'].includes(item.type))track('view_accommodation',item.type);if(item.type==='servicios')track('view_service',item.type);}}catch(_){}
        return original.apply(this,[id,...args]);
      };
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
