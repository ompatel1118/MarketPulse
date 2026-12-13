import { JSDOM } from 'jsdom'

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost/',
  pretendToBeVisual: true,
})

for (const name of [
  'window', 'document', 'navigator', 'HTMLElement', 'Node', 'MutationObserver',
  'getComputedStyle', 'Event', 'MouseEvent', 'KeyboardEvent', 'CustomEvent', 'sessionStorage',
]) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    value: name === 'window' ? dom.window : name === 'document' ? dom.window.document : dom.window[name],
  })
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window)
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window)
globalThis.ResizeObserver = class ResizeObserver {
  constructor(callback) { this.callback = callback }
  observe(target) { this.callback([{ target, contentRect: { width: 800, height: 320 } }]) }
  unobserve() {}
  disconnect() {}
}
