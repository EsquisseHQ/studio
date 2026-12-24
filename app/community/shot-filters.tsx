import { Label } from '../i18n'
import { CommunityIcon as Icon } from './icons'

export const initialFilters={shape:'Any',source:'All sources',sort:'Featured'}
export function ShotFilters({value,change}:{value:typeof initialFilters;change:(next:typeof initialFilters)=>void}){
  const count=Object.keys(value).filter(k=>value[k as keyof typeof value]!==initialFilters[k as keyof typeof value]).length
  return <>
    <button className="cm-filter" popoverTarget="cm-filters" aria-label="Filters" data-active={!!count}>
      <Icon name="filters"/><span><Label text="Filters"/></span>{count>0&&<b>{count}</b>}
    </button>
    <div popover="auto" id="cm-filters" role="dialog" aria-label="Shot filters">
      <header><strong><Label text="Filters"/></strong><button onClick={()=>change(initialFilters)}><Label text="Reset"/></button></header>
      {([
        ['shape','Orientation',['Any','Landscape','Portrait','Square']],
        ['source','Source',['All sources','Esquisse','Pexels','Higgsfield','Your profile']],
        ['sort','Sort by',['Featured','Title A–Z','Title Z–A']]
      ] as const).map(([field,label,choices])=><label key={field}>{label}
        <select value={value[field]} onChange={e=>change({...value,[field]:e.target.value})}>
          {choices.map(c=><option key={c}>{c}</option>)}
        </select>
      </label>)}
      <button className="cm-primary" popoverTarget="cm-filters" popoverTargetAction="hide"><Label text="Done"/></button>
    </div>
  </>
}
