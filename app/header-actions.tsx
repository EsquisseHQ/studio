import { type Language, translator } from './language'
import type { useAppearance } from './appearance-settings'
import { AccountMenu } from './account-menu'

export function HeaderActions({language,appearance}:{language:Language,appearance:ReturnType<typeof useAppearance>}) {
  const t = translator(language)
  return <div className="header-actions">
    <a href="/top-up" className="upgrade-action" title={t('Top up')} aria-label={t('Top up')}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 8V6a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V7M15 15.5h4M17 13.5v4"/>
      </svg>
      <span>{t('Top up')}</span>
    </a>
    <a href="/assets" className="folder-action" aria-label={t('My renders')} title={t('My renders')}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v1H3zM3 12h18v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
    </a>
    <AccountMenu appearance={appearance}/>
  </div>
}
