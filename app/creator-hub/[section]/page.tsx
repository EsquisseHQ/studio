import { HubPage } from '../views'
import { notFound } from 'next/navigation'
import { guides, guideUrl, home } from '../guides'

const pages = [
  {slug:'blog', title:'Blog', description:'Practical guides from Esquisse.', links:guides
    .filter(g=>['video-draft','first-generation','image-request'].includes(g.slug))
    .map(g=>({title:g.title,href:guideUrl(g),description:g.summary}))},
  {slug:'changelog', title:'Changelog', description:'What’s new in Esquisse.', links:[
    {title:'Creator Hub',href:home,description:'Search help articles, browse topics and copy guides as Markdown.'},
    {title:'Account settings',href:'/me/settings',description:'Review sessions, your balance and usage in one workspace.'},
  ]},
  {slug:'customer-stories', title:'Customer Stories', description:'No stories have been published yet.', links:[]},
]

type Props = {params:Promise<{section:string}>}
async function getSection({params}:Props) {
  const {section}=await params
  return pages.find(p=>p.slug===section) ?? notFound()
}

export async function generateMetadata(props:Props) {
  const page=await getSection(props)
  return {title:page.title+' · Esquisse',description:page.description}
}

export default async function HubSection(props:Props) {
  const page=await getSection(props)
  return <HubPage page={page}/>
}
