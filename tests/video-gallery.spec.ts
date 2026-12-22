import {test,expect} from '@playwright/test'
import {execFileSync} from 'node:child_process'
import {readFile,writeFile} from 'node:fs/promises'
import {providerJob} from '../app/api/video/edit/provider'
import {voiceTrack} from '../app/api/video/edit/local'
import {panel} from '../lib/video-edit'

test('clip actions, quick editors and confirmation',async({page})=>{
  await page.goto('/video/edit?tool=depth')
  const card=page.getByRole('article').first()
  const act=async(name:string,quick=false)=>{
    await card.hover()
    await card.getByRole('button',{name:quick?'Quick actions':'More actions'}).click()
    await page.getByRole('menuitem',{name,exact:true}).click()
  }
  await act('Open')
  await expect(page.getByRole('dialog').locator('video')).toBeVisible()
  await page.keyboard.press('Escape')
  await act('Share')
  await expect(page.getByRole('button',{name:'Copy local link'})).toBeVisible()
  await page.keyboard.press('Escape')
  await act('Publish')
  await expect(page.getByRole('dialog')).toContainText('Sign in')
  await page.keyboard.press('Escape')
  for(const name of ['Change Color Palette','Relight','Translate','Change Voice']){
    await act(name,true)
    await expect(page.locator('.ve-hero h1')).toHaveText(name)
    await expect(page.locator('.ve-pick').first()).toContainText('Final Turn.mp4')
    if(name==='Translate'||name==='Change Voice'){
      await page.getByRole('button',{name:'Generate',exact:true}).click()
      await expect(page.getByRole('dialog')).toContainText('ElevenLabs')
      await page.getByRole('button',{name:'Cancel',exact:true}).click()
    }
  }
  await act('Reuse')
  await expect(page.getByRole('textbox',{name:'Prompt'})).toHaveValue(/coupe/)
  await expect(page.getByText(/Free 1080p/)).toHaveCount(0)
})

test('filters, downloads, folders, trash, undo and layouts persist',async({page})=>{
  await page.setViewportSize({width:1550,height:910})
  await page.goto('/video/edit')
  const clips=page.getByRole('article')
  const first=clips.first()
  const btn=(name:string)=>page.getByRole('button',{name,exact:true}).first()
  await first.hover()
  await btn('Like').click()
  await expect(page.getByText('Added to favourites')).toBeVisible()
  const file=page.waitForEvent('download')
  await first.getByRole('link',{name:/Download/}).click()
  await file
  await btn('Filter').click()
  await btn('Liked').click()
  await btn('Downloaded').click()
  await expect(clips).toHaveCount(1)
  await btn('All models').click()
  await page.getByRole('checkbox',{name:'Sample videos'}).check()
  await btn('Date range').click()
  await expect(page.getByText('Today',{exact:true})).toBeVisible()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await first.locator('.ve-select').check()
  await btn('Add to folder selected').click()
  await page.getByLabel('Folder name').fill('Review')
  await btn('Create & add').click()
  await expect(page.getByText('Added to folder')).toBeVisible()
  await btn('View').click()
  await btn('Grid').click()
  await page.getByRole('slider',{name:/Card size/}).press('Home')
  await btn('Masonry').click()
  await page.reload()
  await expect(page.locator('.ve-feed')).toHaveAttribute('data-layout','masonry')
  await expect(clips).toHaveCount(3)
  await expect(first.getByRole('button',{name:'Unlike'})).toHaveCount(1)
  await btn('Delete').click()
  await btn('Move to trash').click()
  await expect(clips).toHaveCount(2)
  await btn('Undo').click()
  await expect(clips).toHaveCount(3)
  await page.goto('/assets?section=projects')
  await expect(page.getByText('Review',{exact:true}).first()).toBeVisible()
})

