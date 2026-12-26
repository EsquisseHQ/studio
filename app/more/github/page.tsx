import { Label } from '../../i18n'
import { Navigation } from '../../navigation'
import { AccountIcon } from '../../account-icon'
import { CommunityIcon } from '../../community/icons'
import { ExampleQuote, Terminal } from './examples'
import { Mascot } from './mascot'
import './project.css'

const repo = 'https://github.com/EsquisseHQ/studio'
const documents = repo + '/blob/main/'
export const metadata = {
  title:'Open source · Esquisse',
  description:'Explore the goals behind Esquisse, run the MIT-licensed Studio locally and contribute on GitHub.'
}

function ProjectLink({href,children,className=''}:{href:string;children:React.ReactNode;className?:string}){
  return <a className={'os-link '+className} href={href}>
    {children}<CommunityIcon name={href.startsWith('/')?'right':'open'}/>
  </a>
}

function Artwork(){
  return <div className="os-frames" aria-hidden="true">
    {(['chrome','coupe','portrait'] as const).map((file,i)=>
      <div key={file}><img src={'/studies/'+file+'.webp'} loading="lazy" alt=""/>
        <AccountIcon name={(['audio','video','image'] as const)[i]}/>
      </div>
    )}
  </div>
}

function ProjectFiles(){
  return <div className="os-files" aria-hidden="true">
    <div><AccountIcon name="folder"/><Label text="Final Turn"/></div>
    <div><AccountIcon name="video"/>Take 01.mp4</div>
    <div><AccountIcon name="image"/>Reference.webp</div>
    <div><AccountIcon name="code"/>Board.json</div>
  </div>
}

const ways = [
  ['community','Discuss a workflow','Tell us what you’re making and where you got stuck.','Discussions',repo+'/discussions'],
  ['help','Report a bug','Include the steps to reproduce it and what you expected.','Issues',repo+'/issues'],
  ['code','Contribute code','Pick an open task, test your change and send a pull request.','Contribution guide',documents+'CONTRIBUTING.md']
] as const

export default function OpenSourcePage() {
  return <><Navigation/><main className="open-project">
    <header className="os-hero">
      <div className="os-copy">
        <a className="os-repo" href={repo}>
          <img src="/connector-icons/github-icon.svg" width="18" height="18" alt=""/>
          <Label text="EsquisseHQ"/> <span>/</span> <Label text="studio"/>
        </a>
        <h1>Esquisse is <br/><span><Label text="open source."/></span></h1>
        <p><Label text="We’re building a studio for image, video and audio with the people who use it. Run it locally, adapt it or help build the next release."/></p>
        <div className="os-actions">
          <ProjectLink className="os-primary" href={repo}><Label text="Explore the code"/></ProjectLink>
          <ProjectLink href={documents+'MANIFESTO.md'}><Label text="Read the manifesto"/></ProjectLink>
        </div>
      </div>
      <Mascot/>
    </header>

    <section className="os-goals" aria-labelledby="goals">
      <div className="os-heading">
        <h2 id="goals"><Label text="What we’re building"/></h2>
        <ProjectLink href={documents+'ROADMAP.md'}><Label text="View roadmap"/></ProjectLink>
      </div>
      <div className="os-grid">
        <article>
          <div className="os-stage"><Artwork/></div>
          <h3><Label text="Choose your tools"/></h3>
          <p><Label text="We want you to use your own provider keys and switch models without losing the controls you need. Try the routing preview."/></p>
          <ProjectLink href="/more/api?view=providers"><Label text="Explore providers"/></ProjectLink>
        </article>
        <article>
          <div className="os-stage"><ExampleQuote/></div>
          <h3><Label text="Price each take"/></h3>
          <p><Label text="See the provider’s price and our fee before you generate. Switch between 1K and 4K, then"/> <a href={documents+'lib/studio-image-models.ts'}><Label text="check the calculation"/></a> <Label text="in the code."/></p>
          <ProjectLink href="/pricing?view=all"><Label text="Compare model prices"/></ProjectLink>
        </article>
        <article>
          <div className="os-stage"><ProjectFiles/></div>
          <h3><Label text="Take your work with you"/></h3>
          <p><Label text="Download your media and keep the steps behind it. Canvas lets you export a board with its files and import it again later."/></p>
          <ProjectLink href="/canvas"><Label text="Open Canvas"/></ProjectLink>
        </article>
      </div>
    </section>

    <section className="os-source" aria-labelledby="source">
      <div>
        <h2 id="source"><Label text="Run your own Studio"/></h2>
        <p><Label text="Esquisse’s Studio code is yours to run, modify and distribute under the MIT license. Keep the copyright and license notices with your copy."/></p>
        <p><Label text="Connected models have their own terms and fees. You can try the image simulator locally without a provider key."/></p>
        <ProjectLink href={documents+'LICENSE'}><Label text="Read the MIT license"/></ProjectLink>
      </div>
      <div>
        <Terminal repo={repo}/>
        <div className="os-setup"><span><Label text="Node.js 24 LTS · pnpm 11.25.0"/></span>
          <ProjectLink href={documents+'CONTRIBUTING.md#developer-setup'}><Label text="Setup guide"/></ProjectLink>
        </div>
      </div>
    </section>

    <section className="os-contribute" aria-labelledby="contribute">
      <div>
        <h2 id="contribute"><Label text="Help shape Esquisse"/></h2>
        <p><Label text="Our goal is to share more decisions with creators as the project grows. Today, anyone can propose changes. The founder reviews contributions and decides what ships."/></p>
        <p><Label text="Our eight public commitments cover pricing, billing, fair compensation and the freedom to leave. You can track every revision on GitHub."/></p>
        <ProjectLink href={documents+'BUSINESS_PRINCIPLES.md'}><Label text="Our business principles"/></ProjectLink>
      </div>
      <div className="os-ways">
        {ways.map(([icon,title,detail,action,href])=>
          <a key={title} href={href}>
            <AccountIcon name={icon}/>
            <div><h3>{title}</h3><p>{detail}</p><span>{action} <CommunityIcon name="open"/></span></div>
          </a>
        )}
      </div>
    </section>
  </main></>
}
