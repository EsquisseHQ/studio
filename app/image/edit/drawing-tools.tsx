import { Label } from '../../i18n'
import {useEffect,useRef,useState} from 'react'
import {modes,shapes,type Shape,type Mode} from './drawing'
import {Icon} from './icons'

const palette=['#FFFFFF','#30E164','#FFC84A','#FF5656','#47ECCB','#5CBEFF','#FF8BD7','#000000']
const keys:Record<string,Mode>={v:'move',h:'pan',d:'canvas',e:'eraser',r:'shapes',l:'lasso',m:'select'}
const titles={move:'Select (V)',pan:'Hand (H) — or hold Space',select:'Regional edit (M)',lasso:'Lasso edit (L)',canvas:'Pen (D)',eraser:'Eraser (E)',shapes:'Shapes (R)'}
type Props={
  mode:Mode;choose:(mode:Mode)=>void;brush:number;size:(n:number)=>void;color:string;ink:(color:string)=>void
  shape:Shape;setShape:(shape:Shape)=>void;undo:(redo?:boolean)=>void;past:boolean;future:boolean
  masked:boolean;clearSource:()=>void;source:boolean;hold:(down:boolean)=>void;disabled:boolean;hidden:boolean
  clear:()=>void;hasRegion:boolean;extract:()=>void
}
export function DrawingTools({mode,choose,brush,size,color,ink,shape,setShape,undo,past,future,masked,source,clearSource,hold,disabled,hidden,hasRegion,clear,extract}:Props){
  const [popup,show]=useState<Mode>()
  const root=useRef<HTMLDivElement>(null)
  const open=popup===mode&&!masked
  function select(id:Mode){
    show(id==='canvas'||id==='shapes'||id==='eraser'||id==='select'?open&&mode===id?undefined:id:undefined)
    if(id!==mode||masked||hasRegion)choose(id)
  }
  useEffect(()=>{
    function down(e:KeyboardEvent){
      if(disabled||hidden||document.querySelector('dialog[open],.model-panel'))return
      if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable=true]')){
        if(e.key==='Escape'&&hasRegion)clear()
        return
      }
      const k=e.key.toLowerCase()
      if(e.ctrlKey||e.metaKey){
        if(k==='z'||k==='y'){e.preventDefault();undo(k==='y'||e.shiftKey)}
        return
      }
      if(e.altKey)return
      if(k===' '&&!(e.target instanceof Element&&e.target.closest('button:focus-visible'))){e.preventDefault();hold(true);return}
      if(e.repeat)return
      if(k==='escape'){
        if(open)show(undefined)
        else if(hasRegion)clear()
        else choose('move')
      }else if(keys[k]){choose(keys[k]);show(undefined)}
      else if(k==='['||k===']')size(Math.min(120,Math.max(1,brush+(k==='['?-2:2))))
    }
    function up(e:KeyboardEvent){if(e.key===' ')hold(false)}
    function blur(){hold(false)}
    function outside(e:PointerEvent){if(!root.current?.contains(e.target as Node))show(undefined)}
    window.addEventListener('keydown',down);window.addEventListener('keyup',up)
    window.addEventListener('blur',blur);document.addEventListener('pointerdown',outside)
    return ()=>{
      window.removeEventListener('keydown',down);window.removeEventListener('keyup',up)
      window.removeEventListener('blur',blur);document.removeEventListener('pointerdown',outside)
    }
  })
  const paint=mode==='canvas'||mode==='shapes'
  return <div ref={root} className="ly-tools" role="toolbar" aria-label="Drawing tools" hidden={hidden} inert={disabled}>
    {hasRegion&&<div className="ly-float ly-region"><strong>{mode==='lasso'?'Lasso edit':mode==='ellipse'?'Ellipse':'Regional edit'}</strong>
      <button onClick={extract}><Label text="Copy to layer"/></button><button aria-label="Clear selection" onClick={clear}><Icon name="close"/></button>
    </div>}
    {(open||masked||mode==='inpaint')&&<div className="ly-float" role="group" aria-label={modes[mode]+' settings'}>
      {mode==='select'?<button onClick={()=>choose('ellipse')}><Icon name="ellipse"/><Label text="Ellipse selection"/></button>:<>
        <div className="ly-size">
          {mode==='eraser'&&!masked&&<button onClick={()=>choose('inpaint')}><Icon name="inpaint"/><Label text="Inpaint"/></button>}
          {mode==='inpaint'&&<button onClick={clearSource}>{source?'Reset source':'Tap a source first'}</button>}
          <input aria-label="Brush size" type="range" min="1" max="120" value={brush} onChange={e=>size(+e.target.value)}/>
          <output>{brush}<Label text="px"/></output>
        </div>
        {paint&&<div className="ly-swatches">
          {mode==='shapes'&&<div>{shapes.map(id=><button key={id} title={id} aria-label={id[0].toUpperCase()+id.slice(1)} aria-pressed={shape===id} onClick={()=>setShape(id)}><Icon name={id}/></button>)}</div>}
          <div>{palette.map(hex=><button key={hex} aria-label={'Set colour '+hex} aria-pressed={color.toUpperCase()===hex} onClick={()=>ink(hex)}><i style={{background:hex}}/></button>)}
          <label title="Custom colour"><input type="color" aria-label="Brush color" value={color} onChange={e=>ink(e.target.value)}/></label></div>
        </div>}
      </>}
    </div>}
    {(Object.keys(titles) as (keyof typeof titles)[]).map(id=><button key={id} title={titles[id]} aria-label={modes[id]} aria-pressed={mode===id||id==='select'&&mode==='ellipse'||id==='eraser'&&mode==='inpaint'} onClick={()=>select(id)}>
      {id==='canvas'?<i className="ly-pen" style={{color}}/>:id==='eraser'?<i className="ly-rubber"/>:id==='shapes'?<i className="ly-shapes"><Icon name="arrow"/></i>:<Icon name={id}/>}
    </button>)}
    <button title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!past} onClick={()=>undo()}><Icon name="undo"/></button>
    <button title="Redo (Ctrl+Shift+Z)" aria-label="Redo" disabled={!future} onClick={()=>undo(true)}><Icon name="redo"/></button>
  </div>
}
