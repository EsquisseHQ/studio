import { useCopy } from './i18n'
import { AccountIcon } from './account-icon'
import { translator, useLanguage } from './language'

const shortcuts = [
  ['tag','Pricing','/pricing'],
  ['status','Status','/status'],
  ['affiliate','Affiliate program','/affiliate'],
  ['enterprise','Enterprise','/more/enterprise'],
] as const

export function MoreMenu() {
  const ui=useCopy()
  const language=useLanguage()
  const t=translator(language)
  return <>
    <div className="more-resources">
      <a href="/more/github">
        <span className="more-github" aria-hidden="true">
          <svg viewBox="0 0 220 116" fill="none">
            <path d="M-5 58H225M30 58c20 0 14-31 34-31h3M152 89h4c20 0 14-31 34-31M135 58c24 0 12-36 37-36h53M-5 94h53c25 0 13-36 37-36"/>
            {[[30,58],[67,27],[45,94],[152,89],[175,22],[190,58]].map(([x,y])=>
              <circle key={x} cx={x} cy={y} r="3.5"/>)}
          </svg>
          <img alt="" src="/connector-icons/github-icon.svg"/>
        </span>
        GitHub
      </a>
      <a href="/docs" target="_blank" rel="noopener">
        <span className="more-docs" aria-hidden="true">
          <span><i/><i/><i/><i/><AccountIcon name="code"/></span>
        </span>
        {t('Documentation')}
      </a>
    </div>
    <ul className="image-menu-columns more-shortcuts">
      {shortcuts.map(([icon,name,href])=><li key={href}>
        <a href={href}><AccountIcon name={icon}/>{name==='Affiliate program'&&language==='en'?ui("Affiliate Program"):t(name)}</a>
      </li>)}
    </ul>
  </>
}
