import { useCopy } from './i18n'
import { WipBadge } from './pending-menu'
import { AccountIcon } from './account-icon'
import { CommunityIcon } from './community/icons'

export function CommunityMenu() {
  const ui=useCopy()
  return <>
    <div className="community-destinations">
      <a href="/community"><CommunityIcon name="shots"/>{ui("Shots")}</a>
      <a href="/community/forum"><CommunityIcon name="forum"/>{ui("Forum")}</a>
      <a href="/more/github"><img src="/connector-icons/github-icon.svg" width="18" height="18" alt=""/>{ui("Our GitHub")}</a>
      <a href="/affiliate" title={ui("Affiliate program preview")}><AccountIcon name="affiliate"/>{ui("Affiliate Program")}</a>
    </div>
    <ul className="image-menu-columns community-shortcuts">
      <li><a href="/community#discovery"><CommunityIcon name="compass"/>{ui("Discovery")}</a></li>
      <li><a href="/community/discord"><img src="/connector-icons/discord-icon.svg" alt="" width="18" height="14"/>Discord</a></li>
      <li><a href="/packs"><CommunityIcon name="packs"/>{ui("Packs")} <WipBadge/></a></li>
    </ul>
  </>
}
