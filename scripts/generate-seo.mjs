import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import ts from 'typescript';

const site = 'https://porfolio-ariel.vercel.app';
const data = JSON.parse(await readFile('src/data/portfolio-data.json', 'utf8'));
const source = await readFile('src/utils/translations.ts', 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { translations } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tr = (lang, key) => key.split('.').reduce((v,k)=>v?.[k], translations[lang]) ?? key;
const home = lang => lang === 'es' ? '/es/' : '/';
const projectPath = (lang,id) => home(lang) + 'projects/' + id + '/';
const langs = ['en','es'];
// This case study uses only the public summary in the uploaded CV, not private repository code.
const privateCase = {
 id:'real-time-ai-assistant',
 image:'/assets/ai-assistant.svg',
 technologies:['Next.js','TypeScript','WebRTC','PostgreSQL','Supabase','Redis','Docker','Jest','Playwright'],
 en: {title:'Real-Time AI Web Assistant & API Platform',shortDescription:'Private R&D · Full stack architecture and real-time AI',description:'Built a WebRTC conversational assistant with OpenAI Realtime and Groq, paired with a Chrome Manifest V3 extension. Designed a layered REST API using Next.js, Supabase and PostgreSQL with row-level security, temporary sessions and Redis rate limiting. Developed a containerized search service and automated tests. Source code is private.'},
 es: {title:'Asistente web de IA en tiempo real y plataforma API',shortDescription:'I+D privado · Arquitectura full stack e IA en tiempo real',description:'Desarrollé un asistente conversacional WebRTC con OpenAI Realtime y Groq, integrado con una extensión Chrome Manifest V3. Diseñé una API REST por capas con Next.js, Supabase y PostgreSQL, seguridad por filas, sesiones temporales y limitación de solicitudes con Redis. Implementé un servicio de búsqueda en Docker y pruebas automatizadas. El código fuente es privado.'}
};
const urls = [];
const pageTitle = {
 en: 'Ariel Almada | Junior Full Stack Developer in Argentina · TypeScript & Java',
 es: 'Ariel Almada | Desarrollador Full Stack junior en Argentina · TypeScript y Java'
};
const description = {
 en: 'Ariel Almada, Full Stack Developer in Argentina. Projects using Next.js, TypeScript, PostgreSQL, Java, Spring Boot, Docker and real-time AI. Explore my portfolio and resume.',
 es: 'Ariel Almada, desarrollador Full Stack en Argentina. Proyectos con Next.js, TypeScript, PostgreSQL, Java, Spring Boot, Docker e IA en tiempo real. Conocé mi portfolio y currículum.'
};
function metadata(lang, title, desc, path, alternate, image='/assets/foto_mia.jpeg', schema) {
 const en = lang==='en'?path:alternate, es=lang==='es'?path:alternate;
 return `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="author" content="Ariel Almada">
<link rel="canonical" href="${site+path}">
<link rel="alternate" hreflang="en" href="${site+en}">
<link rel="alternate" hreflang="es" href="${site+es}">
<link rel="alternate" hreflang="x-default" href="${site+en}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ariel Almada">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${site+path}">
<meta property="og:image" content="${site+encodeURI(image)}">
<meta property="og:locale" content="${lang==='es'?'es_AR':'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${site+encodeURI(image)}">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>`;
}
async function output(path, html) {
 const dir = resolve('dist', '.'+path);
 await mkdir(dir,{recursive:true});
 await writeFile(resolve(dir,'index.html'),html);
 urls.push(site+path);
}
const person = {'@type':'Person','@id':site+'/#ariel-almada',name:data.profile.name,url:site+'/',image:site+'/assets/foto_mia.jpeg',jobTitle:'Full Stack Developer',sameAs:['https://github.com/'+data.profile.github,data.profile.linkedin],knowsAbout:['Java','Spring Boot','TypeScript','React','Node.js','Docker','REST APIs','Next.js','PostgreSQL','Supabase','WebRTC','Artificial Intelligence']};
const template = await readFile('dist/index.html','utf8');
for (const lang of langs) {
 const other=lang==='en'?'es':'en';
 const title=pageTitle[lang], desc=description[lang];
 let html=template.replace(/<html[^>]*>/, `<html lang="${lang}" data-lang="${lang}" data-seo-page="true">`);
 html=html.replace(/<!-- SEO Meta Tags -->[\s\S]*?<!-- Fonts:/,metadata(lang,title,desc,home(lang),home(other),undefined,{'@context':'https://schema.org','@type':'ProfilePage',url:site+home(lang),mainEntity:person})+'\n<!-- Fonts:');
 html=html.replace(/<link rel="icon" type="image\/x-icon"[^>]*>/,'');
 html=html.replace(/(<([\w-]+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g, (m,start,tag,key,old,end)=>start+esc(tr(lang,key))+end);
 html=html.replace(/<span id="profile-name">[\s\S]*?<\/span>/, '<span id="profile-name">Ariel Almada</span>');
 html=html.replace(/<span class="hero-section__title--highlight" id="profile-title">[\s\S]*?<\/span>/, `<span class="hero-section__title--highlight" id="profile-title">${lang==='es'?'Desarrollador Full Stack':'Full Stack Developer'}</span>`);
 html=html.replace(/(<p class="hero-section__subtitle" id="profile-tagline">)[\s\S]*?<\/p>/,'$1'+esc(tr(lang,'hero.subtitle'))+'</p>');
 html=html.replace(/(<p class="hero-section__text" id="profile-bio">)[\s\S]*?<\/p>/,'$1'+esc(tr(lang,'hero.bio'))+'</p>');
 html=html.replace(/href="\.\/assets\/CV_/g,'href="/assets/CV_');
 html=html.replace(/(<a[^>]*id="lang-toggle"[^>]*href=")[^"]*"/,'$1'+home(other)+'"');
 html=html.replace(/(<span id="lang-label">)[^<]*/,'$1'+other.toUpperCase());
 const cases=[...data.projects,{...privateCase,...privateCase[lang]}];
 const cards=data.projects.map((p,i)=>`<article class="project-card ${i===0?'project-card--featured':'project-card--standard'}"><div class="project-card__image-wrapper"><img class="project-card__image" loading="lazy" decoding="async" src="${esc(p.image)}" alt="${esc(tr(lang,p.title))}"></div><div class="project-card__content"><h3 class="project-card__title"><a href="${projectPath(lang,p.id)}">${esc(tr(lang,p.title))}</a></h3><p class="project-card__intro">${esc(tr(lang,p.shortDescription))}</p><p>${esc(p.technologies.join(' · '))}</p><a class="btn btn--secondary" href="${projectPath(lang,p.id)}">${lang==='es'?'Ver proyecto':'View project'} →</a></div></article>`).join('\n');
 html=html.replace(/(<div class="projects__grid" id="projects-grid">)[\s\S]*?<\/div>/,'$1'+cards+'</div>');
 const caseLink = `<aside class="project-card__content seo-case"><h3>${esc(privateCase[lang].title)}</h3><p>${esc(privateCase[lang].shortDescription)}</p><a class="btn btn--secondary" href="${projectPath(lang,privateCase.id)}">${lang==='es'?'Ver caso técnico':'View case study'} →</a></aside>`;
 html=html.replace('<!-- Experience Timeline -->',`<div class="section-projects__inner" style="padding:0 1rem 2rem">${caseLink}</div>
<!-- Experience Timeline -->`);
 await output(home(lang),html);
 for (const p of cases) {
   const name=tr(lang,p.title), summary=tr(lang,p.shortDescription), detail=tr(lang,p.description), path=projectPath(lang,p.id);
   const schema={'@context':'https://schema.org','@type':'CreativeWork',name,description:detail,url:site+path,creator:{'@id':person['@id'],name:person.name},image:site+encodeURI(p.image),inLanguage:lang};
   const content=`<!doctype html><html lang="${lang}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">${metadata(lang,name+' | Ariel Almada',summary,path,projectPath(other,p.id),p.image,schema)}<link rel="stylesheet" href="/project-page.css"></head><body><header><a href="${home(lang)}">Ariel Almada</a><nav><a href="${projectPath(other,p.id)}" hreflang="${other}">${other==='es'?'Español':'English'}</a><a href="${home(lang)}#contact">${lang==='es'?'Contacto':'Contact'}</a></nav></header><main><a class="back" href="${home(lang)}#projects">← ${lang==='es'?'Todos los proyectos':'All projects'}</a><article><p class="eyebrow">${lang==='es'?'PORTFOLIO PROFESIONAL':'PROFESSIONAL PORTFOLIO'}</p><h1>${esc(name)}</h1><p class="lead">${esc(summary)}</p><img src="${esc(p.image)}" alt="${esc(name)}" decoding="async"><h2>${lang==='es'?'Descripción del proyecto':'Project overview'}</h2><p>${esc(detail)}</p><h2>${lang==='es'?'Tecnologías':'Technologies'}</h2><ul class="tags">${p.technologies.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul><div class="actions">${p.demoUrl&&/^https?:/.test(p.demoUrl)?'<a href="'+esc(p.demoUrl)+'" target="_blank" rel="noopener noreferrer">'+(lang==='es'?'Ver demo':'View demo')+'</a>':''}${p.repoUrl?'<a href="'+esc(p.repoUrl)+'" target="_blank" rel="noopener noreferrer">GitHub ↗</a>':''}<a href="/assets/CV_Ariel_Almada_${lang.toUpperCase()}.pdf" target="_blank" rel="noopener noreferrer">${lang==='es'?'Ver currículum':'View resume'}</a></div></article><footer><a href="${data.profile.linkedin}">LinkedIn</a> · <a href="https://github.com/${data.profile.github}">GitHub</a></footer></main></body></html>`;
   await output(path,content);
 }
}
await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'<url><loc>'+esc(u)+'</loc></url>').join('\n')+'\n</urlset>\n');
console.log('Generated '+urls.length+' crawlable pages and sitemap.');
