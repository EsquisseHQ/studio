import {test, expect} from '@playwright/test'
import {execFileSync} from 'node:child_process'
import {mcpClients,clientLink} from '../lib/mcp-directory'
import {draftLink, draftTypes} from '../lib/studio-drafts'

for (const width of [360,994,1280]) test('MCP shortcuts and guide history at '+width,async({page})=>{
  await page.setViewportSize({width,height:890})
  await page.goto('/models')
  await page.getByRole('button',{name:'Audio',exact:true}).click()
  const audio=page.getByRole('region',{name:'Audio menu'})
  await expect(audio).toBeVisible()
  const audioWidth=await audio.evaluate(el=>el.getBoundingClientRect().width)
  await page.getByRole('button',{name:'MCP',exact:true}).click()
  const menu=page.getByRole('region',{name:'MCP menu'})
  await expect(menu).toBeInViewport({ratio:0.99})
  expect(await menu.evaluate(el=>el.getBoundingClientRect().width)).toBe(audioWidth)
  const tiles=await menu.locator('.client-tile').evaluateAll(items=>items.map(el=>{
    const {x,y}=el.getBoundingClientRect()
    return {x,y}
  }))
  expect(new Set(tiles.map(tile=>tile.y)).size).toBe(2)
  expect(new Set(tiles.map(tile=>tile.x)).size).toBe(4)
  expect(tiles.slice(0,4).map(tile=>tile.x)).toEqual(tiles.slice(4).map(tile=>tile.x))
  const labels=['ChatGPT','Claude','Claude Code','Codex','Hermes','Grok Bot','CLI','Other']
  await expect(menu.getByRole('link')).toHaveText(labels)
  await menu.getByRole('link',{name:'Claude Code',exact:true}).click()
  await expect(page).toHaveURL(/\/mcp\?client=claude-code$/)
  const nav=page.getByRole('navigation',{name:'Integration guides'})
  await expect(nav.getByRole('link')).toHaveText(labels)
  await expect(nav.locator('a[aria-current=page]')).toHaveText('Claude Code')
  await nav.getByRole('link',{name:'Codex'}).click()
  await expect(page.getByRole('code')).toContainText('codex mcp add esquisse --url')
  await page.goBack()
  await expect(nav.locator('a[aria-current=page]')).toHaveText('Claude Code')
  for(const client of mcpClients){
    const link=nav.getByRole('link',{name:client.name,exact:true})
    await expect(link).toHaveAttribute('href',clientLink(client))
    await link.click()
    await expect(link).toHaveAttribute('aria-current','page')
    await expect(page.getByRole('heading',{name:client.name,exact:true})).toBeVisible()
    expect(await page.evaluate(()=>document.body.scrollWidth <= innerWidth)).toBe(true)
  }
  await expect(page.getByRole('code')).toHaveText(new URL('/api/mcp',page.url()).href)
  await page.getByLabel('Image draft prompt').fill('Studio light & gold')
  await page.getByRole('link',{name:'Open in Studio'}).click()
  await expect(page.locator('#prompt')).toHaveValue('Studio light & gold')
})

test('MCP guide copies local commands and offers manual handoff for cloud clients',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
    writeText:async (text:string)=>sessionStorage.setItem('test-copy',text)
  }}))
  const copied=()=>page.evaluate(()=>sessionStorage.getItem('test-copy'))
  await page.goto('/mcp')
  const nav=page.getByRole('navigation',{name:'Integration guides'})
  for(const [name,entry] of [['Claude','Connectors'],['ChatGPT','Plugins'],['Grok Bot','Connect apps']]){
    await nav.getByRole('link',{name,exact:true}).click()
    await expect(nav.locator('a[aria-current=page]')).toHaveText(name)
    await expect(page.locator('.mcp-instructions')).toContainText(entry)
    await expect(page.locator('.mcp-instructions')).not.toContainText('127.0.0.1')
    await expect(page.locator('.mcp-window header')).toContainText(name)
    await expect(page.locator('.mcp-alternative')).toContainText('or')
    await page.getByRole('button',{name:'Try with a prompt'}).click()
    await expect(page.locator('.mcp-question')).toContainText('Write an image prompt')
    if(name==='Claude') await expect(page.locator('.mcp-launch')).toHaveAttribute('href','https://claude.ai/duet')
    await page.getByRole('button',{name:'Copy example brief'}).click()
    await expect.poll(copied).toContain('perfume campaign')
    await page.getByRole('button',{name:'View MCP setup'}).click()
    await expect(page.locator('.mcp-launch')).toContainText(name)
  }
  for(const [name,prefix] of [['Claude Code','claude mcp add --transport http esquisse'],['Codex','codex mcp add esquisse --url'],['Hermes','hermes mcp add esquisse --url']]){
    await nav.getByRole('link',{name,exact:true}).click()
    const command=prefix+' '+new URL('/api/mcp',page.url()).href
    await expect(page.locator('.mcp-console')).toContainText('create_draft')
    await page.getByRole('button',{name:'Copy command'}).click()
    await expect.poll(copied).toBe(command)
    await page.getByRole('button',{name:'Copy setup prompt for '+name}).click()
    await expect.poll(copied).toContain('Set up Esquisse for '+name)
    expect(await copied()).toContain(command)
  }
  await nav.getByRole('link',{name:'CLI',exact:true}).click()
  await expect(page.locator('.mcp-guide [download]')).toHaveCount(0)
  await expect(page.locator('.mcp-guide')).not.toContainText(/download|esquisse\.mjs|npm install/i)
  await expect(page.locator('.mcp-instructions li')).toHaveCount(2)
  await page.getByRole('button',{name:'Copy prompt for your agent'}).click()
  await expect.poll(copied).toBe(await page.locator('.mcp-agent-prompt').textContent())
  expect(await copied()).toContain(new URL('/api/mcp',page.url()).href)
  expect(await copied()).toContain('Streamable HTTP')
  expect(await copied()).toContain('create_draft')
  expect(await copied()).toContain('without generating')
  await nav.getByRole('link',{name:'Other'}).click()
  await page.getByRole('button',{name:'Copy MCP URL'}).click()
  await expect.poll(copied).toBe(new URL('/api/mcp',page.url()).href)
})

