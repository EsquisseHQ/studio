import type { Language } from '../language'
import { codeType, guides, topics, type Guide, type Topic } from './guides'
import labels from './locales/labels.json'

const loaders = {
  fr:()=>import('./locales/fr.json'),
  es:()=>import('./locales/es.json'),
  ja:()=>import('./locales/ja.json'),
  ko:()=>import('./locales/ko.json'),
  de:()=>import('./locales/de.json'),
  'zh-CN':()=>import('./locales/zh-CN.json'),
  'pt-BR':()=>import('./locales/pt-BR.json'),
}
export const hubLanguages=Object.keys(loaders) as Exclude<Language,'en'>[]
export function requestedLanguage(request:Request):Language {
  const language=new URL(request.url).searchParams.get('lang')
  return language&&Object.hasOwn(loaders,language)?language as Language:'en'
}
export function localUrl(url:string,language:Language){
  return language==='en'?url:url+'?lang='+language
}

export type ArticleCopy={title:string;summary:string;action:string;sections:string[][]}
export type Catalog=Record<string,ArticleCopy>
export async function loadCatalog(language:Language):Promise<Catalog> {
  if(language==='en')return {}
  return (await loaders[language]()).default
}

export function localize(language:Language,catalog:Catalog) {
  const column=hubLanguages.indexOf(language as Exclude<Language,'en'>)
  function t(key:string) {
    return labels[key as keyof typeof labels]?.[column]??key
  }
  const categories=Object.fromEntries(Object.entries(topics).map(([id,[label,summary,icon]])=>
    [id,[t(label),t(summary),icon]])) as Record<Topic,[string,string,typeof topics[Topic][2]]>
  const articles=guides.map((source):Guide=>{
    const translation=catalog[source.slug]
    if(!translation)return source
    return {...source,title:translation.title,summary:translation.summary,
      action:[translation.action,source.action[1]],
      sections:source.sections.map(([, ,example],i)=>{
        const [heading,text,sample]=translation.sections[i]
        return [heading,text,example&&codeType(example)?example:sample]
      })}
  })
  return {language,t,categories,articles,bySlug:new Map(articles.map(g=>[g.slug,g]))}
}

export type Hub=ReturnType<typeof localize>
