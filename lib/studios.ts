export const studioCategories = ['All', 'E-commerce', 'Marketing', 'Social', 'Film'] as const
type Category = typeof studioCategories[number]

export const studios: {
  slug: string
  name: string
  image: string
  categories: Exclude<Category, 'All'>[]
  detail: string
}[] = [
  { slug:'cinema', name:'Cinema Studio', image:'/studies/coupe.webp', categories:['Film'], detail:'Plan a sequence of shots with a consistent visual style.' },
  { slug:'ads', name:'Ads Studio', image:'/atelier.webp', categories:['E-commerce','Marketing'], detail:'Build a product ad from a brief and reference images.' },
  { slug:'shorts', name:'Shorts Maker', image:'/studies/wave.webp', categories:['Social'], detail:'Create a short video with your character, voice and style.' },
  { slug:'property', name:'Property Studio', image:'/studies/concrete.webp', categories:['Marketing'], detail:'Turn property photos into a visual walkthrough.' },
  { slug:'short-drama', name:'Short Drama', image:'/studies/portrait.webp', categories:['Film','Social'], detail:'Develop a short scripted story across multiple scenes.' },
  { slug:'content-factory', name:'Short Series', image:'/studies/chrome.webp', categories:['Marketing','Social'], detail:'Turn one idea into a series of short video episodes.' },
  { slug:'marketing', name:'Marketing Studio', image:'/studies/iris.webp', categories:['E-commerce','Marketing'], detail:'Plan campaign visuals across channels.' },
  { slug:'faceless', name:'Faceless Channel', image:'/esquisse-glass.webp', categories:['Social'], detail:'Plan narrated episodes with a consistent voice and visual style.' }
]
