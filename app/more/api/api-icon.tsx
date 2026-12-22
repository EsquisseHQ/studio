const icons = {
  providers: 'M14 7l4-4m-1 7 4-4M10 4l10 10m-9-9-5 5a5.66 5.66 0 0 0 8 8l5-5M6 18l-4 4',
  routing: 'M5 20V9a4 4 0 0 1 4-4h10 M15 1l4 4-4 4 M5 16a5 5 0 0 1 5-5h1a5 5 0 0 1 5 5v4 M12 16l4 4 4-4',
  plus: 'M5 12h14 M12 5v14',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0z M16 16l5 5',
  sidebar: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2z M9 4v16',
  close: 'M6 6l12 12 M18 6 6 18',
  status: 'M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6z M5 12h4l2-4 2 7 2-3h4',
  card: 'M3 5h18v14H3z M3 9h18 M6 15h4',
  filter: 'M3 6h18 M6 12h12 M9 18h6',
  analytics: 'M3 3v18h18 M7 16v-5 M12 16V6 M17 16v-8',
  calendar: 'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4',
  download: 'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',
  wallet: 'M3 6l14-3v3 M3 6h18v14H3z M16 11h5v5h-5z',
  repeat: 'M4 10a8 8 0 0 1 14-4l2 2 M20 3v5h-5 M20 14a8 8 0 0 1-14 4l-2-2 M4 21v-5h5',
  dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  explore: 'M12 2 22 8v8l-10 6-10-6V8z M2 8l10 6 10-6 M12 14v8',
  keys: 'M14 3a6 6 0 0 0-5.5 8.5L2 18v4h4v-3h3v-3l3-3A6 6 0 1 0 14 3z M16 7h.01',
  docs: 'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6',
  documentation: 'M12 5Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 1v15',
  pricing: 'M3 3h8l10 10-8 8L3 11z M7 7h.01',
} as const

export function Icon({name}: {name: keyof typeof icons}) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d={icons[name]} /></svg>
}
