// Small helpers shared by the pages: escaping, hash routes, search, and formulas set as text.
export const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function routeURL(route='/',params={}){
  const q=new URLSearchParams();
  for(const [k,v] of Object.entries(params))if(v!==''&&v!==null&&v!==undefined)q.set(k,String(v));
  return `#${route.startsWith('/')?route:`/${route}`}${q.size?`?${q}`:''}`;
}
export function parseRoute(hash){
  const raw=(hash||'#/').replace(/^#/,'');const i=raw.indexOf('?');
  return {path:i<0?raw:raw.slice(0,i),params:new URLSearchParams(i<0?'':raw.slice(i+1))};
}
export function searchMatch(item,q){return !q||q.trim().toLowerCase().split(/\s+/).every(word=>JSON.stringify(item).toLowerCase().includes(word));}

// Formulas are written as plain text with ^{…} and _{…} (or ^x, _x for one character) and are set
// in the serif face; single Latin letters are italic. No TeX engine is involved.
// A fraction's numerator or denominator gets parentheses unless it is a single symbol or a root.
const wrap=part=>/^[\p{L}\p{N}.|]+$/u.test(part)||/^√(?:\([^()]*\)|[\p{L}\p{N}]+)$/u.test(part)?part:`(${part})`;
const MACROS=[[/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,(match,top,bottom)=>`${wrap(top)}/${wrap(bottom)}`],[/\\(?:quad|qquad)(?![A-Za-z])/g,'  '],[/\\(?:left|right|big|Big|bigg|Bigg)(?![A-Za-z])/g,''],[/\\bmod(?![A-Za-z])/g,' mod '],[/\\lfloor/g,'⌊'],[/\\rfloor/g,'⌋'],[/\\lceil/g,'⌈'],[/\\rceil/g,'⌉'],[/\\square/g,'□'],[/\\operatorname\s*\{([^{}]*)\}/g,'$1'],[/\\(?:mathrm|text)\s*\{([^{}]*)\}/g,'$1'],[/\\mathbb\s*Z/g,'ℤ'],[/\\mathbb\s*Q/g,'ℚ'],[/\\mathbb\s*R/g,'ℝ'],[/\\mathbb\s*C/g,'ℂ'],[/\\mathbb\s*F/g,'𝔽'],[/\\mathbb\s*N/g,'ℕ'],
 [/\s*\\pmod\s*\{([^{}]*)\}/g,' (mod $1)'],[/\s*\\pmod\s+(\S+)/g,' (mod $1)'],[/\\sqrt\s*\{([^{}]{2,})\}/g,'√($1)'],[/\\sqrt\s*\{([^{}])\}/g,'√$1'],[/\\sqrt\s*(\S)/g,'√$1'],
 [/\\tilde\s*O/g,'Õ'],[/\\sum/g,'∑'],[/\\prod/g,'∏'],[/\\(gcd|lcm|ln|log|exp|deg|ord|mod|sin|cos|arcsin)(?![A-Za-z])/g,'$1'],[/\\sim/g,'∼'],[/\\mid/g,'∣'],[/\\nmid/g,'∤'],
 [/\\le(?:q)?(?![A-Za-z])/g,'≤'],[/\\ge(?:q)?(?![A-Za-z])/g,'≥'],[/\\ne(?:q)?(?![A-Za-z])/g,'≠'],[/\\cdot/g,'·'],[/\\times/g,'×'],[/\\to(?![A-Za-z])/g,'→'],[/\\in(?![A-Za-z])/g,'∈'],[/\\infty/g,'∞'],
 [/\\equiv/g,'≡'],[/\\approx/g,'≈'],[/\\ll/g,'≪'],[/\\gg/g,'≫'],[/\\[,;! ]/g,' '],[/\\\{/g,'{'],[/\\\}/g,'}']];
const MATH_NAMES=new Set(['ln','log','exp','mod','gcd','lcm','deg','ord','sin','cos','tan','det','max','min','lim','sup','inf','poly','rank','pmod','and','or','if','for','sgn','tr','li','dim','ker','im','id','bit','bits']);
export function mathHTML(source){
 let s=String(source??'').trim();
 // Inner commands first: repeat until nothing changes (a \\frac may contain a \\sqrt{…}).
 for(let round=0,previous;round<4&&previous!==s;round++){previous=s;for(const [pattern,replacement] of MACROS)s=s.replace(pattern,replacement);}
 s=escapeHTML(s);
 for(let previous;previous!==s;){previous=s;s=s.replace(/\^\{([^{}]*)\}/g,'<sup>$1</sup>').replace(/_\{([^{}]*)\}/g,'<sub>$1</sub>');}
 s=s.replace(/\^([A-Za-z0-9α-ωΑ-Ω∞×*+−′])/g,'<sup>$1</sup>').replace(/_([A-Za-z0-9α-ωΑ-Ω])/g,'<sub>$1</sub>');
 // Variables are italic: a single letter, or a short lowercase product such as bxy; names of
 // functions (ln, gcd, mod, …) and upper-case abbreviations stay upright.
 return s.split(/(<[^>]+>)/).map(part=>part.startsWith('<')?part:part.replace(/(?<![A-Za-z&#])[A-Za-z]+(?![A-Za-z;])/g,run=>
  run.length===1||(/^[a-z]{2,4}$/.test(run)&&!MATH_NAMES.has(run))?[...run].map(c=>`<i>${c}</i>`).join(''):run)).join('');
}
// Short texts kept in JSON: $formula$, [text](#/route or https://…), **strong**; everything else is escaped.
export function inlineHTML(source){
 return String(source??'').split(/(\$\$[^$]+\$\$|\$[^$]+\$|\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/).map(part=>{
  if(part.startsWith('$$')&&part.endsWith('$$')&&part.length>4)return `<span class="math-display">${mathHTML(part.slice(2,-2))}</span>`;
  if(part.startsWith('$')&&part.endsWith('$')&&part.length>2)return `<span class="math">${mathHTML(part.slice(1,-1))}</span>`;
  const link=part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
  if(link&&/^(?:#\/|https?:\/\/)/.test(link[2]))return `<a href="${escapeHTML(link[2])}"${link[2].startsWith('http')?' target="_blank" rel="noopener noreferrer"':''}>${inlineHTML(link[1])}</a>`;
  if(part.startsWith('**')&&part.endsWith('**')&&part.length>4)return `<strong>${inlineHTML(part.slice(2,-2))}</strong>`;
  return escapeHTML(part);
 }).join('');
}
// Prose with exponents and indices written as ^{…}, _{…} (or _x after a letter): escaped, with
// <sup>/<sub>; letters stay upright, unlike formulas.
export function proseHTML(source){
 let s=escapeHTML(source);
 for(let previous;previous!==s;){previous=s;s=s.replace(/\^\{([^{}]*)\}/g,'<sup>$1</sup>').replace(/_\{([^{}]*)\}/g,'<sub>$1</sub>');}
 return s.replace(/(?<=[A-Za-z])_([A-Za-z0-9])(?![A-Za-z0-9])/g,'<sub>$1</sub>');
}