test('MCP opens the platform directly and leaves the Studio draft intact',async({page,context})=>{
  await page.goto('/mcp')
  const nav=page.getByRole('navigation',{name:'Integration guides'})
  const draft=page.getByLabel('Image draft prompt')
  await draft.fill('My local draft')
  const launch=page.locator('.mcp-launch')
  for(const [name,url] of [['ChatGPT','https://chatgpt.com/plugins'],['Claude','https://claude.ai/customize/connectors']]){
    await context.route(url,route=>route.fulfill({contentType:'text/html',body:'Platform sign-in'}))
    await nav.getByRole('link',{name,exact:true}).click()
    await expect(launch).toHaveAttribute('href',url)
    await expect(launch.locator('.mcp-icon')).toBeVisible()
    await expect(launch.locator('svg')).toHaveCount(0)
    const [popup]=await Promise.all([page.waitForEvent('popup'),launch.click()])
    await expect(popup).toHaveURL(url)
    await expect(popup.locator('body')).toHaveText('Platform sign-in')
    await popup.close()
    await expect(draft).toHaveValue('My local draft')
  }
  for(const [name,scheme] of [['Claude Code','claude://code/new?q='],['Codex','codex://threads/new?prompt='],['Hermes','hermes://launch'],['Grok Bot','grokbot://app/v1/prompt?text=']]){
    await nav.getByRole('link',{name,exact:true}).click()
    await expect(launch).toHaveText('Open '+name)
    const uri=await launch.getAttribute('href')
    expect(uri?.startsWith(scheme)).toBe(true)
    if(name==='Grok Bot') expect(uri).not.toContain('127.0.0.1')
    if(name==='Claude Code'||name==='Codex') expect(decodeURIComponent(uri!)).toContain('mcp add')
  }
})

test('MCP shows a selectable command when clipboard access is denied',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}))
  await page.goto('/mcp?client=codex')
  await page.getByRole('button',{name:'Copy command'}).click()
  await expect(page.getByRole('textbox',{name:'Copy command'})).toHaveValue('codex mcp add esquisse --url '+new URL('/api/mcp',page.url()).href)
  await expect(page.getByText('Copied',{exact:true})).toHaveCount(0)
})

test('MCP examples land in the four editors with the exact draft',async({page})=>{
  const editors=['#prompt','#vc-prompt','.sp-script textarea','#music-prompt']
  for(const [index,selector] of editors.entries()){
    await page.goto('/mcp')
    const cards=page.getByRole('region',{name:'Create content with Esquisse'}).getByRole('link')
    await expect(cards).toHaveCount(4)
    const href=await cards.nth(index).getAttribute('href')
    const prompt=decodeURIComponent(href!.split('#')[1].split('=')[1])
    await cards.nth(index).click()
    await expect(page.locator(selector)).toHaveValue(prompt)
  }
})

test('MCP discovery, CLI and tool calls produce draft links only',async({request,baseURL})=>{
  const origin=new URL(baseURL!).origin
  const headers={Accept:'application/json, text/event-stream'}
  const send=(method:string,params={},id:number|undefined=1)=>request.post('/api/mcp',{headers,data:{jsonrpc:'2.0',id,method,params}})
  const init=await (await send('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}})).json()
  expect(init.result.protocolVersion).toBe('2025-11-25')
  expect((await request.post('/api/mcp',{headers,data:{jsonrpc:'2.0',method:'notifications/initialized'}})).status()).toBe(202)
  const list=await (await send('tools/list')).json()
  expect(list.result.tools.map((tool:{name:string})=>tool.name)).toEqual(['create_draft'])
  const prompt='Lumière bleue & lilas #2 + 5%'
  for(const type of draftTypes){
    const result=await (await send('tools/call',{name:'create_draft',arguments:{type,prompt}})).json()
    expect(result.result.content[0].text).toBe(origin+draftLink(type,prompt))
  }
  const bad=await (await send('tools/call',{name:'create_draft',arguments:{type:'image',prompt:' '}})).json()
  expect(bad.result.isError).toBe(true)
  expect((await request.post('/api/mcp',{headers:{origin:'https://example.invalid'},data:{}})).status()).toBe(403)
  const cli=execFileSync(process.execPath,['scripts/esquisse.mjs',origin,'music',prompt],{encoding:'utf8',timeout:12000})
  expect(cli.trim()).toBe(origin+draftLink('music',prompt))
})
