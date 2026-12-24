'use client'
import { useCopy } from '../i18n'

import { useState, type ReactNode, type ComponentProps } from 'react'
import { ToolMenu, ToolSearch } from './tool-menu'
import { VideoIcon } from '../video/video-media'

export function GalleryControls({kind,mine,changeTab,categories,category,setCategory,sortIcons,sort,setSort,query,setQuery,children}:{
  kind:'skills'|'plugins'; mine:boolean; changeTab:(mine:boolean)=>void; categories:string[]
  category:string; setCategory:(value:string)=>void; sortIcons:Record<string,ComponentProps<typeof VideoIcon>['name']>
  sort:string; setSort:(value:string)=>void; query:string; setQuery:(value:string)=>void; children?:ReactNode
}) {
  const ui=useCopy()
  const [categoryQuery,setCategoryQuery]=useState('')
  const categoryOptions=['All categories',...categories].filter(name=>name.toLowerCase().includes(categoryQuery.trim().toLowerCase()))
  return (
    <div className="sk-controls">
      <div className="sk-tabs" role="group" aria-label={kind==='skills'?ui("Skill collection"):ui("Plugin collection")}>{['Explore','My '+kind].map((tab,i)=>
        <button key={tab} aria-pressed={mine===Boolean(i)} onClick={()=>{setQuery('');setCategory('');setSort('Relevance');changeTab(Boolean(i))}}>{tab}</button>)}</div>
      <div className="sk-filters"><ToolSearch label={'Search '+kind} value={query} change={setQuery}/>
        {!mine && <div className="sk-selects" onKeyDown={event=>{
          const panel=event.target instanceof HTMLElement && event.target.closest('[popover]')
          if(!panel || !['ArrowDown','ArrowUp'].includes(event.key)) return
          const options=Array.from(panel.querySelectorAll<HTMLButtonElement>('button'))
          if(!options.length) return
          event.preventDefault()
          const current=options.indexOf(document.activeElement as HTMLButtonElement)
          const next=event.key==='ArrowDown'?current+1:(current<0?0:current)-1
          options[(next+options.length)%options.length].focus()
        }}>
          <ToolMenu title={ui("Category")} label={category || 'Category'} icon="grid" variant="category" onOpen={()=>setCategoryQuery('')}>{close=><>
            <ToolSearch label="Search categories" value={categoryQuery} change={setCategoryQuery}/>
            {categoryOptions.map(name=>{
              const value=name==='All categories'?'':name
              return <button key={name} type="button" aria-pressed={category===value} onClick={()=>{setCategory(value);close()}}>
                {name}{category===value && <VideoIcon name="check"/>}
              </button>
            })}
            {!categoryOptions.length && <p className="regie-tool-empty" role="status">{ui("No matching categories")}</p>}
          </>}</ToolMenu>
          <ToolMenu title={'Sort '+kind} label={sort} icon="filter" variant="sort">{close=><>
            {Object.entries(sortIcons).map(([name,icon])=><button key={name} type="button" aria-pressed={sort===name} onClick={()=>{setSort(name);close()}}>
              <VideoIcon name={icon}/>{name}{sort===name && <VideoIcon name="check"/>}
            </button>)}
          </>}</ToolMenu>
        </div>}
      </div>
      {children}
    </div>
  )
}
