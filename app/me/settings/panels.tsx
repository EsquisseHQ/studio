import { useCopy } from '../../i18n'
import type { ComponentProps, ReactNode } from 'react'
import { AccountIcon } from '../../account-icon'
import { Icon } from '../../more/api/api-icon'

export function Panel({icon,title,count,action,children}: {
  icon:ComponentProps<typeof AccountIcon>['name']
  title:string
  count?:number
  action?:ReactNode
  children:ReactNode
}) {
  return <section className="ms-panel" aria-label={title}>
    <header><AccountIcon name={icon}/><h2>{title}</h2>
      {count !== undefined && <span className="ms-count">{count}</span>}
      {action}
    </header>
    {children}
  </section>
}

export function Refresh({fr,busy,onClick}:{fr:boolean;busy:boolean;onClick:()=>void}) {
  const ui=useCopy()
  return <button className="ms-refresh" disabled={busy} onClick={onClick}>
    <Icon name="repeat"/>{ui('Refresh','Actualiser')}
  </button>
}

export function RefillPanel({fr,open}:{fr:boolean;open:()=>void}) {
  const t=useCopy()
  return (
    <Panel title={t('Credits auto-refill','Recharge automatique')} icon="currency">
      <div className="ms-surface ms-bulk ms-refill">
        <span className="ms-tile"><AccountIcon name="currency"/></span>
        <div><strong>{t('Auto-refill is disabled','Recharge automatique désactivée')}</strong>
          <p>{t('Preview a top-up when your API balance runs low.','Simule une recharge lorsque ton solde API est faible.')}</p></div>
        <button className="ms-accent" onClick={open}>{t('Set up','Configurer')}</button>
      </div>
    </Panel>
  )
}
