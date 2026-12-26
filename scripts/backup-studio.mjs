import {backup, DatabaseSync} from 'node:sqlite'
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs'
import path from 'node:path'

// Keep snapshots out of the web root and never include .env.local or provider.key.
// Pause writes first for consistency across the two independent databases.
const dir=path.resolve(process.env.ESQUISSE_DATA_DIR || '.esquisse')
const backups=path.join(dir,'backups')
mkdirSync(backups,{recursive:true,mode:0o700})
const snapshot=mkdtempSync(path.join(backups,new Date().toISOString().replaceAll(':','-')+'-'))
for(const name of ['accounts.sqlite','studio.sqlite']) {
  const source=new DatabaseSync(path.join(dir,name),{readOnly:true})
  const destination=path.join(snapshot,name)
  try {await backup(source,destination)}
  finally {source.close()}
  const copy=new DatabaseSync(destination,{readOnly:true})
  try {
    if(copy.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok' ||
      copy.prepare('PRAGMA foreign_key_check').get()) throw Error('Invalid snapshot of '+name)
  } finally {copy.close()}
}
writeFileSync(path.join(snapshot,'COMPLETE'),new Date().toISOString()+'\n',{flag:'wx'})
console.log(snapshot)
