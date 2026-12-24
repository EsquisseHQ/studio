import { featuredPack, type CreatorPack } from './creator-packs'

export const examples:CreatorPack[]=[
  {...featuredPack,resources:[
    {kind:'guide',title:'Cut the sequence',body:'Open on the flash. Cut to chrome while the earring is still catching light. Match the chrome curve to the tunnel, then let the road noise disappear before the wave.'},
    {kind:'audio',title:'Night drive score',track:'pulse',body:'Instrumental synth pulse at 96 BPM. Drop the bass as the car exits the tunnel and leave the last two seconds to the surf.'},
    {kind:'agent',title:'Build a shot list',body:'Plan a 15-second spot for {{brand}}. Start with a human detail, match it to a reflective surface and finish on an open landscape. Give timing, lens and sound for each cut.'}
  ]},
  {id:'glasshouse',author:'esquisse',title:'Glasshouse',cover:'atelier',
    description:'Build a fragrance campaign around a single bottle, from macro studies to the final reveal.',
    items:[
      {shot:'atelier',prompt:'An amber fragrance bottle on cream limestone in warm, raking light. Lock the camera at label height. One clean shadow, no props.'},
      {shot:'iris',prompt:'A violet iris in extreme close-up. A single bead of water on the petal catches warm backlight. Focus on the outline of the droplet.'}
    ],resources:[
      {kind:'image',title:'Product hero',body:'A {{product}} on a plinth of {{material}} in late afternoon light. Clean vertical edges, translucent shadows. Leave space on the left for type.'},
      {kind:'video',title:'Reveal the label',body:'A slow lateral camera slide past frosted glass. Reveal {{product}} at the end of the move, keeping the label perfectly still and in focus.'},
      {kind:'guide',title:'Keep the product consistent',body:'Choose the sharpest front view as your reference. Check the cap, label and glass thickness before varying the light. Use the same still as the first frame of the reveal.'}
    ]},
  {id:'tideline',author:'esquisse',title:'Tideline',cover:'wave',
    description:'Shape an ocean soundscape with three instrumental cues and a matching tracking shot.',
    items:[{shot:'wave',prompt:'Hold the camera at the waterline. A narrow green swell passes under the lens. Soft evening sky, no land visible.'}],
    resources:[
      {kind:'audio',title:'Distant swell',track:'tide',body:'An instrumental bed of slow filtered noise and deep sustained notes. Match the rise and fall of waves at {{location}}. No percussion.'},
      {kind:'audio',title:'Salt on glass',track:'glass',body:'Short glass harmonics over quiet water. Sparse notes with natural decay, no beat, seamless tail.'},
      {kind:'audio',title:'Undercurrent',track:'pulse',body:'Subtle analog pulse at 70 BPM under a swell of bowed strings. No vocals or sharp attacks.'}
    ]},
  {id:'raw-form',author:'esquisse',title:'Raw Form',cover:'concrete',
    description:'Scout the light, choose a lens and storyboard an architectural film in Régie.',items:[],
    resources:[
      {kind:'agent',title:'Scout a location',body:'Act as my location scout. I am filming {{building}} in {{city}}. Ask about orientation and access first. Then propose three compositions and the light each needs.'},
      {kind:'agent',title:'Director’s brief',body:'Turn {{concept}} into a quiet, 20-second architecture film. Build a timed shot list with a wide, a material detail, a human scale cue and a final locked frame.'},
      {kind:'image',title:'Concrete and shadow',body:'Raw concrete pavilion in {{landscape}}, a perfectly circular opening framing the sky. Long diagonal shadows across a textured floor. Shot on a shift lens.'}
    ]},
  {id:'liquid-light',author:'esquisse',title:'Liquid Light',cover:'chrome',description:'Shape polished metal with studio lighting and precise color variations.',
    items:[{shot:'chrome',prompt:'A sculptural chrome loop against deep violet. Define the silhouette using two vertical strip lights reflected along its edges.'}],
    resources:[{kind:'image',title:'Material test',body:'A seamless loop of reflective {{metal}} floating over a matte {{color}} backdrop. Hard rim light, deep reflections. Product photography, centered.'},
      {kind:'image',title:'Macro finish',body:'A tight macro of the curved edge of {{object}}. One thin band of white light draws the contour. Keep surface imperfections visible.'}]},
  {id:'live-set',author:'esquisse',title:'Live Set',cover:'band',description:'Plan a live session from the front row to the fretboard.',
    items:[{shot:'band',prompt:'Move between silhouettes at a small gig, keeping the vocalist in the center of the frame.'},{shot:'solo',prompt:'Frame the guitarist vertically from just below the stage. Follow the left hand during the solo.'},{shot:'strum',prompt:'Locked close-up on a pick striking the strings, stage light blooming behind the bridge.'}],
    resources:[{kind:'video',title:'Crowd transition',body:'Start behind the last row in {{venue}}. Glide toward the stage as a raised hand briefly covers the lens. Cut to the performer on the beat.'}]},
  {id:'in-motion',author:'esquisse',title:'In Motion',cover:'glide',description:'Trace the body through a fast move with repeatable tracking shots.',
    items:[{shot:'glide',prompt:'Track beside a skateboard at ankle height. Follow the board through a single jump and hold for the landing.'},{shot:'groove',prompt:'Track a full-body dance phrase. Hold a constant distance and keep both feet in frame.'}],
    resources:[{kind:'guide',title:'Read the movement',body:'Scrub to the fastest moment. Check hands and feet first, then the background. If the motion breaks, simplify the camera path before adjusting the subject.'}]},
  {id:'iris-study',author:'esquisse',title:'Petal Studies',cover:'iris',description:'Three close-up treatments for flowers, dew and soft daylight.',items:[],
    resources:[{kind:'image',title:'Translucence',body:'A single {{flower}} petal against a white light box, vein structure visible through the tissue. Very soft edges.'},{kind:'image',title:'After rain',body:'Water beads on a {{flower}} at dawn. A dark garden falls softly out of focus behind the stem.'},{kind:'image',title:'Pressed specimen',body:'A pressed {{flower}} photographed overhead on handmade paper. Natural shadow under the stem, single specimen, ample margins.'}]}
]
