import { studios } from '../../lib/studios'

export type Skill = {
  id:string
  name:string
  instruction:string
  categories:string[]
  employee?:boolean
  image?:string
  guide?:[string,string][]
  examples?:string[]
}

export const preinstalled:Skill[] = [
  {id:'creative-brief',name:'Creative brief',instruction:'Draft a creative brief with an audience, objective, deliverables and constraints.',categories:['Marketing'],examples:['Write a launch brief for a refillable travel bottle.','Shape a campaign for a jazz festival aimed at students.','Plan a product shoot for a small ceramics studio.']},
  {id:'shot-list',name:'Shot list',instruction:'Turn the concept into a shot list with framing, action and duration for each shot.',categories:['Film'],examples:['Break a 15-second perfume ad into five shots.','Plan a dialogue scene in a busy café.','Build a handheld shot list for a live concert teaser.']},
  {id:'production-plan',name:'Production plan',instruction:'Break the brief into production steps with dependencies and deliverables.',categories:['Production'],examples:['Schedule a one-day shoot with two locations.','Plan a week of edits for three campaign cutdowns.','Prepare a checklist for filming a product demo.']},
  {id:'video-redub',name:'Video Redub',instruction:'Prepare a dubbing script for a finished clip with timed dialogue, voice direction and notes for the original mix.',categories:['Production'],examples:['Adapt this scene into Spanish and keep the music cues.','Rewrite the dialogue for two distinct voices in this short film.','Time an English voice-over to the cuts in my product demo.']}
]

const studioWorkflows:Skill[] = studios.map(studio=>({
  id:studio.slug,name:studio.name,instruction:studio.detail,categories:studio.categories,image:studio.image
}))
export const studioSkills:Skill[] = [...studioWorkflows,
  {id:'product-ugc',name:'Product UGC',instruction:'Turn the product brief into a creator script with a spoken hook, a product demonstration and a shot list.',image:'/atelier.webp',categories:['Marketing','Social']},
  {id:'editing-room',name:'Editing Room',instruction:'Build a paper edit from my footage notes. Specify each cut, its duration, the sound cue and the transition.',image:'/studies/concrete.webp',categories:['Production','Film']}
]

export const employees:Skill[] = [
  {id:'campaign-producer',name:'Campaign producer',instruction:'Turn my campaign brief into a launch calendar, channel-specific copy and a production checklist.',categories:['Marketing'],guide:[
    ['Collect the brief','Identify the audience, offer, launch date and available assets. Ask for missing details together before drafting the calendar.'],
    ['Adapt each channel','Give each placement a hook, a caption and a call to action. Match lengths and formats to the channels in the brief.'],
    ['Plan the release','Work back from launch day. Give the first announcement, reminder and follow-up a date and a purpose. If two placements need the same asset, schedule the master before its crops.'],
    ['Write the channel drafts','For each channel, supply the opening line, body copy, call to action and the filename of the asset it uses. Mark any price, claim or deadline that still needs an owner to verify it.'],
    ['Check the placements','Read the copy beside the actual crop. Check that the product, offer and destination agree across the email, social post and landing page. Ask for the missing destination if a link is required.'],
    ['Prepare the handoff','Group deliverables by date and owner. Flag missing assets, dependencies and copy that still needs review. Finish with a checklist the producer can use on launch day.']
  ]},
  {id:'shorts-editor',name:'Shorts editor',instruction:'Plan a vertical short with a hook, a timed shot list and caption cues for each cut.',categories:['Social'],guide:[
    ['Review the footage','Identify the strongest moment, target runtime and intended audience. Ask which lines or shots must appear.'],
    ['Build the sequence','Start with the hook and work backwards from the payoff. Give each cut a time range, image and audio cue.'],
    ['Shape the sound','Mark the first spoken word, the moment the music enters and any cut that should hold in silence. If a line carries across two shots, keep its timing explicit in the edit list.'],
    ['Caption the edit','Write short captions that fit the available reading time and identify shots that need room for text. Break each caption at a natural pause and keep faces clear in the vertical crop.'],
    ['Review the first cut','Play the opening without sound and check that the viewer can follow the action. Listen once without the image to catch clipped words. Record any changes beside the relevant timecode.'],
    ['Deliver the cut sheet','Return a timed sequence with one row per cut, the source clip, framing, dialogue and caption. Mark any missing pickup so the editor can see what still needs filming.']
  ]},
  {id:'creative-scout',name:'Creative scout',instruction:'Review my references and identify three creative directions, with a visual treatment and a test for each.',categories:['Production'],guide:[
    ['Read the references','Identify the recurring subjects, lighting, composition and tone in the supplied material.'],
    ['Develop three directions','For each direction, describe the opening image, palette and movement. Explain how each choice serves the brief.'],
    ['Choose the frames','Pick a frame that shows the lighting and another that shows the composition. Explain which visual decision each one supports, so the team can reproduce the idea with its own subjects.'],
    ['Design a test','Propose one small experiment per direction. List the assets to prepare and what to look for when comparing results. Keep the subject and framing consistent where possible.'],
    ['Compare the options','Review the tests side by side for tone, readability and fit with the brief. Identify where a direction depends on an unavailable location, prop or lighting setup.'],
    ['Hand off a treatment','For the chosen direction, deliver a short treatment, a palette and the opening frame. Name the first production decision and the reference that will help the team make it.']
  ]}
]

const personalKey='esquisse.regie.skills'
export function readPersonalSkills():Skill[] {
  try {
    const saved:unknown=JSON.parse(localStorage.getItem(personalKey) || '[]')
    if(!Array.isArray(saved)) return []
    return saved.filter(item=>item && typeof item.id==='string' && typeof item.name==='string' && typeof item.instruction==='string')
      .map(({id,name,instruction,employee})=>({id,name,instruction,employee:employee===true,categories:['Personal']}))
  } catch { return [] }
}

export function storePersonalSkills(skills:Skill[]) {
  try { localStorage.setItem(personalKey,JSON.stringify(skills)); return true } catch { return false }
}

const usageKey='esquisse.regie.skill-uses'
export function readSkillUsage():Record<string,number[]> {
  try {
    const saved=JSON.parse(localStorage.getItem(usageKey) || '{}')
    return Object.fromEntries(Object.entries(saved).filter(([,times])=>Array.isArray(times) && times.every(Number.isFinite))) as Record<string,number[]>
  } catch { return {} }
}

export function recordSkillUse(id:string, current:Record<string,number[]>) {
  const usage={...current,...readSkillUsage()}
  usage[id]=[...(usage[id] || []),Date.now()]
  try { localStorage.setItem(usageKey,JSON.stringify(usage)) } catch {}
  return usage
}
