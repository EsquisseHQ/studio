import {db} from './server'
import {isPilot} from './studio-wallet'

// Self-service is limited to accounts without live billing, shared publications
// or unsettled work. Never cascade a deletion into another creator's data.
export function eraseStudioAccount(owner:string){
  if(!owner || isPilot(owner)||owner===process.env.ESQUISSE_ADMIN_USER_ID||
    owner===process.env.ESQUISSE_NANO_PILOT_USER_ID)return false
  const sql=db()
  const owned='SELECT quote_id FROM render_owners WHERE user_id=?'
  const exists=(table:string)=>sql.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table)
  sql.exec('BEGIN IMMEDIATE')
  try {
    const blocked=sql.prepare(`SELECT 1 FROM studio_orders WHERE owner=? AND mode='live'
      UNION ALL SELECT 1 FROM studio_holds WHERE owner=? AND (mode='live' OR captured IS NULL)
      UNION ALL SELECT 1 FROM api_credit_grants WHERE owner=?
      UNION ALL SELECT 1 FROM nano_attempts WHERE id IN (${owned}) AND state IN ('pending','review')
        AND NOT EXISTS(SELECT 1 FROM jobs WHERE jobs.id=nano_attempts.id)
      UNION ALL SELECT 1 FROM jobs WHERE id IN (${owned}) AND json_extract(receipt,'$.simulated')=0
      UNION ALL SELECT 1 FROM flux_attempts WHERE id IN (${owned})
      UNION ALL SELECT 1 FROM muse_costs WHERE quote_id IN (${owned})`)
      .get(owner,owner,owner,owner,owner,owner,owner)
    if(blocked || ['creator_packs','forum_messages','forum_communities'].some(table=>
      exists(table)&&sql.prepare('SELECT 1 FROM '+table+' WHERE owner=?').get(owner))){
      sql.exec('ROLLBACK')
      return false
    }
    for(const table of ['shot_comments','forum_votes','forum_members','pack_imports','api_route_preferences',
      'api_providers','api_keys','api_billing_profiles','api_requests','studio_orders','studio_holds']){
      if(exists(table))sql.prepare('DELETE FROM '+table+' WHERE owner=?').run(owner)
    }
    for(const table of ['pack_stars','pack_follows','pack_activity']){
      if(exists(table))sql.prepare('DELETE FROM '+table+' WHERE user=?').run(owner)
    }
    if(exists('pack_referrals_preview'))sql.prepare('DELETE FROM pack_referrals_preview WHERE customer=? OR partner=?').run(owner,owner)
    sql.prepare('DELETE FROM variations WHERE quote_id IN ('+owned+')').run(owner)
    for(const table of ['jobs','nano_attempts'])sql.prepare('DELETE FROM '+table+' WHERE id IN ('+owned+')').run(owner)
    const ids=sql.prepare('DELETE FROM render_owners WHERE user_id=? RETURNING quote_id').all(owner)
    const remove=sql.prepare('DELETE FROM quotes WHERE id=?')
    for(const row of ids)remove.run(row.quote_id)
    sql.exec('COMMIT')
    return true
  }catch(error){sql.exec('ROLLBACK');throw error}
}
