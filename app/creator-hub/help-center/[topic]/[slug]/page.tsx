import { notFound } from 'next/navigation'
import { ArticlePage } from '../../../views'
import { findGuide, guideUrl } from '../../../guides'

type Props = {params:Promise<{topic:string,slug:string}>}

export async function generateMetadata({params}:Props){
  const guide = findGuide(await params)
  if(!guide) notFound()
  return {title:guide.title+' · Esquisse Help Center',description:guide.summary,
    alternates:{types:{'text/markdown':guideUrl(guide)+'/markdown'}}}
}

export default async function Article({params}:Props){
  const guide = findGuide(await params)
  if(!guide) notFound()
  return <ArticlePage slug={guide.slug}/>
}
