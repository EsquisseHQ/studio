import { Label } from '../i18n'
import { Navigation } from '../navigation'
import { AffiliatePreview, Apply, Calculator, ReferralExample } from './preview'
import { tiers } from './offer'
import { Pass, Gem } from './pass'
import { CommunityIcon } from '../community/icons'
import './affiliate.css'

export const metadata = {
  title:'Affiliate Program · Esquisse',
  description:'Preview the Esquisse affiliate program and estimate cumulative commissions over twelve months.',
  robots:{index:false,follow:false},
}

const questions = [
  ['How much do I earn?', 'The estimate uses the positive profit attributable to each referred customer before commission and corporate income tax. We deduct refunds, provider charges, payment fees, infrastructure, and direct support. General overhead and salaries are excluded. The dashboard shows each deduction.'],
  ['What counts toward my tier?', 'A unique customer qualifies after $10 in cumulative validated Esquisse revenue before tax. A smaller purchase can already earn commission. A customer who leaves does not lower your tier.'],
  ['What happens when I move up?', 'After 10 qualified referrals you unlock Silver. After 100 you unlock Gold. The new rate applies to future referrals. Each unexpired referral keeps its original rate and gets a fresh 36 or 48 months from the promotion date. Expired referrals stay expired in this simulation.'],
  ['Which purchases count?', 'All Esquisse products qualify, including Studio, API, Agentic, enterprise and BYOK. We count credits when used. For a personal provider key, only the Esquisse service fee enters the calculation.'],
  ['When would I get paid?', 'The preview models a 30-day review and monthly payouts from $20. Refunds during review reduce eligible profit. Rules for later refunds and disputes are still being evaluated. No real money is paid here.'],
  ['Can I join today?', 'Enrollment is closed. Try the application with sample details or explore a fictional partner account. No visits are attributed and no application is sent.'],
  ['How can I share Esquisse?', 'The draft covers organic tutorials, newsletters and recommendations with a clear commission disclosure. It excludes self-referrals, spam, paid ads, brand bidding and coupon sites.']
]

const footer = [
  ['Create',['Create Image','/image'],['Edit Image','/image/edit'],['Create Video','/video'],['Text to Speech','/audio?mode=speech'],['Music','/audio']],
  ['Explore',['Models','/models'],['Playground','/models/playground'],['Studios','/studios'],['Agentic','/agent'],['MCP','/mcp']],
  ['Resources',['Help Center','/creator-hub/help-center'],['Blog','/creator-hub/blog'],['Changelog','/creator-hub/changelog'],['API docs','/docs'],['Status','/status']],
  ['Esquisse',['Community','/community'],['GitHub','/more/github'],['Pricing','/pricing'],['Enterprise','/more/enterprise'],['Affiliate Program','/affiliate']],
] as const

export default function Affiliate() {
  return <div className="af-shell" id="affiliate">
    <Navigation/>
    <main className="af">
      <AffiliatePreview>
        <section className="af-hero">
          <div className="af-intro">
            <div className="af-kicker"><Label text="Esquisse Affiliate Program"/> <span><Label text="Preview"/></span></div>
            <h1><Label text="Share Esquisse."/><br/><span><Label text="Grow together."/></span></h1>
            <p><Label text="Earn up to 70% of the eligible profit from each creator you refer. Your rate starts at 50% from the first customer."/></p>
            <div className="af-actions"><a className="af-primary" href="/affiliate/dashboard"><Label text="Preview dashboard"/> <CommunityIcon name="right"/></a><Apply/></div>
            <small><Label text="Simulated program · No live enrollment or payouts"/></small>
            <a className="af-more" href="/r/lumen"><Label text="Explore a Pack"/> <CommunityIcon name="right"/></a>
          </div>
          <a className="af-stack" href="/affiliate/dashboard" aria-label="Explore a sample Silver account">
            <Pass name="Gold"/><Pass name="Bronze"/><Pass name="Silver"/>
          </a>
        </section>

        <section className="af-section">
          <h2><Label text="One partnership, three tiers"/></h2>
          <p><Label text="Share your link in a tutorial, post or newsletter. Every customer with $10 in validated pre-tax revenue counts toward your next tier."/></p>
          <div className="af-tiers">{tiers.map((t,i)=><article key={t.name} data-metal={t.name}>
            <h3><Gem name={t.name}/>{t.name}</h3>
            <strong>{t.rate}%</strong> <span><Label text="for {n} months" count={t.months}/></span>
            <p><Label text={['Your first 10 qualified clients','Clients 11 to 100','From client 101 onward'][i]}/></p>
          </article>)}</div>
          <p><Label text="Keep your tier for good. A promotion resets the time remaining on eligible referrals. Their original rates stay the same."/></p>
          <a className="af-more" href="/affiliate/dashboard#progression"><Label text="Simulate a promotion"/> <CommunityIcon name="right"/></a>
        </section>

        <section className="af-section" id="calculator">
          <h2><Label text="Earnings calculator"/></h2>
          <p><Label text="Start at Bronze and see how your earnings could grow over 12 months. The estimate uses profit after costs, before commission and corporate income tax."/></p>
          <Calculator/>
          <small><Label text="Assumes each new client qualifies immediately and generates the same profit every month. No churn or refunds. Rounded to the nearest dollar."/></small>
        </section>

        <section className="af-section af-split">
          <div><h2><Label text="Earn as your audience creates"/></h2>
            <p><Label text="Referrals pay the same usage rates as everyone else. You earn when they use their balance across Studio, API or Agentic. With a personal key, only the Esquisse service fee counts."/></p>
            <a className="af-more" href="/affiliate/dashboard#earnings"><Label text="See a commission breakdown"/> <CommunityIcon name="right"/></a>
          </div>
          <ReferralExample/>
        </section>
        <section className="af-section af-faq">
          <h2><Label text="Frequently asked questions"/></h2>
          <div>{questions.map(([question,answer])=>
            <details key={question}><summary><Label text={question}/></summary><p><Label text={answer}/></p></details>)}</div>
          <div className="af-actions"><Apply/><a className="af-secondary" href="/affiliate/dashboard#leaderboard"><Label text="Explore leaderboard"/> <CommunityIcon name="right"/></a></div>
        </section>
      </AffiliatePreview>
      <footer>
        <h2>AI-native<br/><Label text="creative suite"/></h2>
        {footer.map(([group,...links])=><div key={group}><h3><Label text={group}/></h3>
          {links.map(([label,href])=><a href={href} key={label}><Label text={label}/></a>)}</div>)}
        <div className="af-end"><a href="/"><Label text="© 2026 Esquisse"/></a><a href="/creator-hub/help-center"><Label text="Help Center"/></a><a href="#affiliate"><Label text="Back to top ↑"/></a></div>
      </footer>
    </main>
  </div>
}
