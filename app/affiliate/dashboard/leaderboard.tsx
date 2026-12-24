import { Label } from '../../i18n'
import { useState } from 'react'
import { Gem } from '../pass'
import { tierFor, tiers, sum } from '../offer'
import { series } from './sample'
import { Pager } from './ui'

const handles=['synthwave','motionlab','pixelmind','aifactory','renderboy','mika','lenscraft','studioiris','kino','akira','juno','neonclub','reelworks','maria','novafilm','lightbox','sorafox','mira','dreamlab','inkwell','kobalt','soulframe','prism','bluecut','waves','mosaic','alba','kerry','tilt','grain']
const boards=['Top Partners','Rising Stars','Most Profitable','Hall of Fame']
const notes=[
  'New customers reaching $10 in validated revenue.',
  'New qualified clients from partners in their first three months at the end of the period.',
  'Ranked by eligible profit generated. Only rank and client count are shown.',
  'Lifetime qualified customers across all periods.'
]
const periods=['Month','Quarter','Year','All time']
const lengths=[1,3,12,24]
const people=[...handles,'lumen'].map((handle,i)=>{
  const self=handle==='lumen'
  const start=self?24-series.length:i<5?i:i>=24?23-(i%3):(i*7)%24
  let total=0
  const chart=Array.from({length:24},(_,m)=>{
    const point=series[m-start]
    const count=self?(point?.count??0):m<start?0:i<5?Math.floor([284,219,178,87,65][i]*(.46+.54*((m*17+i*7)%31)/30)):i>=24?1+(m+i*3)%6:1+(m*13+i*19)%Math.max(1,48-i*2)
    total+=count
    return {count,profit:self?(point?.profit??0):total*(450+((i*271+m*129)%2600))}
  })
  return {handle,start,chart,self,tier:tierFor(total)}
})

function ranked(board:number,period:number,tier:string,previous=false){
  const n=lengths[period]
  const end=previous?24-(period===3?1:n):24
  return people.filter(p=>(tier==='All tiers'||p.tier.name===tier)&&p.start<end&&(board!==1||p.start>=end-3)).map(p=>{
    const slice=p.chart.slice(board===3?0:Math.max(0,end-n),end)
    const count=sum(slice.map(v=>v.count))
    return {...p,count,score:board===2?sum(slice.map(v=>v.profit)):count}
  }).sort((a,b)=>b.score-a.score||a.handle.localeCompare(b.handle))
}

export function Leaderboard({visible,share}:{visible:boolean;share:(v:boolean)=>void}){
  const [board,select]=useState(0)
  const [period,range]=useState(0)
  const [tier,filter]=useState('All tiers')
  const [page,show]=useState(0)
  const activePeriod=board===3?3:period
  const sorted=ranked(board,activePeriod,tier)
  const previous=ranked(board,activePeriod,tier,true)
  const mine=sorted.findIndex(p=>p.self)
  const list=sorted.filter(p=>!p.self||visible)
  const rows=list.slice(page*10,page*10+10)
  const myRank=mine+1
  const podium=list.slice(0,3)
  return <>
    <div className="pd-tools">
      <div className="pd-options">{boards.map((label,i)=><button key={label} aria-pressed={i===board}
        onClick={()=>{select(i);show(0)}}>{label}</button>)}</div>
      <select aria-label="Leaderboard period" value={activePeriod} disabled={board===3} onChange={e=>{range(+e.target.value);show(0)}}>
        {periods.map((label,i)=><option key={label} value={i}>{label}</option>)}
      </select>
      <select aria-label="Tier" value={tier} onChange={e=>{filter(e.target.value);show(0)}}>
        {['All tiers',...tiers.map(t=>t.name)].map(t=><option key={t}>{t}</option>)}
      </select>
    </div>
    <p>{notes[board]} {['December 2026','Q4 2026','2026','Through December 2026'][activePeriod]}.</p>
    <div className="pd-podium">{podium.map((p,i)=><article key={p.handle}>
      <span className="pd-place">#{i+1}</span><b>@{p.handle}</b>
      <span><Gem name={p.tier.name}/>{p.tier.name}</span>
      <strong>{p.count.toLocaleString('en-US')} <small><Label text="qualified"/></small></strong>
    </article>)}</div>
    <div className="pd-box">
      <div className="pd-pair pd-inset">
        <div><h3>{mine<0?'Outside this group':visible?'Your rank · #'+myRank:'Your private rank · #'+myRank}</h3>
          <p><Label text="Simulated visibility. Earnings stay private."/></p></div>
        <label className="pd-opt"><input type="checkbox" checked={visible} onChange={e=>{share(e.target.checked);show(e.target.checked&&mine>=0?Math.floor(mine/10):0)}}/><Label text="List @lumen in this demo"/></label>
      </div>
      <div className="pd-scroll">
        <table className="pd-ranks" aria-label="Partner rankings"><thead><tr><th><Label text="Rank"/></th><th><Label text="Partner"/></th><th><Label text="Tier"/></th><th><Label text="Qualified"/></th><th><Label text="Change"/></th></tr></thead>
          <tbody>{rows.map((p,i)=>{
            const pos=i+page*10
            const prior=previous.filter(q=>!q.self||visible).findIndex(q=>q.handle===p.handle)
            const diff=prior-pos
            return <tr key={p.handle} className={p.self?'pd-self':''}>
              <td>#{pos+1}</td><td>@{p.handle}{p.self?' · You':''}</td>
              <td><span className="pd-tier"><Gem name={p.tier.name}/>{p.tier.name}</span></td>
              <td>{p.count.toLocaleString('en-US')}</td>
              <td className={prior<0?'':diff>0?'pd-up':diff<0?'pd-down':''}>{prior<0?'New':diff===0?'—':(diff>0?'↑ ':'↓ ')+Math.abs(diff)}</td>
            </tr>
          })}</tbody></table>
      </div>
      {!list.length&&<p className="pd-inset"><Label text="No partners in this group."/></p>}
      <Pager page={page} count={list.length} size={10} change={show}/>
    </div>
  </>
}
