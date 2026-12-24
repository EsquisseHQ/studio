'use client'

import { useDisplay } from './display-currency'
import { translator, useLanguage } from './language'

const studios = [
  {name: 'Image', href: '/image', image: 'portrait', action: 'Create an image'},
  {name: 'Video', href: '/video', image: 'coupe', action: 'Explore shots'},
  {name: 'Audio', href: '/audio', image: 'chrome', action: 'Listen to loops'}
] as const

export function HomeContent({provider,fee}:{provider:number,fee:number}) {
  const language = useLanguage()
  const t = translator(language)
  const fx=useDisplay()
  const price=fx.cents
  return <><main className="home" lang={language}>
    <section className="home-hero" aria-labelledby="home-title">
      <div className="hero-copy">
        <h1 id="home-title">{t('Know the price')}<br /><span>{t('before you create.')}</span></h1>
        <p>{t('See the model cost and studio fee before you generate.')}</p>
        <a className="hero-open" href="/image">{t('Open Studio')}</a>
      </div>
      <div className="glass-form" aria-hidden="true"><img src="/esquisse-glass.webp" alt="" fetchPriority="high" /></div>
    </section>

    <section className="studio-shelf" aria-labelledby="studios-title">
      <div className="home-section-head"><h2 id="studios-title">{t('Explore the studios')}</h2>
        <a className="quiet-link" href="/models?view=compare">{t('Compare models')}</a></div>
      <div className="home-studios">{studios.map(s =>
        <article key={s.href}>
          <a className="studio-cover" href={s.href}>
            <img src={'/studies/' + s.image + '.webp'} alt="" loading="lazy" />
            <span className="cover-label"><small>{t(s.action)}</small><strong>{t(s.name)}</strong></span>
          </a>
          {s.href === '/image' && <section id="devis" className="sample-quote" aria-labelledby="quote-title">
            <div className="quote-head"><h3 id="quote-title">{t('Sample quote')}</h3><small>FLUX 1.1 [pro] · {t('1 image')}</small></div>
            <dl>
              <div><dt>{t('Estimated provider cost')}</dt><dd>{price(provider)}</dd></div>
              <div><dt>{t('Simulated studio fee')}</dt><dd>{price(fee)}</dd></div>
              <div className="quote-total"><dt>{t('Estimated total before tax')}</dt><dd>{price(provider + fee)}</dd></div>
            </dl>
            <div className="quote-foot"><small>{t('Esquisse collects {amount} in this prototype.').replace('{amount}',fx.centsText(0))}</small><a href="/pricing">{t('Pricing')}</a></div>
          </section>}
        </article>
      )}</div>
    </section>
  </main>
  <footer className="home-footer" lang={language}>
    <strong><img src="/esquisse-logo.png" alt="" width="24" height="24"/>Esquisse</strong>
    <a href="/community">{t('Community')}</a>
    <a href="/more/github">GitHub</a>
    <a href="/affiliate">{language==='en'?'Affiliate Program':t('Affiliate program')}</a>
  </footer></>
}
