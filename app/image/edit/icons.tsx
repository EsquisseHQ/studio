const paths={
  filter:'M3 5h18M6 12h12m-9 7h6',check:'M4 12l5 5L20 6',
  cloud:'M6 18a7 7 0 1 1 12-9 4.5 4.5 0 0 1 1 9m-7 3V11m-4 4 4-4 4 4',
  line:'M4 20 20 4',arrow:'M4 20 20 4m-10 0h10v10',rectangle:'M3 5h18v14H3z',circle:'M12 2a10 10 0 1 0 .1 0z',
  lasso:'M4 7Q6 3 10 3M14 3q5 1 7 6M22 13q0 5-5 7m-4 1q-5 0-8-3m-2-3q-2-2-1-5M9 10Q8 5 15 7',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  text:'M4 8V4h16v4m-8-4v16m-4 0h8',crop:'M6 2v16h16M2 6h16v16',
  upscale:'M14 4h6v6m0-6-7 7M4 14v6h6m-6 0 7-7',
  cut:'M3 3h18v18H3zM3 21 21 3M10 21l11-11m-4 11 4-4',
  grade:'M17 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0m10 0a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  enhance:'M3 18 16 5l3 3L6 21zM12 9l3 3M5 3v6M2 6h6m10 9v6m-3-3h6',
  relight:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  angles:'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5m-9 5v9',
  move:'M4 3l16 9-7 1-3 7z',pan:'M7 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-13 4l-4-7q1-3 5 2',
  select:'M10 4h9q1 0 1 1v6M4 10v9q0 1 1 1h6M5 1v7M1.5 4.5h7m9.5 9v8m-4-4h8',
  ellipse:'M12 3a9 9 0 0 1 6 2M21 10v4m-3 5a9 9 0 0 1-6 2M8 20a9 9 0 0 1-5-6m0-4a9 9 0 0 1 5-6',
  canvas:'M4 15 16 3l5 5L9 20l-7 2zM13 6l5 5M4 15l5 5',eraser:'M2 14 14 2l8 8-11 11H9zM7 9l8 8m-4 4h11',
  inpaint:'M2 21h20M6 17l2-5L18 2l4 4-10 10-6 1zM14 6l4 4',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',next:'m9 6 6 6-6 6',back:'m15 6-6 6 6 6',close:'M6 6l12 12M6 18 18 6',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  heart:'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5z',
  more:'M5 12h.2m6.8 0h.2m6.8 0h.2',remove:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',
  redo:'M15 5l6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
  eye:'M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hidden:'M3 3l18 18M10 5q7-1 12 7l-3 4M5 8l-3 4q6 9 14 6',
  up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',
  gallery:'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M16 8h.1',
}
export function Icon({name}:{name:keyof typeof paths}){
  return <svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={name==='more'?3:1.75} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}
