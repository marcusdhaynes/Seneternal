// Measure the painted glyph, not the font's ascender/descender box.
export type GlyphBounds={actualBoundingBoxLeft:number;actualBoundingBoxRight:number;actualBoundingBoxAscent:number;actualBoundingBoxDescent:number};
export function centeredGlyphBaseline(m:GlyphBounds,x:number,y:number,scale=1){
 return {x:x+(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/(2*scale),y:y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/(2*scale)};
}
let context:CanvasRenderingContext2D|null=null;
export function centerCostGlyph(el:SVGTextElement,x:number,y:number){
 const style=getComputedStyle(el),size=parseFloat(style.fontSize);
 if(!Number.isFinite(size)||size<=0)return false;
 context??=document.createElement('canvas').getContext('2d');
 if(!context)return false;
 const scale=8;
 context.font=style.fontWeight+' '+size*scale+'px '+style.fontFamily;
 context.textAlign='left';context.textBaseline='alphabetic';
 const m=context.measureText(el.textContent??'');
 if(![m.actualBoundingBoxLeft,m.actualBoundingBoxRight,m.actualBoundingBoxAscent,m.actualBoundingBoxDescent].every(Number.isFinite)||m.actualBoundingBoxAscent+m.actualBoundingBoxDescent<=0)return false;
 const p=centeredGlyphBaseline(m,x,y,scale);
 el.setAttribute('text-anchor','start');el.setAttribute('dominant-baseline','alphabetic');
 el.setAttribute('x',String(p.x));el.setAttribute('y',String(p.y));el.removeAttribute('transform');
 return true;
}
// The exert marker in Lorcana API text is not a printable letter.
export function splitExertText(text:string){return text.split(/(\{E\})/gi).filter(Boolean).map(part=>({text:part,exert:/^\{E\}$/i.test(part)}));}