test('local link, profile Shots and removal stay in the same library',async({page,baseURL})=>{
  const user={id:'video-tester',name:'Gallery Tester',email:'gallery@example.test',createdAt:'2026-01-01T00:00:00Z'}
  await page.route('**/api/auth/get-session*',route=>route.fulfill({json:{user,session:{id:'local',userId:user.id,expiresAt:'2099-01-01T00:00:00Z'}}}))
  await page.route('**/api/studio/gallery',route=>route.fulfill({json:[]}))
  await page.addInitScript(()=>{
    let value=''
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async(s:string)=>{value=s},readText:async()=>value}})
  })
  const video=page.getByRole('article',{name:'At Water Level.mp4'})
  async function action(name:string){
    await video.hover()
    await video.getByRole('button',{name:'More actions'}).click()
    await page.getByRole('menuitem',{name,exact:true}).click()
  }
  await page.goto('/video/edit')
  await action('Share')
  await page.getByRole('button',{name:'Copy local link'}).click()
  await expect(page.getByText('Local link copied')).toBeVisible()
  const link=await page.evaluate(()=>navigator.clipboard.readText())
  expect(link).toBe(new URL('/video/edit?clip=wave',baseURL).href)
  await page.goto(link)
  await expect(page.getByRole('article').first()).toHaveAccessibleName('At Water Level.mp4')
  await action('Publish')
  await page.getByRole('button',{name:'Publish to Shots'}).click()
  await expect(page.getByText('Published to profile Shots')).toBeVisible()
  await page.goto('/profile')
  await expect(page.getByRole('button',{name:'At Water Level.mp4'})).toBeVisible()
  await page.goto(link)
  await action('Publish')
  await page.getByRole('button',{name:'Remove from Shots'}).click()
  await expect(page.getByText('Removed from Shots')).toBeVisible()
})

test('Hide failed excludes only videos that could not load',async({page})=>{
  await page.route('**/media/coupe.mp4',route=>route.abort())
  await page.goto('/video/edit')
  await expect(page.getByText(/Preview unavailable/)).toBeVisible()
  await page.getByRole('button',{name:'Filter',exact:true}).click()
  const hide=page.getByRole('switch',{name:'Hide failed'})
  await hide.click()
  await expect(page.getByRole('article')).toHaveCount(2)
  await hide.click()
  await expect(page.getByRole('article')).toHaveCount(3)
})

test('mobile menu fits screen and select all downloads a ZIP',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  await page.goto('/video/edit')
  const first=page.getByRole('article').first()
  await first.getByRole('button',{name:'More actions'}).click()
  await expect(page.getByRole('menuitem',{name:'Delete'})).toBeInViewport()
  await page.keyboard.press('Escape')
  await first.locator('.ve-select').check()
  await page.getByRole('button',{name:'Select all',exact:true}).click()
  await expect(page.getByText('3 selected')).toBeVisible()
  const file=page.waitForEvent('download')
  await page.getByRole('button',{name:'Download selected'}).click()
  expect((await file).suggestedFilename()).toMatch(/zip$/)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})

test('voice extraction, replacement, local filters and paid parameters',async({request,baseURL},testInfo)=>{
  const src=testInfo.outputPath('spoken.mp4')
  execFileSync('ffmpeg',['-v','error','-i','public/media/coupe.mp4','-i','public/media/speech-slt.wav','-map','0:v','-map','1:a','-t','1','-c:v','copy','-c:a','aac',src])
  const file=new File([new Uint8Array(await readFile(src))],'spoken.mp4',{type:'video/mp4'})
  const sound=await voiceTrack(file)
  const remux=await voiceTrack(file,await sound.arrayBuffer())
  expect(remux.type).toBe('video/mp4')
  const wav=await readFile('public/media/speech-slt.wav')
  expect((await voiceTrack(file,new Uint8Array(wav).buffer)).type).toBe('video/mp4')
  expect(providerJob(panel('voice'),'track',[],[],0).input).toMatchObject({audio_url:'track',voice:'Aria'})
  expect(providerJob(panel('translate'),'clip',[],[],0).input).toMatchObject({target_lang:'fr',video_url:'clip'})
  for(const tool of ['voice','relight','palette','translate'] as const){
    const settings=tool==='translate'?panel(tool):panel(tool,'local')
    const result=await request.post('/api/video/edit',{headers:{'X-Esquisse-Client':'studio',Origin:new URL(baseURL!).origin},
      multipart:{video:{name:file.name,mimeType:file.type,buffer:await readFile(src)},settings:JSON.stringify(settings)}})
    if(tool==='translate'){expect(result.status()).toBe(403);continue}
    expect(result.status()).toBe(200)
    const out=testInfo.outputPath(tool+'.mp4')
    await writeFile(out,await result.body())
    const streams=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',out],{encoding:'utf8'})).streams
    expect(streams.map((s:{codec_type:string})=>s.codec_type)).toEqual(['video','audio'])
  }
})
