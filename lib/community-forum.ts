export const defaults=[
  ['Feedback','Share work in progress and get a second opinion on composition, light and motion.'],
  ['Workflows','Break down a process, share a prompt or explain how you got the shot.'],
  ['Models','Compare models, trade test results and discuss new releases.'],
  ['Questions','Ask other creators for help with a tool, a technique or a project.']
] as const
export type Community={name:string;description:string;rules:string;members:number;joined:boolean;mine:boolean;posts:number}
export type Message={id:string;author:string;mine:boolean;body:string;created:number}
export type Thread=Message & {topic:string;shot:string|null;title:string;score:number;vote:number;replies:Message[]}
export type BoardData={communities:Community[];threads:Thread[];alias:string|null}
