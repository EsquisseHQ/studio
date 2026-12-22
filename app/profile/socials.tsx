export const socials = [
  {id:'x',name:'X',prefix:'x.com/',limit:15,pattern:'[a-zA-Z0-9_]+'},
  {id:'instagram',name:'Instagram',prefix:'instagram.com/',limit:30,pattern:'[a-zA-Z0-9_.]+'},
  {id:'youtube',name:'YouTube',prefix:'youtube.com/@',limit:100},
  {id:'tiktok',name:'TikTok',prefix:'tiktok.com/@',limit:24,pattern:'[a-zA-Z0-9_.]+'},
  {id:'linkedin',name:'LinkedIn',prefix:'linkedin.com/in/',limit:100},
  {id:'discord',name:'Discord',prefix:'@',limit:32,pattern:'[a-z0-9_.]+'}
] as const
export type SocialId = typeof socials[number]['id']

const icons = {
  x:'M4 3h4l12 18h-4z M20 3l-7 8M4 21l7-8',
  instagram:'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM17 7h.1',
  youtube:'M6 5h12a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4Z M10 9l5 3-5 3z',
  tiktok:'M14 3h3c0 3 2 5 5 5v3a9 9 0 0 1-5-2v7a6 6 0 1 1-7-6v3a3 3 0 1 0 4 3z',
  linkedin:'M4 9v11M4 4h.1M9 20V9m0 5c0-6 10-7 10 0v6',
  discord:'M8 5 5 6C3 9 2 13 2 16l4 3 2-2m8-12 3 1c2 3 3 7 3 10l-4 3-2-2M7 16c3 2 7 2 10 0M8 7c2-1 6-1 8 0M8 12h.2m7.6 0h.2'
}
export function SocialIcon({id}:{id:SocialId}){
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icons[id]}/></svg>
}
