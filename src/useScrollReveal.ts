import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { RefObject } from 'react'

gsap.registerPlugin(useGSAP, ScrollTrigger)

// Sections and cards that fade up the first time they scroll into view.
const TARGETS = [
  '.shop-masthead-copy',
  '.section-head',
  '.shop-category-card',
  '.shop-grid .card',
  '.grid .card',
  '.complete-outfit-head',
  '.complete-outfit-grid .card',
  '.row',
  '.edit-card',
  '.lookbook-tile',
  '.drop-feature',
  '.studio-statement',
  '.studio-grid > div',
  '.help-faq-list > article',
].join(',')

export function useScrollReveal(root: RefObject<HTMLElement | null>) {
  useGSAP(() => {
    const el = root.current
    if (!el) return
    const media = gsap.matchMedia()

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const seen = new Set<HTMLElement>()
      let triggers: ScrollTrigger[] = []
      let refreshTimer = 0

      // Pages, products and filters change after mount, so pick up new elements as they appear.
      const scan = () => {
        triggers = triggers.filter((trigger) => {
          if (trigger.trigger?.isConnected) return true
          trigger.kill()
          return false
        })
        seen.forEach((node) => { if (!node.isConnected) seen.delete(node) })

        const fresh = Array.from(el.querySelectorAll<HTMLElement>(TARGETS)).filter((node) => !seen.has(node))
        if (!fresh.length) return
        fresh.forEach((node) => seen.add(node))
        gsap.set(fresh, { opacity: 0, y: 32 })
        triggers.push(...ScrollTrigger.batch(fresh, {
          start: 'top 92%',
          once: true,
          onEnter: (batch) => gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: 'power2.out',
            stagger: 0.08,
            overwrite: true,
            clearProps: 'opacity,transform',
          }),
        }))
      }

      let scanFrame = 0
      const mutations = new MutationObserver(() => {
        if (scanFrame) return
        scanFrame = requestAnimationFrame(() => { scanFrame = 0; scan() })
      })
      mutations.observe(el, { childList: true, subtree: true })
      // Keep trigger positions correct when the page height changes.
      const resize = new ResizeObserver(() => {
        window.clearTimeout(refreshTimer)
        refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 150)
      })
      resize.observe(el)
      scan()

      return () => {
        cancelAnimationFrame(scanFrame)
        mutations.disconnect()
        resize.disconnect()
        window.clearTimeout(refreshTimer)
        triggers.forEach((trigger) => trigger.kill())
        gsap.killTweensOf(Array.from(seen))
        gsap.set(Array.from(seen), { clearProps: 'opacity,transform' })
      }
    })
  }, { scope: root })
}
