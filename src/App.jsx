import { useState } from 'react'

import Card from './Card'
import KeychainScene from './KeychainScene'

export default function App() {

  return (
  <>
    <h1 className="title">Keychain</h1>
    <Card />
    <KeychainScene></KeychainScene>
  </>

  )
}
