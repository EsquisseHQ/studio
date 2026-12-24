export function profileUsername(name:string,username?:string) {
  if(typeof username==='string' && /^[a-zA-Z0-9_]{1,48}$/.test(username))return username
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,48) || 'creator'
}
