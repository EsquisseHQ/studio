import { useCopy } from '../i18n'
import { CommunityIcon as Icon } from './icons'

export function CommunityBar({forum=false,query,search,children,browse}:{
  browse?:React.ReactNode;forum?:boolean;query:string;search:(q:string)=>void;children:React.ReactNode
}){
  const ui=useCopy()
  const title=forum?'Forum':'Shots'
  return <div className={forum?"cm-bar":"cm-bar cm-shots-bar"}>
    <h1><Icon name={forum?'forum':'shots'}/>{ui(title)}</h1>
    <div className={forum?"cm-forum-actions":"cm-actions"}>
    {browse}
    <label className="cm-search"><Icon name="search"/><input type="search" value={query} onChange={e=>search(e.target.value)}
      aria-label={ui('Search '+title)} placeholder={ui(forum?'Search discussions':'Search shots')}/></label>
    {children}
    </div>
  </div>
}
