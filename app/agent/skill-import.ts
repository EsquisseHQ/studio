export class SkillImportError extends Error {}

// Read instructions only. Companion files stay in the archive.
export async function importSkill(file:File) {
  if(!/\.(skill|zip|md)$/i.test(file.name)) throw new SkillImportError('Choose a .skill, .zip or Markdown file.')
  if(file.size>5*1024*1024) throw new SkillImportError('Choose a file smaller than 5 MB.')
  const limit=128*1024
  let bytes=new Uint8Array(await file.arrayBuffer())
  let fallback=file.name.replace(/\.[^.]+$/,'')
  if(/\.zip$/i.test(file.name) || (bytes[0]===80 && bytes[1]===75)) {
    const {unzipSync}=await import('fflate')
    let count=0
    const entries=unzipSync(bytes,{filter:entry=>{
      if(!/^(?:[^/\\]+\/)?SKILL\.md$/i.test(entry.name) || entry.name.startsWith('../')) return false
      return ++count===1 && entry.originalSize<=limit
    }})
    if(count!==1) throw new SkillImportError('Choose an archive containing exactly one SKILL.md at its root or in a folder.')
    const path=Object.keys(entries)[0]
    if(!path) throw new SkillImportError('SKILL.md must be under 128 KB.')
    if(path.includes('/')) fallback=path.split('/')[0]
    bytes=new Uint8Array(entries[path])
  }
  if(bytes.length>limit) throw new SkillImportError('Instructions must be under 128 KB.')
  const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/\r\n/g,'\n').trim()
  const header=raw.match(/^---\n([\s\S]*?)\n---(?:\n|$)/)
  const instruction=raw.slice(header?.[0].length ?? 0).trim()
  if(!instruction || instruction.includes('\0')) throw new SkillImportError('This file has no readable instructions.')
  const name=header?.[1].match(/^name:[ \t]*(.+)$/mi)?.[1].trim().replace(/^["']|["']$/g,'')
    || instruction.match(/^#\s+(.+)$/m)?.[1] || fallback
  return {name:name.slice(0,80),instruction}
}
