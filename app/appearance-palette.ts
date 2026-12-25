export const colors:Record<string,string> = {
  violet:'#b050fb', mint:'#6ee3bd', amber:'#f6b963', ice:'#8dcbff', rose:'#ff93bf',
}
export const backgrounds:Record<string,string> = {
  graphite:'#08080a',black:'#000000',slate:'#151922',midnight:'#09152e',
  plum:'#231429',forest:'#0c211f',coffee:'#211914',paper:'#f4f0e7',
}
export const inks:Record<string,string> = {
  white:'#ffffff',mist:'#c2ccd8',ivory:'#ffedcf',blush:'#ffcadc',lilac:'#d9c9ff',sky:'#b7e5ff',ink:'#211e2c',
}
export type ColorKey='accent'|'surface'|'ink'
type Palette=Record<ColorKey,string>

function luminance(hex:string) {
  const values=[1,3,5].map(i=>{
    const n=parseInt(hex.slice(i,i+2),16)/255
    return n<=.04045?n/12.92:((n+.055)/1.055)**2.4
  })
  return .2126*values[0]+.7152*values[1]+.0722*values[2]
}
function contrast(a:number,b:number) {
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
}

export function palette(look:Palette) {
  const surface=backgrounds[look.surface]??look.surface
  const accent=colors[look.accent]??look.accent
  const level=luminance(surface)
  const light=level>.179
  const preferred=light?inks.ink:'#fcfaff'
  const auto=contrast(level,luminance(preferred))>=4.5?preferred:light?'#000000':'#ffffff'
  const ink=look.ink==='auto'?auto:inks[look.ink]??look.ink
  return {surface,accent,ink,auto,light,low:contrast(level,luminance(ink))<4.5}
}

export function applyPalette(root:HTMLElement,look:Palette) {
  const {surface,ink,auto,light,low}=palette(look)
  root.dataset.tone=light?'light':'dark'
  root.dataset.contrast=low?'low':'normal'
  root.style.setProperty('--look-auto',auto)
  for(const key of ['accent','surface','ink'] as const){
    if(look[key].startsWith('#'))root.dataset[key]='custom'
  }
  root.style.setProperty('--look-color',look.accent.startsWith('#')?look.accent:'')
  root.style.setProperty('--look-bg',surface)
  root.style.setProperty('--look-ink',ink)
}
