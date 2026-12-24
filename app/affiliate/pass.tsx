import { Label } from '../i18n'
import type { Tier } from './offer'

export function Gem({name}:{name:Tier['name']}){
  return <svg className="af-gem" data-metal={name} width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 1 29 9v14l-13 8L3 23V9Z" fill="currentColor"/>
    <path d="M16 1 3 9l13 7 13-7Z" fill="#ffffff85"/>
    <path d="M16 16v15l13-8V9Z" fill="#160d395e"/>
    <path d="M3 9l13 22L3 23ZM16 1l13 8-13 7Z" fill="#15072838"/>
    <path d="M16 1v15L3 9Z" fill="#ffffff86"/>
    <path d="m3 9 13 7 13-7M16 16v15" fill="none" stroke="#fff9" strokeWidth=".7"/>
  </svg>
}

export function Pass({name,handle='@lumen'}:{name:Tier['name'];handle?:string}){
  return <div className="af-pass" data-metal={name} aria-hidden="true">
    <svg viewBox="0 0 420 258" className="af-etch" fill="none" stroke="currentColor">
      {Array.from({length:34},(_,i)=><path key={i} strokeWidth=".6" opacity=".3"
        d={'M-20 '+(166+i*2)+'C100 '+(35+i*2)+' 140 '+(332-i*5)+' 260 '+(141+i*3)+' S405 '+(50-i*3)+' 450 '+(40+i*3)}/>)}
      <g transform="translate(308 126)">
        {Array.from({length:36},(_,i)=><ellipse key={i} rx="84" ry="43" strokeWidth=".75"
          transform={'rotate('+i*5+')'}/>)}
      </g>
    </svg>
    <div><img src="/esquisse-logo.png" alt=""/>Esquisse</div>
    <b><Label text="Partner"/></b>
    <strong>{name}</strong>
    <small>{handle}</small>
    <i><Label text="ESQ · 0064"/></i>
  </div>
}
