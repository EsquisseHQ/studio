export const home = '/creator-hub/help-center'

export const topics = {
  'getting-started': ['Getting Started', 'Your first steps in Esquisse', 'sparkle'],
  plans: ['Plans', 'Plans and subscription settings', 'diamond'],
  credits: ['Credits', 'Balances and usage history', 'wallet'],
  billing: ['Billing', 'Receipts and payment history', 'receipt'],
  library: ['My renders', 'Files, projects and recovery', 'folder'],
  integrations: ['Integrations', 'API keys and authentication', 'plug'],
  troubleshooting: ['Troubleshooting', 'Pending requests and retries', 'help'],
  tools: ['Tools', 'Image, video and audio workflows', 'grid'],
  models: ['Models', 'Model selection and previews', 'image'],
  account: ['Account', 'Sessions and profile settings', 'profile'],
  agents: ['Agents & API', 'Guides and requests for agents', 'keys'],
  community: ['Community', 'Discussions and feedback', 'community'],
} as const

export type Topic = keyof typeof topics
export type Guide = {
  topic: Topic
  slug: string
  title: string
  summary: string
  keywords: string
  sections: [heading:string, text:string][]
  action: [label:string, href:string]
}

// The first eight entries also appear in the featured rail.
export const guides: Guide[] = [
  {
    topic:'getting-started', slug:'what-is-esquisse', title:'What is Esquisse?',
    summary:'Explore the creative studio and see what you can make with Esquisse.',
    keywords:'introduction overview débuter présentation',
    sections:[
      ['Start with a medium','Choose Image to turn a description into a picture, Video to plan a shot, or Audio to shape a sound. Open My renders to organize the files you want to keep.'],
      ['Try the free simulator','Select Esquisse Demo in Image. It produces a sample PNG locally so you can test the format, download and receipt flow before choosing a live model.'],
    ], action:['Explore the studio','/'],
  },
  {
    topic:'tools', slug:'choose-a-tool', title:'Which Esquisse tool should I use?',
    summary:'Find the right workspace for an image, a moving shot or a soundtrack.',
    keywords:'edit retouch outil montage son modifier',
    sections:[
      ['Create or edit an image','Start in Create Image if you have a prompt. If you already have a photo, use Edit Image and choose the change you want to make, such as an upscale.'],
      ['Plan motion and sound','Use Create Video to pair a shot description with reference frames. Open Audio for music loops or choose Text to Speech for a spoken script.'],
    ], action:['Browse image tools','/image/edit'],
  },
  {
    topic:'getting-started', slug:'first-generation', title:'How do I create my first generation?',
    summary:'Make your first image with the free simulator and download the result.',
    keywords:'generate picture prompt première génération créer photo gratuit',
    sections:[
      ['Set up the image','Open the free demo below. In Description, try “An amber glass bottle in morning light on a white table.” Pick 4:5 for a portrait or 1:1 for a square.'],
      ['Generate and save','Check that Generate shows Free demo. Select it once, then use Download PNG. Open the result and choose Reuse settings to change the prompt without starting over.'],
    ], action:['Try Esquisse Demo','/image?model=demo'],
  },
  {
    topic:'tools', slug:'video-draft', title:'How do I create a video draft?',
    summary:'Plan a shot with a prompt, reference frames and camera movement.',
    keywords:'motion clip film vidéo brouillon',
    sections:[
      ['Describe one shot','Open Create Video. Add a reference if you have one and describe what changes over time. Try “The camera moves slowly toward the bottle as the morning light crosses the label.”'],
      ['Review the draft','Choose your format, duration and sound settings. Select Preview draft to review the setup. Drafts live on this page, so copy your prompt before reloading or leaving.'],
    ], action:['Create a video draft','/video'],
  },
  {
    topic:'credits', slug:'usage-history', title:'Where can I see my usage?',
    summary:'Check your balance and trace spending back to individual generations.',
    keywords:'credits spend cost consommation crédits historique solde dépenses',
    sections:[
      ['Choose a period','Sign in and open Manage Account → Usage. Choose a date range and refresh the view to include recent activity. Check the breakdown by model to see where usage came from.'],
      ['Read the history','Filter the history by action or feature to find an entry. Free demo results can appear in the generation count even when the recorded charge is zero.'],
    ], action:['View usage','/me/settings?view=usage'],
  },
  {
    topic:'agents', slug:'image-request', title:'How can an agent generate an image?',
    summary:'Send a free API request and retrieve the result with a named key.',
    keywords:'api post curl agent automatisation requête',
    sections:[
      ['Prepare the request','Give your server a named API key. Send POST /v1/images/generations with Authorization: Bearer <key>, Content-Type: application/json and a unique Idempotency-Key for this job.'],
      ['Test with the simulator','Use {"model":"esquisse-demo","prompt":"Amber glass in morning light"} as the JSON body. On completion, read the receipt and fetch the image URL using the same account. If pending, repeat the unchanged request with the original key.'],
    ], action:['Read the API reference','/docs?topic=generate'],
  },
  {
    topic:'library', slug:'find-renders', title:'Where are my saved renders?',
    summary:'Find files by media type, reopen a project or restore a deleted item.',
    keywords:'assets folder download trash galerie favoris retrouver restaurer fichiers',
    sections:[
      ['Find a file','Open My renders in the browser you used to save the file. Choose a media type or project in the sidebar. Clear filters if the preview you expect is missing.'],
      ['Recover a removed item','Check Trash and select Restore on the file you want to bring back. Keep a separate download of important work before clearing browser storage.'],
    ], action:['Open My renders','/assets'],
  },
  {
    topic:'account', slug:'manage-sessions', title:'How do I sign out of other devices?',
    summary:'Review active sessions and revoke access from an unfamiliar device.',
    keywords:'security login logout connexion sessions appareil déconnecter sécurité',
    sections:[
      ['Review devices','Sign in and open Manage Account → All sessions. Look for This device to identify your current session. Compare device details and recent activity before revoking access.'],
      ['Revoke access','Select Revoke for a single session. To sign out everywhere else, choose Revoke all and leave the option to include your current session unchecked. Refresh the list to verify the change.'],
    ], action:['Review sessions','/me/settings?view=sessions'],
  },
  {
    topic:'plans', slug:'current-plan', title:'Where do I find my subscription?',
    summary:'Review your current plan and compare the available options.',
    keywords:'pricing upgrade abonnement tarif changer forfait',
    sections:[
      ['Check your plan','Sign in, open the account menu and choose Manage Account → Subscription. The current plan and its benefits appear at the top.'],
      ['Compare options','Open Pricing to compare options. When a control shows a preview, it only demonstrates the flow. Check your billing history for recorded transactions.'],
    ], action:['View subscription','/me/settings?view=subscription'],
  },
  {
    topic:'billing', slug:'read-a-receipt', title:'How much did my image cost?',
    summary:'Read a JSON receipt and compare the quote with the recorded charge.',
    keywords:'billing payment invoice cost charge facture facturation reçu prix paiement',
    sections:[
      ['Download the receipt','Open your generated image and choose JSON receipt. Save the file alongside the image so you can trace the generation later.'],
      ['Check the actual charge','Read chargedCents for the recorded amount in cents. The estimate lives in quote.totalCents. For example, a demo receipt can show a quote of 6 cents and a charge of 0 cents.'],
    ], action:['Open Image','/image'],
  },
  {
    topic:'integrations', slug:'api-keys', title:'How do I create an API key?',
    summary:'Connect an app to your account and keep its credentials private.',
    keywords:'api keys token bearer clé authentification secret',
    sections:[
      ['Create a named key','Sign in, choose API keys in the account menu and use a descriptive name for your integration. Copy the secret when it appears.'],
      ['Connect your server','Store it in the server environment as ESQUISSE_API_KEY. Send it in the Authorization header using the Bearer scheme. Keep the value out of browser code, agent prompts and logs.'],
    ], action:['Manage API keys','/more/api?view=keys'],
  },
  {
    topic:'troubleshooting', slug:'pending-request', title:'My API request is pending. What should I do?',
    summary:'Retry a generation safely when the first response is delayed.',
    keywords:'error timeout retry failed idempotency erreur attente bloqué',
    sections:[
      ['Recover the job','Find the original Idempotency-Key and JSON body in your application. After a short wait, repeat the same request with the same account, key and body.'],
      ['Avoid duplicates','A new key starts a separate job. Keep the original key until you know the outcome. If the service remains unavailable, check the status page before continuing.'],
    ], action:['Check status','/status'],
  },
  {
    topic:'models', slug:'choose-a-model', title:'How do I choose a model?',
    summary:'Compare models for a task and identify preview capabilities.',
    keywords:'catalog playground modèles catalogue comparer',
    sections:[
      ['Choose the output','Open Models and start with the medium you need. Check the model description for supported inputs, especially when starting from a reference image.'],
      ['Verify availability','Open the model to review its controls and price. A preview lets you explore settings. For a complete image workflow with zero charges, select Esquisse Demo.'],
    ], action:['Browse models','/models'],
  },
  {
    topic:'agents', slug:'read-guides', title:'How can agents read the Help Center?',
    summary:'Use the article index and fetch plain Markdown without a browser.',
    keywords:'agent llms.txt documentation markdown index',
    sections:[
      ['Discover guides','Fetch /creator-hub/help-center/llms.txt from the studio origin. Each topic lists its public guides with a Markdown URL and a short summary. No account key is needed.'],
      ['Read and cite a source','Fetch the relevant Markdown URL directly. Follow the source link to share the article with a person. In the browser, Copy page places the same Markdown on your clipboard.'],
    ], action:['Open the agent index',home+'/llms.txt'],
  },
  {
    topic:'community', slug:'ask-community', title:'Where can I share feedback?',
    summary:'Ask a question or describe a reproducible issue in the project discussions.',
    keywords:'contact support aide question feedback communauté',
    sections:[
      ['Choose a topic','Search the project discussions for a similar question. If you start a new one, name the tool and summarize the result you expected.'],
      ['Include a small example','List the steps, browser and visible message. Use a sample prompt and remove personal information, credentials and private files before posting.'],
    ], action:['Visit discussions','https://github.com/EsquisseHQ/studio/discussions'],
  },
]

export const guideUrl = (guide:Guide) => home+'/'+guide.topic+'/'+guide.slug
export const findGuide = ({topic,slug}:{topic:string,slug:string}) => guides.find(g=>g.topic===topic && g.slug===slug)

export function markdown(guide:Guide, origin:string) {
  const [label,href] = guide.action
  return [
    '# '+guide.title, guide.summary,
    ...guide.sections.map(([heading,text])=>'## '+heading+'\n\n'+text),
    '['+label+']('+new URL(href,origin).href+')',
    '[Source]('+origin+guideUrl(guide)+')',
  ].join('\n\n')+'\n'
}
