'use strict';
const SITE='https://jarabacoa360.com';
const API='https://zsogwuzzouucjsrathop.supabase.co/rest/v1/';
const KEY='sb_publishable_OKO0kriAwknYmjY_3UF5ig_Gvfrk7z4';
const ID=/^p[a-zA-Z0-9-]{1,100}$/;
const TYPES={villas_renta:'Villa en renta',villas_venta:'Villa en venta',casas_renta:'Casa en alquiler',casas_venta:'Casa en venta',apartamentos_renta:'Apartamento en alquiler',apartamentos_venta:'Apartamento en venta',solares:'Solar en venta',servicios:'Servicio profesional',comercios:'Comercio',turismo:'Experiencia turística',mercado:'Artículo en venta',empleos:'Empleo'};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const str=x=>typeof x==='string'?x:'';
const url=id=>SITE+'/anuncios/'+encodeURIComponent(id)+'/';
const response=(statusCode,body,type='text/html; charset=utf-8',headers={})=>({statusCode,headers:{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers},body});
const unavailable=(status=404)=>response(status,'<!doctype html><html lang="es"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Anuncio no disponible</title><h1>'+ (status===404?'Anuncio no disponible':'Servicio temporalmente no disponible')+'</h1><a href="/">Volver a Jarabacoa 360</a></html>','text/html; charset=utf-8',status===404?{'X-Robots-Tag':'noindex'}:{'Retry-After':'60'});
async function read(table,params){
 const r=await fetch(API+table+'?'+new URLSearchParams(params),{headers:{apikey:KEY,Accept:'application/json'},signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('Public directory unavailable');
 const rows=await r.json();if(!Array.isArray(rows))throw Error('Invalid public directory');return rows;
}
async function listing(id){
 const filter={id:'eq.'+id,status:'eq.published',select:'id,status,data',limit:'1'};
 const [row]=await read('j360_listing_directory',filter);
 if(!row||row.status!=='published'||!row.data||!Object.hasOwn(TYPES,row.data.type))return null;
 // The directory enforces subscription visibility; the existing anonymous table
 // policy additionally controls access to the full photo gallery.
 const [full]=await read('j360_listings',filter);
 if(!full||full.status!=='published'||!full.data||full.data.type!==row.data.type)return null;
 return full.data;
}
function photos(d){return [...new Set([d.image,...(Array.isArray(d.photos)?d.photos:[])].filter(v=>typeof v==='string'&&(https(v)||dataImage(v))))].slice(0,10);}
function https(v){try{const u=new URL(v,SITE);return u.protocol==='https:'&&(v.startsWith('https://')||v.startsWith('/')&&!v.startsWith('//'))?u.href:null;}catch{return null;}}
function dataImage(v){return /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(v)&&v.length<=5500000;}
function photoUrl(id,v,i){return https(v)||SITE+'/anuncios/'+encodeURIComponent(id)+'/foto/'+i;}
function jsonld(x){return JSON.stringify(x).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');}
function page(id,d){
 const name=str(d.name).trim(), kind=TYPES[d.type], place=str(d.location).trim()||'Jarabacoa', description=str(d.description), details=str(d.details);
 const clean=v=>str(v).replace(/\s+/g,' ').trim();
 const norm=v=>clean(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[.,;:!?]+$/,'');
 const category=clean(d.category);
 const services={'arquitectura':'Diseño arquitectónico','electricista':'Electricista','plomero':'Plomero','sistema de seguridad':'Sistemas de seguridad','instalador de motor de puerta':'Motores de portones','instalador de camaras':'Instalación de cámaras'};
 const service=d.type==='servicios';
 const restaurant=d.type==='comercios'&&norm(category).includes('restaurante');
 const subject=restaurant?'Restaurante':service&&category?(services[norm(category)]||category):kind;
 const locality=clean(d.location)||'Jarabacoa';
 const area=/jarabacoa/i.test(locality)?'Jarabacoa':locality;
 const topic=subject+' en '+area;
 const same=norm(name)===norm(kind)||norm(name)===norm(category)||norm(name)===norm(subject);
 const shortName=clean(name).replace(/[.,;:!?]+$/,'');
 const headline=service?(same?topic:topic+' | '+shortName):(same?topic:shortName+' | '+topic);
 const title=headline.length<=60?headline:topic.length<=60?topic:topic.slice(0,60).replace(/\s+\S*$/,'');
 const featureText=['villas_renta','casas_renta','apartamentos_renta'].includes(d.type)?[[d.capacity,'huéspedes'],[d.bedrooms,'habitaciones'],[d.beds,'camas'],[d.baths,'baños']].filter(([n])=>Number.isFinite(Number(n))&&Number(n)>0).map(([n,label])=>Number(n)+' '+label).join(', '):'';
 const original=clean(description);
 const uniqueDetails=clean(details)&&![norm(category),norm(description),norm(kind)].includes(norm(details))?clean(details):'';
 const contextText=service?'Consulta directamente con '+shortName+' sobre el servicio, disponibilidad y cotización en Jarabacoa 360.':'Consulta la ficha, las características y la disponibilidad directamente con el anunciante en Jarabacoa 360.';
 const snippets=[topic+'.',original,uniqueDetails,featureText?featureText+'.':'',contextText].filter(Boolean);
 const complete=snippets.join(' ').replace(/\s+/g,' ');
 const summary=complete.length>160?complete.slice(0,157).replace(/\s+\S*$/,'')+'…':complete;
 const menu=restaurant&&Array.isArray(d.menu)?d.menu.slice(0,30):[];
 const groups=new Map();
 for(const p of menu){if(!p||typeof p.name!=='string')continue;const k=str(p.category)||'Platos principales';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p);}
 const menuHtml=restaurant?'<section><h2>Menú del restaurante</h2>'+(d.hours?'<p>Horario: '+esc(d.hours)+'</p>':'')+[...groups].map(([k,items])=>'<h3>'+esc(k)+'</h3>'+items.map(p=>'<article style="border-bottom:1px solid #e4eae5;padding:12px 0">'+(dataImage(p.image||'')?'<img loading="lazy" style="width:90px;height:90px;object-fit:cover;border-radius:8px" src="'+esc(p.image)+'" alt="'+esc(p.name)+'">':'')+'<h4>'+esc(p.name)+'</h4><p>'+esc(p.description)+'</p><b>'+esc(Number.isFinite(Number(p.price))?new Intl.NumberFormat('es-DO',{style:'currency',currency:p.currency==='USD'?'USD':'DOP'}).format(Number(p.price)):'Consultar precio')+'</b></article>').join('')).join('')+(!groups.size?'<p>Menú todavía no publicado.</p>':'')+'</section>':'';
 const canonical=url(id), images=photos(d).map((v,i)=>photoUrl(id,v,i));
 const cover=images[0]||SITE+'/assets/perf/hero-v1.webp';
 const stay=['villas_renta','casas_renta','apartamentos_renta'].includes(d.type);
 const rawPrice=str(d.price).trim();
 const priceAmount=/^\d[\d,]*(?:\.\d+)?$/.test(rawPrice)?Number(rawPrice.replace(/,/g,'')):null;
 const generalPrice=priceAmount!==null&&Number.isFinite(priceAmount)?new Intl.NumberFormat('es-DO',{style:'currency',currency:d.currency==='USD'?'USD':'DOP'}).format(priceAmount):rawPrice;
 const price=stay&&Number(d.nightlyPrice)>0?new Intl.NumberFormat('es-DO',{style:'currency',currency:d.currency==='USD'?'USD':'DOP'}).format(Number(d.nightlyPrice))+' / noche':generalPrice||'Precio a consultar';
 const features=stay?[[d.capacity,'huéspedes'],[d.bedrooms,'habitaciones'],[d.beds,'camas'],[d.baths,'baños']].filter(([n])=>Number.isFinite(Number(n))&&Number(n)>0).map(([n,label])=>'<span>'+esc(Number(n))+' '+label+'</span>').join(''):'';
 const schema={'@context':'https://schema.org','@type':'WebPage',name:title,description:summary,url:canonical,inLanguage:'es-DO',isPartOf:{'@type':'WebSite',name:'Jarabacoa 360',url:SITE+'/'}};
 if(images.length)schema.image=images;
 const gallery=images.map((img,i)=>'<img '+(i?'loading="lazy"':'fetchpriority="high"')+' decoding="async" src="'+esc(img)+'" alt="'+esc(name+' — foto '+(i+1))+'">').join('');
 return '<!doctype html><html lang="es-DO"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><meta name="description" content="'+esc(summary)+'"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="'+esc(canonical)+'"><link rel="icon" href="/icon.svg"><meta property="og:type" content="website"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(summary)+'"><meta property="og:url" content="'+esc(canonical)+'"><meta property="og:image" content="'+esc(cover)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+esc(title)+'"><meta name="twitter:description" content="'+esc(summary)+'"><meta name="twitter:image" content="'+esc(cover)+'"><script type="application/ld+json">'+jsonld(schema)+'</script><style>*{box-sizing:border-box}body{margin:0;color:#173c2b;background:#f7f9f7;font:16px system-ui,sans-serif}header{background:white;border-bottom:1px solid #e4eae5;padding:18px 5%}a{color:#216747}header a{text-decoration:none;font-weight:800;font-size:22px}main{max-width:1050px;margin:auto;padding:28px 18px 60px}h1{font-size:clamp(28px,5vw,44px);line-height:1.15;margin:12px 0}.tag{color:#216747;font-weight:700}.gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:22px 0}.gallery img{width:100%;height:240px;object-fit:cover;border-radius:14px}.gallery img:first-child{grid-column:1/-1;height:clamp(220px,46vw,480px)}.body{background:white;border:1px solid #e4eae5;padding:24px;border-radius:18px}.price{font-size:24px;font-weight:800}.features{display:flex;flex-wrap:wrap;gap:12px}.features span{background:#edf5ee;border-radius:8px;padding:8px}.copy{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65}.btn{display:inline-block;background:#216747;color:white;text-decoration:none;padding:14px 20px;border-radius:10px;font-weight:700}footer{padding:20px;text-align:center}@media(max-width:600px){.gallery img{height:145px}.body{padding:18px}}</style></head><body><header><a href="/">JARABACOA <b>360</b></a></header><main><nav><a href="/">Inicio</a> / '+esc(kind)+'</nav><p class="tag">'+esc(kind)+'</p><h1>'+esc(name)+'</h1><p>⌖ '+esc(place)+'</p>'+(gallery?'<div class="gallery">'+gallery+'</div>':'')+'<section class="body"><div class="price">'+esc(price)+'</div><div class="features">'+features+'</div><h2>Acerca de esta publicación</h2><p class="copy">'+esc(description)+'</p>'+(details&&details!==description?'<p class="copy">'+esc(details)+'</p>':'')+'<p class="copy">'+esc(contextText)+'</p>'+menuHtml+'<a class="btn" href="/?anuncio='+encodeURIComponent(id)+'">'+(stay?'Consultar disponibilidad':'Ver detalles y contactar')+'</a></section></main><footer><a href="/">Explora más publicaciones en Jarabacoa 360</a></footer></body></html>';
}
async function sitemap(){
 const entries=[];
 for(let offset=0;offset<50000;offset+=500){
  const rows=await read('j360_listing_directory',{status:'eq.published',select:'id,type:data->>type',order:'id.asc',limit:'500',offset:String(offset)});
  for(const r of rows){if(ID.test(r.id)&&Object.hasOwn(TYPES,r.type))entries.push('<url><loc>'+esc(url(r.id))+'</loc></url>');}
  if(rows.length<500)break;
  if(offset===49500)throw Error('Sitemap limit');
 }
 return response(200,'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+entries.join('')+'</urlset>','application/xml; charset=utf-8');
}
exports.handler=async event=>{
 if(!['GET','HEAD'].includes(event.httpMethod))return response(405,'Method not allowed','text/plain',{Allow:'GET, HEAD'});
 const q={...(event.queryStringParameters||{})};
 const paths=[event.path,event.rawUrl,event.headers?.['x-nf-original-path']].filter(Boolean).map(p=>{try{return new URL(p,SITE).pathname}catch{return ''}});
 for(const p of paths){
  if(p==='/sitemap-anuncios.xml'||p==='/.netlify/functions/public-listing/sitemap.xml'){q.mode='sitemap';break;}
  const m=/^\/(?:anuncios|\.netlify\/functions\/public-listing)\/(p[a-zA-Z0-9-]{1,100})(?:\/foto\/([0-9]))?\/?$/.exec(p);
  if(m){q.id=m[1];q.mode=m[2]===undefined?'listing':'photo';q.i=m[2];break;}
 }
 try{
  if(q.mode==='sitemap')return await sitemap();
  const id=q.id;if(!ID.test(id||''))return unavailable();
  const d=await listing(id);if(!d||!str(d.name).trim())return unavailable();
  if(q.mode==='photo'){
   if(!/^[0-9]$/.test(q.i||''))return unavailable();
   const v=photos(d)[Number(q.i)];if(!v)return unavailable();
   const external=https(v);if(external)return response(302,'','text/plain',{Location:external});
   const m=/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/i.exec(v);
   if(!m||!dataImage(v))return unavailable();
   return {...response(200,m[2],m[1]),isBase64Encoded:true};
  }
  return response(200,page(id,d));
 }catch(e){console.error('Public listing SEO unavailable');return unavailable(503);}
};
