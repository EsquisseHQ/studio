import {boards,mediaUrl,related,type Board,type Owner} from './board'

export function inputs(board:Board,id:string){
  const ids=related(board,[id],'inputs')
  const sources=board.nodes.filter(n=>ids.has(n.id))
  // Only the edited output of a text transformation travels down its branch.
  const index=new Map(sources.map(n=>[n.id,n]))
  const upstream=new Set([id])
  for(const key of upstream){
    const node=index.get(key)
    if(key!==id&&(node?.kind==='translate'||node?.kind==='assistant'))continue
    for(const edge of board.edges)if(edge.to===key)upstream.add(edge.from)
  }
  const prompt=sources.filter(n=>n.id!==id&&upstream.has(n.id)).map(n=>
    n.kind==='assistant'?n.answer?.trim():n.kind==='translate'?n.translation?.trim():['prompt','note','text','table'].includes(n.kind)?n.text.trim():''
  ).filter(Boolean).join('\n')
  const media=sources.filter(n=>n.id!==id&&n.kind==='media'&&(n.blob||n.art))
  return {prompt,media}
}

// Read the references from this browser only. The studio still owns submission.
export async function canvasFiles(owner:Owner,kind:'image'|'video'){
  const params=new URLSearchParams(location.hash.slice(1))
  const boardId=params.get('board'),id=params.get('node')
  if(!boardId||!id)return []
  const [board]=await boards(owner,boardId)
  if(!board?.nodes.some(n=>n.id===id&&n.kind===kind))throw Error('Canvas unavailable')
  const {media}=inputs(board,id)
  const files=await Promise.all(media.map(async n=>{
    const blob=n.blob??await (await fetch(mediaUrl(n))).blob()
    return new File([blob],n.text||'Canvas reference',{type:blob.type})
  }))
  return kind==='image'?files.filter(f=>f.type.startsWith('image/')).slice(0,4):files
}
