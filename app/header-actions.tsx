import { type Language, translator } from './language'
import { AccountMenu } from './account-menu'

export function HeaderActions({language}:{language:Language}) {
  const t = translator(language)
  return <div className="header-actions">
    <a href="/upgrade" className="upgrade-action" aria-label={t('Upgrade')}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path fillRule="evenodd" d="M20.8 2.8c-5.6-.4-9.3 1.8-12.4 6.3l-3.1.1a2 2 0 0 0-1.7 1L1.9 13l5 .8 3.9 3.9.8 5 2.8-1.7a2 2 0 0 0 1-1.7l.1-3.1c4.5-3.1 6.7-6.8 6.3-12.4a1 1 0 0 0-1-1Zm-3.1 4.5a2.2 2.2 0 1 1-3.1 3.1 2.2 2.2 0 0 1 3.1-3.1Z"/>
        <path d="M6.6 16.4c-2.3-.2-3.8 1.7-4.1 5.1 3.4-.3 5.3-1.8 5.1-4.1Z"/>
      </svg>
      <span>{t('Upgrade')}</span>
    </a>
    <a href="/assets" className="folder-action" aria-label={t('My renders')} title={t('My renders')}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v1H3zM3 12h18v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
    </a>
    <AccountMenu />
  </div>
}
