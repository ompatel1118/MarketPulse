import path from 'node:path'
import { after, afterEach } from 'node:test'
import { cleanup } from '@testing-library/react'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: path.resolve('vite.config.js'),
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
})

export const loadComponent = (sourcePath) => vite.ssrLoadModule(sourcePath)
export const deferred = () => {
  let resolve
  let reject
  const promise = new Promise((done, fail) => { resolve = done; reject = fail })
  return { promise, resolve, reject }
}

const { default: api } = await loadComponent('/src/services/api.js')
export { api }

const originalGet = api.get
afterEach(() => {
  cleanup()
  api.get = originalGet
})
after(() => vite.close())
