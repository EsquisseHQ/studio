export type Section = {
  heading:string; text?:string; code?:string; language?:string;
  table?:{columns:string[]; rows:string[][]};
  links?:{title:string; detail:string; href:string}[]
}
export type Topic = {
  id:string; area:'Documentation'|'API reference'|'Enterprise'; group:string; title:string;
  intro:string; sections:Section[]; method?:'GET'|'POST'
}

const request = [
  'curl "$ESQUISSE_URL/v1/images/generations" \\',
  '  -H "Authorization: Bearer $ESQUISSE_API_KEY" \\',
  '  -H "Content-Type: application/json" \\',
  '  -H "Idempotency-Key: image-001" \\',
  '  -d \'{"model":"esquisse-demo","prompt":"Amber glass in morning light"}\'',
].join('\n')
const create = {title:'Generate an image', detail:'Request fields, models and response',href:'/docs?topic=generate'}
const download = {title:'Download an image',detail:'Retrieve the output with your account key',href:'/docs?topic=download'}
const keys = {title:'Manage API keys', detail:'Create or revoke a named key', href:'/more/api?view=keys'}
const auth = {title:'Authentication',detail:'Connect your server to the Studio API',href:'/docs?topic=authentication'}

export const topics:Topic[] = [
  {id:'overview', area:'Documentation',group:'Get started',title:'Overview',
    intro:'Generate your first image, download the result and read its receipt with the Esquisse Studio API.',
    sections:[
      {heading:'Make a request',text:'Set ESQUISSE_URL to your Studio origin and ESQUISSE_API_KEY to a key from your account. This example uses the free image simulator.',code:request,language:'cURL'},
      {heading:'Read the result',text:'A completed request returns an image URL and a receipt. Use the same account to download the image. If the response is pending, retry the same request with the same idempotency key.'},
      {heading:'Choose your path',links:[auth,create,download,{title:'Quick start',detail:'Connect an app with your coding agent',href:'/more/api?view=docs'}]},
    ]},
  {id:'authentication',area:'Documentation',group:'Get started',title:'Authentication',
    intro:'Esquisse uses a named Bearer key to associate each generation and download with an account.',
    sections:[
      {heading:'Create a key',text:'Sign in to Studio, open API keys and give your key a name. Copy the secret when it appears and store it in the server environment as ESQUISSE_API_KEY.',links:[keys]},
      {heading:'Send the header',code:'Authorization: Bearer <ESQUISSE_API_KEY>',language:'HTTP'},
      {heading:'Rotate a key',text:'Create a replacement, update your application and verify a simulator request. Then revoke the old key in Studio.'},
    ]},
  {id:'lifecycle',area:'Documentation',group:'Core concepts',title:'Requests and retries',intro:'One generation has one idempotency key, from submission through recovery.',
    sections:[
      {heading:'Start a generation',text:'Choose a new key for each distinct generation. The API accepts 1–128 letters, digits, dots, underscores, colons or hyphens.'},
      {heading:'Recover a request',text:'For a pending response (HTTP 202) or an interrupted connection, wait briefly and repeat the POST with the original payload and key. Changing the payload under the same key returns HTTP 409.'},
      {heading:'Complete the download',text:'On completion, resolve the returned relative image_url against the Studio origin and send an authenticated GET.',links:[download]},
    ]},
  {id:'limits',area:'Documentation',group:'Core concepts',title:'Errors and limits',intro:'The local pilot counts up to 100 new API generations per account per UTC day.',
    sections:[{heading:'Response codes',table:{columns:['HTTP','What to do'],rows:[['400 / 415','Check the JSON fields, Content-Type and idempotency key.'],['401','Check the Bearer key or create a replacement.'],['402','Use the free simulator or check available API credit.'],['404','Check the image URL and the account that generated it.'],['409','Restore the original payload or use a new key for a new generation.'],['429','Wait until the next UTC day before starting a new generation.']]}},
      {heading:'Inspect the error',text:'Read the error field in a JSON error response. Keep the original request parameters and idempotency key when investigating an interrupted generation.'}]},
  {id:'reference',area:'API reference',group:'Requests',title:'API reference',intro:'The Esquisse image API exposes two operations on your Studio origin.',
    sections:[{heading:'Endpoints',links:[create,download]},{heading:'Request headers',table:{columns:['Header','When to send it'],rows:[['Authorization','Bearer key for both operations.'],['Content-Type','application/json for generation requests.'],['Idempotency-Key','A unique generation identifier for every new POST.']]}}]},
  {id:'generate',area:'API reference',group:'Endpoints',method:'POST',title:'Generate an image',intro:'POST /v1/images/generations',
    sections:[{heading:'Request body',table:{columns:['Field','Accepted input'],rows:[['model','esquisse-demo (free simulator) or nano-banana-pro (funded local pilot).'],['prompt','Required text, 1–2,000 characters after trimming.'],['aspect_ratio / resolution','Defaults to 1:1 and 1K.'],['output_format','Defaults to png.'],['references','Optional image inputs, each with a name and base64 data.']]}},
      {heading:'Example request',code:request,language:'cURL'},
      {heading:'Successful response',text:'The JSON contains id, model, supplier, image_url and receipt. The receipt includes the quote and the amount charged.',links:[download]}]},
  {id:'download',area:'API reference',group:'Endpoints',method:'GET',title:'Download an image',intro:'GET /v1/images/generations/{id}',
    sections:[{heading:'Download the output',text:'Set IMAGE_URL to the relative image_url from a completed generation. This example saves a PNG requested in the default format.',code:'curl --fail "$ESQUISSE_URL$IMAGE_URL" \\\n  -H "Authorization: Bearer $ESQUISSE_API_KEY" \\\n  -o output.png',language:'cURL'},
      {heading:'Response',text:'The body contains the image bytes. Read Content-Type to identify the format. A missing image or one owned by another account returns HTTP 404.'}]},
  {id:'teams',area:'Enterprise',group:'Team use',title:'Enterprise overview',intro:'Team workflows are under exploration. This prototype documents the account-level tools you can try today.',
    sections:[{heading:'At a glance',table:{columns:['Area','In the local pilot'],rows:[['Access','Named API keys belong to a single Studio account.'],['Usage','Each completed API generation includes a receipt.'],['Capacity','Daily generation quota per account.'],['Organization controls','Shared roles, SSO and team billing are outside the current pilot.']]}},
      {heading:'Plan a team workflow',links:[{title:'Access and usage',detail:'Keys, receipts and prototype boundaries',href:'/docs?topic=team-access'},{title:'Team feedback',detail:'Share how your team would use Studio',href:'/more/enterprise'}]}]},
  {id:'team-access',area:'Enterprise',group:'Team use',title:'Access and usage',intro:'Use named keys to identify integrations and keep their receipts alongside the generated files.',
    sections:[{heading:'Application access',text:'An account can hold up to ten API keys. Name each key after the integration that uses it so it can be rotated independently.',links:[keys]},
      {heading:'Track usage',text:'Keep the generation ID with the receipt for each completed request. The free simulator lets a team validate its integration before using funded pilot credit.'}]},
]
export function topicUrl(topic:Topic) { return topic.id === 'overview' ? '/docs' : '/docs?topic=' + topic.id }
export function anchor(title:string) { return title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'') }
