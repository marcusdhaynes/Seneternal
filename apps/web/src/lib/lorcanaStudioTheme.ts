// Colors sampled from the six bands of the supplied Lorcana artwork.
// Saturated reference colors are reserved for accents; muted alloy tints
// carry large surfaces. Gold stays consistent across every ink.
export const LORCANA_INKS={
 amber:'#fcc726',amethyst:'#a6237a',emerald:'#0b903a',
 ruby:'#d0331b',sapphire:'#109bcb',steel:'#878c95'
} as const;
export const STUDIO_THEME_KEY='seneternal.lorcana.studio-theme.v1';
export const STUDIO_GOLD='#e5c48a';
export const STUDIO_TEXT='#fff5e8';
export type StudioInk=keyof typeof LORCANA_INKS;
type Palette={name:string;description:string;primary:StudioInk;secondary:StudioInk;frame:string;browse:string;deck:string;header:string;control:string;panel:string;active:string;swatches:readonly StudioInk[]};
export const STUDIO_THEMES={
 spectrum:{name:'Illuminary',description:'Six inks in harmony',primary:'amethyst',secondary:'sapphire',frame:'#393640',browse:'#20364c',deck:'#20382f',header:'#482641',control:'#47304e',panel:'#30273e',active:'#64481e',swatches:['amber','amethyst','emerald','ruby','sapphire','steel']},
 amber:{name:'Amber',description:'Gilded amber · midnight blue',primary:'amber',secondary:'sapphire',frame:'#3c3528',browse:'#243341',deck:'#3e3321',header:'#63451e',control:'#514022',panel:'#3d3022',active:'#665020',swatches:['amber','sapphire','steel']},
 amethyst:{name:'Amethyst',description:'Royal violet · champagne gold',primary:'amethyst',secondary:'amber',frame:'#352d40',browse:'#28263a',deck:'#402640',header:'#592950',control:'#4f3052',panel:'#3c2945',active:'#63485e',swatches:['amethyst','amber','steel']},
 emerald:{name:'Emerald',description:'Deep jade · warm brass',primary:'emerald',secondary:'amber',frame:'#2c3934',browse:'#24362f',deck:'#234537',header:'#24513c',control:'#2c4939',panel:'#2d3e36',active:'#435c35',swatches:['emerald','amber','steel']},
 ruby:{name:'Ruby',description:'Crimson · dark bronze',primary:'ruby',secondary:'amber',frame:'#403031',browse:'#302b32',deck:'#472b2d',header:'#652c30',control:'#522b31',panel:'#432b32',active:'#653d32',swatches:['ruby','amber','steel']},
 sapphire:{name:'Sapphire',description:'Ocean blue · antique gold',primary:'sapphire',secondary:'amber',frame:'#2b3545',browse:'#20354a',deck:'#283b50',header:'#25516a',control:'#2b405a',panel:'#2b3a51',active:'#34586a',swatches:['sapphire','amber','steel']},
 steel:{name:'Steel',description:'Silver alloy · amethyst accents',primary:'steel',secondary:'amethyst',frame:'#383d45',browse:'#2b313b',deck:'#393542',header:'#454b58',control:'#3e4655',panel:'#343945',active:'#514456',swatches:['steel','amethyst','amber']}
} as const satisfies Record<string,Palette>;
export type StudioTheme=keyof typeof STUDIO_THEMES;
export function normalizeStudioTheme(value:string|null):StudioTheme{
 return value&&Object.prototype.hasOwnProperty.call(STUDIO_THEMES,value)?value as StudioTheme:'spectrum';
}
export function studioThemeStyle(id:StudioTheme){
 const p=STUDIO_THEMES[id];
 return {'--studio-frame-tint':p.frame,'--studio-browse-tint':p.browse,'--studio-deck-tint':p.deck,'--studio-header-tint':p.header,'--studio-control-tint':p.control,'--studio-panel-tint':p.panel,'--studio-active-tint':p.active,'--studio-accent':LORCANA_INKS[p.primary],'--studio-secondary':LORCANA_INKS[p.secondary],'--studio-outline':STUDIO_GOLD,'--studio-label':STUDIO_TEXT};
}
