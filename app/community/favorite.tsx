import type { Shot } from '../../lib/shot-catalog'
import { CommunityIcon as Icon } from './icons'

export function Favorite({shot,saved,toggle}:{shot:Shot;saved:boolean;toggle:()=>void}){
  return <button type="button" className="cm-heart" aria-label={'Favorite '+shot.name} aria-pressed={saved} onClick={toggle}>
    <Icon name="heart"/>
  </button>
}
