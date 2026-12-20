// import react from '@vitejs/plugin-react'
// import { defineConfig } from 'vite'

// // https://vite.dev/config/
// export default defineConfig({
//   plugins: [react()],
// })


import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const reloadOnSave = {
  name: 'reload-on-save',
  handleHotUpdate({ server }) {
    server.ws.send({ type: 'full-reload' })
    return []
  },
}

export default defineConfig({
  plugins: [react(), reloadOnSave],
})
