import { Navigation } from '../navigation'
import { AffiliatePreview, Apply, Calculator } from './preview'
import { offer } from './offer'
import './affiliate.css'

export const metadata = {
  title:'Affiliate Program · Esquisse',
  description:'Preview the Esquisse affiliate program and estimate cumulative commissions over twelve months.',
  robots:{index:false,follow:false},
}

const steps = [
  ['M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 20v-1a6 6 0 0 1 8-5m3 4 2 2 5-6',
   'Sign up & Apply', 'Tell us where you’d share Esquisse. Complete the short form to see your personal link.'],
  ['M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2m3 6a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
   'Share your link', 'Add it to a tutorial, a video description or a newsletter where you already share your work.'],
  ['M12 1v22m6-17C16 2 6 2 6 7c0 6 12 4 12 10 0 5-10 5-12 1',
   'Earn commission', 'See how a new subscription and each eligible renewal could contribute to your earnings.'],
]

const benefits = [
  ['M3 5h18v14H3zM3 9h18M6 15h5','Cash commissions','The calculator shows earnings in dollars so you can compare them with your other sources of income.'],
  ['M5 19 19 5M9 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm11 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
   'A discount worth sharing','Your audience could get up to '+offer.discount+'% off for three hours after opening your referral link.'],
  ['M3 3v18h18M7 16v-5m5 5V6m5 10V9','Clear referral tracking','A personal link would connect each eligible subscription and renewal to the creator who recommended Esquisse.'],
  ['M3 17 10 10l4 4 7-9m-7 0h7v7','Room to grow','Higher referral revenue could unlock a better rate, up to '+offer.rate+'% of eligible subscription payments.'],
]

const questions = [
  ['Who can join?', 'Anyone with an audience can try the application preview. You can generate a sample link here. Live enrollment is closed.'],
  ['How much do I earn?', 'The calculator uses a sample rate of '+offer.rate+'%. At $200 per month, one active subscription would earn $50 each month. No payouts are active.'],
  ['How long does a referral keep paying me?', 'The example counts up to 12 monthly payments per referral. A subscriber who joins in month ten contributes three payments to this first-year chart.'],
  ['What earns commission?', 'The estimate counts subscription payments and renewals. It excludes one-time purchases and assumes every subscriber renews without a cancellation or refund.'],
  ['What does my audience get?', 'The proposed offer is up to '+offer.discount+'% off for three hours. Preview links do not apply a discount or track visits.'],
  ['Can I run paid ads to my link?', 'The draft program is designed for organic recommendations in your own content. Paid ads, brand bidding, coupon sites, self-referrals and spam are excluded.'],
]

const footer = [
  ['Create',['Create Image','/image'],['Edit Image','/image/edit'],['Create Video','/video'],['Text to Speech','/audio?mode=speech'],['Music','/audio']],
  ['Explore',['Models','/models'],['Playground','/models/playground'],['Studios','/studios'],['Agentic','/agent'],['MCP','/mcp']],
  ['Resources',['Help Center','/creator-hub/help-center'],['Blog','/creator-hub/blog'],['Changelog','/creator-hub/changelog'],['API docs','/docs'],['Status','/status']],
  ['Esquisse',['Community','/community'],['GitHub','/more/github'],['Pricing','/pricing'],['Enterprise','/more/enterprise'],['Affiliate program','#affiliate']],
] as const

function Cards({items}:{items:string[][]}) {
  return <div className="af-cards">{items.map(([path,title,text])=>
    <article key={title}>
      <span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg></span>
      <h3>{title}</h3><p>{text}</p>
    </article>)}</div>
}

export default function Affiliate() {
  return <div className="af-shell" id="affiliate">
    <Navigation/>
    <main className="af">
      <AffiliatePreview>
        <section className="af-hero">
          <h1>Esquisse Affiliate Program <span>Share and get paid</span></h1>
          <p>Share Esquisse and earn up to {offer.rate}% commission for up to 12 months. Your referrals could get up to {offer.discount}% off for three hours.</p>
          <Apply/>
          <small>Program preview · Sample rates</small>
        </section>

        <section className="af-section">
          <span className="af-tag">How it works</span>
          <h2>3 easy steps<br/>to start earning</h2>
          <p>Try the application and preview your link right away.</p>
          <Cards items={steps}/>
        </section>

        <section className="af-section">
          <span className="af-tag">What you get</span>
          <h2>Earnings calculator</h2>
          <p>Each month brings new referrals alongside existing subscribers. Adjust the sliders to estimate how much you could earn over 12 months.</p>
          <Calculator/>
          <small>Illustrative estimate at {offer.rate}% with full renewals. Cancellations, refunds and rate changes would affect the total.</small>
        </section>

        <section className="af-section">
          <span className="af-tag">Your profit</span>
          <h2>There’s more in it<br/>than the commission</h2>
          <p>Give your audience a reason to try Esquisse and see how repeat subscriptions could grow your income.</p>
          <Cards items={benefits}/>
        </section>

        <section className="af-section">
          <span className="af-tag">How it pays</span>
          <h2>What you get<br/>for sharing a link</h2>
          <div className="af-stats">
            <article><strong>{offer.rate}%</strong><h3>Up to {offer.rate}% commission on qualifying subscriptions</h3></article>
            <article><strong>12</strong><h3>Up to 12 months of recurring commission</h3></article>
            <article><strong>{offer.discount}%</strong><h3>Up to {offer.discount}% off for your referrals</h3></article>
          </div>
          <Apply/>
        </section>
        <section className="af-section af-faq">
          <h2>Got any questions left?</h2>
          <p>Answers to frequently asked questions about the program preview.</p>
          <div>{questions.map(([question,answer],i)=>
            <details key={question} open={i===0}><summary>{question}</summary><p>{answer}</p></details>)}</div>
        </section>
      </AffiliatePreview>
      <footer>
        <h2>AI-native<br/>creative suite</h2>
        {footer.map(([group,...links])=><div key={group}><h3>{group}</h3>
          {links.map(([label,href])=><a href={href} key={label}>{label}</a>)}</div>)}
        <div className="af-end"><a href="/">© 2026 Esquisse</a><a href="/creator-hub/help-center">Help Center</a><a href="#affiliate">Back to top ↑</a></div>
      </footer>
    </main>
  </div>
}
