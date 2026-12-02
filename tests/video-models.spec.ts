import { expect, test } from '@playwright/test'

for (const width of [390,1280]) {
  test('video input modes keep the prompt in place at '+width+'px', async ({page}) => {
    await page.setViewportSize({width,height:820})
    await page.goto('/video')
    const form = page.getByRole('form',{name:'Create a video'})
    const prompt = form.locator('.vc-prompt')
    const references = form.locator('.vc-media-box')
    await form.getByRole('button',{name:'References',exact:true}).scrollIntoViewIfNeeded()
    const referenceBounds = await references.boundingBox()
    const promptBounds = await prompt.boundingBox()
    await form.getByRole('button',{name:'Frames',exact:true}).click()
    await expect.poll(() => form.locator('.vc-frames').boundingBox()).toEqual(referenceBounds)
    await form.getByLabel('First frame',{exact:true}).setInputFiles('public/studies/portrait.webp')
    await expect.poll(() => prompt.boundingBox()).toEqual(promptBounds)
    await form.getByRole('button',{name:'References',exact:true}).click()
    await form.getByLabel('Add references').setInputFiles(Array(9).fill('public/studies/portrait.webp'))
    await expect.poll(() => references.boundingBox()).toEqual(referenceBounds)
    await expect.poll(() => prompt.boundingBox()).toEqual(promptBounds)
    expect(await references.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true)
  })

  test('video model series, search and edit drafts at '+width+'px', async ({page}) => {
    await page.setViewportSize({width,height:820})
    await page.goto('/video')
    const form = page.getByRole('form',{name:'Create a video'})
    const trigger = form.getByRole('button',{name:/^Model:/})
    await expect(trigger.locator('.vc-series-mark svg')).toBeVisible()
    await form.getByRole('button',{name:'Duration: 9s'}).click()
    const slider = form.getByRole('slider',{name:'Total duration'})
    const track = (await slider.boundingBox())!
    const ticks = await form.locator('.vc-scale span').evaluateAll(elements => elements.map(element => {
      const {x,width} = element.getBoundingClientRect()
      return {seconds:element.textContent!,center:x+width/2}
    }))
    expect(ticks.map(tick => tick.seconds)).toEqual(['4','10','15','20','30'])
    for (const [index,tick] of ticks.entries()) {
      const interval = (ticks[4].center-ticks[0].center)/4
      expect(tick.center).toBeCloseTo(ticks[0].center+index*interval,0)
      await page.mouse.click(tick.center,track.y+track.height/2)
      await expect(slider).toHaveAttribute('aria-valuenow',tick.seconds)
    }
    await slider.press('Escape')
    await form.getByRole('button',{name:'Quality: 1080p'}).click()
    const quality = form.getByRole('group',{name:'Choose quality'})
    await expect(quality.getByRole('button',{name:'1080p'})).toHaveAttribute('aria-pressed','true')
    await quality.getByRole('button',{name:'720p'}).click()
    await expect(form.getByRole('button',{name:'Quality: 720p'})).toBeFocused()
    const ratio = form.getByRole('button',{name:'Aspect ratio: 9:16'})
    await ratio.click()
    const ratios = form.getByRole('group',{name:'Choose aspect ratio'})
    await expect(ratios.getByRole('button')).toHaveCount(6)
    await expect(ratios.getByRole('button',{name:'9:16',exact:true})).toHaveAttribute('aria-pressed','true')
    if (width === 1280) {
      const field = (await ratio.boundingBox())!
      expect((await ratios.boundingBox())!.x).toBeCloseTo(field.x+field.width+8,0)
    }
    await ratios.getByRole('button',{name:'21:9',exact:true}).click()
    await trigger.click()
    const picker = page.getByRole('dialog',{name:'Video models'})
    await picker.getByRole('button',{name:'Seedance',exact:true}).click()
    const variants = picker.getByRole('region',{name:'Seedance series'})
    await expect(variants.locator('.vc-model-row')).toHaveCount(5)
    await variants.getByRole('button',{name:/^Seedance 2.5 Draft/}).click()
    await expect(trigger.locator('.vc-series-mark i')).toHaveCSS('mask-image',/bytedance/)
    await expect(ratio).toBeVisible()
    await expect(form.locator('.vc-setting').filter({hasText:'Quality'})).toContainText('480p')
    await trigger.click()
    await picker.getByRole('searchbox').fill('flash edit')
    await expect(picker.locator('.vc-model-row')).toHaveCount(2)
    await picker.getByRole('button',{name:/Gemini Omni Flash 1.2 Edit/}).click()
    await form.getByLabel('Prompt',{exact:true}).fill('Warm afternoon light.')
    await expect(form.getByRole('button',{name:'Preview draft'})).toBeDisabled()
    await form.getByLabel('Add source video').setInputFiles('public/media/coupe.mp4')
    await form.getByRole('button',{name:'Preview draft'}).click()
    await expect(page.getByRole('article',{name:'Video draft'}).locator('.vc-model')).toHaveText('Gemini Omni Flash 1.2 Edit')
    await trigger.click()
    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
  })
}
