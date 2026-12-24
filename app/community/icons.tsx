const paths={
  packs:'m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
  filters:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  recreate:'M3 11V9a4 4 0 0 1 4-4h13m-4-4 4 4-4 4M21 13v2a4 4 0 0 1-4 4H4m4-4-4 4 4 4',
  copy:'M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM3 15V5a2 2 0 0 1 2-2h10',
  share:'M3 19q1-10 11-11V3l8 9-8 8v-5q-7-1-11 4Z',
  download:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.5',
  prompt:'M3 5h18M3 11h10M3 17h6m8-5 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z',
  check:'m4 12 5 5L20 6',
  left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',
  expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  shots:'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 12h18M12 3v18',
  forum:'M5 16H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 4z M11 17h5l4 4v-3a2 2 0 0 0 2-2V9 M6 7h8M6 10h4',
  play:'M7 4v16l13-8Z',pause:'M7 5v14M17 5v14',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16.5 7.5l-3 6-6 3 3-6z',
  heart:'M12 21S2 15 2 8.7C2 3 9 1.4 12 6.4 15 1.4 22 3 22 8.7 22 15 12 21 12 21Z',
  plus:'M12 5v14M5 12h14',search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  up:'M12 20V4m-7 7 7-7 7 7',down:'M12 4v16m-7-7 7 7 7-7',close:'M5 5l14 14M5 19 19 5',
  open:'M6 18 18 6M6 6h12v12',comment:'M3 5h18v13H9l-6 4z',
  muted:'M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5',sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  image:'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h.1',
  video:'M3 6h12v12H3zM15 10l6-4v12l-6-4'
}
export function CommunityIcon({name}:{name:keyof typeof paths}){
  return <svg width="18" height="18" viewBox="0 0 24 24" fill={name==='play'?'currentColor':'none'} stroke="currentColor"
    strokeWidth={name==='pause'?3:1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}
