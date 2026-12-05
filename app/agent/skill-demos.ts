// Each example pairs a worked brief with a local visual from the studio library.
export type SkillDemo = {
  title:string
  request:string
  question:string
  direction:string
  treatment:string
  shot:string
  image:string
  video?:string
}

export const skillDemos:Record<string, SkillDemo> = {
  'short-drama': {
    title:'The last pickup · Episode 1',
    request:'My driver has one last pickup before dawn. Can we tell the story in two scenes?',
    question:'What should the audience know about the passenger before the driver opens the door?',
    direction:'Nothing at first. All we see is the car and a light reflected in the rear window. Save the reveal for the final line.',
    treatment:'Open at street level. The coupe glides past the lights while a voicemail plays. Cut the engine sound as it pulls up. In the silence, a familiar voice in the back seat says, “You took your time.”',
    shot:'Carry the red reflection across the cut from the tail light to the rear window. Hold on the driver for the last beat.',
    image:'/studies/coupe.webp',video:'/media/coupe.mp4'
  },
  cinema:{title:'After hours · Camera study',request:'Build the opening of a night drive around this coupe.',question:'Should the camera chase the car or let it pass?',direction:'Let it pass. Keep the camera low and the street lights warm.',treatment:'Start with a wide street-level frame. Let the headlights enter from the left, then cut on the wheel crossing the frame.',shot:'Track the red tail light through the last shot and leave room for the title.',image:'/studies/coupe.webp',video:'/media/coupe.mp4'},
  ads:{title:'Amber glass · Product spot',request:'Give this perfume bottle a quiet, sunlit launch spot.',question:'Which product detail should open the ad?',direction:'Start with the amber glass, then reveal the full bottle.',treatment:'Open on the light passing through the bottle. Pull back until the cap and label enter the frame.',shot:'Finish with the label facing camera and space on the left for the product name.',image:'/atelier.webp'},
  shorts:{title:'Before the break · Vertical short',request:'Build a short about the instant before a wave breaks.',question:'Should the pace feel calm or urgent?',direction:'Calm at first. Save the loudest sound for the crest.',treatment:'Open tight on the water. As the wave rises, widen the frame and bring in the first caption.',shot:'Let the crest fill the frame before cutting back to still water.',image:'/studies/wave.webp',video:'/media/wave.mp4'},
  property:{title:'The courtyard · Walkthrough',request:'Introduce this building through its courtyard.',question:'Which feature should anchor the walkthrough?',direction:'Follow the shape of the concrete arch.',treatment:'Begin outside the arch, cross the threshold and turn toward the patch of sky. Match the pace of someone walking.',shot:'Hold the final frame long enough to show how the light falls across the wall.',image:'/studies/concrete.webp',video:'/media/concrete.mp4'},
  'content-factory':{title:'Material studies · Series pilot',request:'Plan three short episodes about sculptural materials.',question:'What should tie the episodes together?',direction:'Use the same framing and change the material each time.',treatment:'Open each episode with a macro detail, reveal the whole object and end on the same question about its surface.',shot:'For the pilot, sweep a soft light across chrome before the reveal.',image:'/studies/chrome.webp'},
  marketing:{title:'Iris season · Campaign',request:'Build a spring campaign around an iris in bloom.',question:'Where will people see the first image?',direction:'An email first, followed by a square social post.',treatment:'Lead the email with the texture of one petal. Use the wider bloom in the social crop so the two placements reveal different details.',shot:'Keep the opening copy short enough to sit beside the flower.',image:'/studies/iris.webp'},
  faceless:{title:'Bending light · Episode 1',request:'Explain refraction in a narrated episode without a presenter.',question:'What will the viewer see while the narrator speaks?',direction:'A single glass object against a dark background.',treatment:'Follow one highlight along the curved glass. Time the explanation to the moment the highlight changes direction.',shot:'End on the full silhouette and leave a beat for the viewer to inspect it.',image:'/esquisse-glass.webp'},
  'product-ugc':{title:'The first spray · Creator brief',request:'Help me film a first-impression review of this fragrance.',question:'What can the creator demonstrate on camera?',direction:'The size, the spray and what it smells like to them.',treatment:'Open with the bottle in hand for scale. Cut to the first spray and record the creator’s immediate reaction in their own words.',shot:'Finish with a clean close-up of the bottle in window light.',image:'/atelier.webp'},
  'editing-room':{title:'Through the arch · Paper edit',request:'Build an edit from three shots of this courtyard.',question:'Which moment should the cuts lead toward?',direction:'The reveal of blue sky through the arch.',treatment:'Start on the wall texture, cut wider on movement, then hold the arch and sky. Carry the room tone under both cuts.',shot:'Use the change from shadow to sunlight as the cut point.',image:'/studies/concrete.webp',video:'/media/concrete.mp4'}
}
