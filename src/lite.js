// Decides once, before any shader is built, whether this device needs the lighter shaders
const Q=new URLSearchParams(location.search);
export const PHONE=Q.has('phone')||(matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches);
let gpu='';try{const g=document.createElement('canvas').getContext('webgl');const e=g.getExtension('WEBGL_debug_renderer_info');gpu=String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER));const l=g.getExtension('WEBGL_lose_context');if(l)l.loseContext();}catch(e){}
export const LITE=PHONE||Q.has('lite')||(/intel/i.test(gpu)&&!/\barc\b.*\b[ab]\d{3}/i.test(gpu));
