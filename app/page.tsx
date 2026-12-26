import { redirect } from 'next/navigation'
import { Navigation } from './navigation'
import { managedFee } from '../lib/usage-pricing'
import { defaultImageModel, creationModelId } from '../lib/studio-image-models'
import { HomeContent } from './home-content'
import './home.css'

export const metadata = {
  title: 'Esquisse · Creative studio with transparent pricing',
  description: 'Explore the image, video and audio studios. See the provider cost and Esquisse fee before you generate.'
}

export default async function Home({searchParams}: {searchParams: Promise<{model?: string}>}) {
  const {model} = await searchParams
  if (model) redirect('/image?model=' + creationModelId(model))

  return <><Navigation /><HomeContent provider={defaultImageModel.cents} fee={managedFee(defaultImageModel.cents)}/></>
}
