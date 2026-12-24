export const plans = [
  {name:'Free', audience:'Explore the studio at your own pace.', monthly:0, annual:0,
    features:['Local image simulator', 'Video and audio studies', 'Model playground preview']},
  {name:'Creator', audience:'A workspace for independent creators.', monthly:15, annual:144,
    features:['Everything in Free', 'Project folders', 'Reusable creative presets']},
  {name:'Team', audience:'A shared workspace for production teams.', monthly:30, annual:288,
    features:['Everything in Creator', 'Shared project library', 'Workspace roles']}
] as const
