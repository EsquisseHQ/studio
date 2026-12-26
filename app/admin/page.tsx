import {headers} from 'next/headers'
import {notFound} from 'next/navigation'
import {revalidatePath} from 'next/cache'
import {accountId} from '../../lib/auth'
import {db} from '../../lib/server'
import {initializeOperations,operationsReport,updateOperations} from '../../lib/operations'
import {checkPendingBills} from '../../lib/muse-costs'
import Console from './console'

export const metadata={title:'Esquisse · Administration',robots:{index:false,follow:false}}
async function requireOperator() {
  const incoming=await headers()
  const host=incoming.get('host') ?? ''
  const owner=process.env.ESQUISSE_ADMIN_USER_ID?.trim()
  if(!owner || process.env.ESQUISSE_PUBLIC_ORIGIN || process.env.BETTER_AUTH_URL ||
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)) notFound()
  const request=new Request('http://'+host+'/admin',{headers:incoming})
  if(await accountId(request)!==owner) notFound()
}

async function refreshBills() {
  'use server'
  await requireOperator()
  await checkPendingBills(db())
  revalidatePath('/admin')
}

async function saveEntry(form:FormData) {
  'use server'
  await requireOperator()
  const sql=db()
  initializeOperations(sql)
  const success=updateOperations(sql,form)
  if(success) revalidatePath('/admin')
  return success
}

export default async function Admin() {
  await requireOperator()
  return <Console report={operationsReport(db())} save={saveEntry} refreshBills={refreshBills}/>
}
