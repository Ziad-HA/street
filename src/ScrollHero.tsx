import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Scroll-frame hero (UMBRA pattern): sticky canvas inside a long wrapper,
// GSAP ScrollTrigger scrubs the frame index. Frames ship as one WebP sprite
// sheet per breakpoint, base64-encoded in a .txt so it can live in git.
const COLS = 7
const COUNT = 84
const CAPTIONS = [
  { at: 0.02, kicker: 'STREET / 001', text: 'CUT FROM THE DARK.' },
  { at: 0.34, kicker: 'HEAVYWEIGHT', text: 'BUILT TO MOVE.' },
  { at: 0.66, kicker: 'EVERY ANGLE', text: 'NO BAD SIDE.' },
  { at: 0.92, kicker: 'YOUR ROTATION', text: 'ENTER THE STORE.' },
]

export default function ScrollHero({ children }: { children: ReactNode }) {
  const wrapRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const captionRefs = useRef<(HTMLDivElement | null)[]>([])
  const barRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const mobile = window.matchMedia('(max-width: 768px)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const fw = mobile ? 360 : 768
    const fh = mobile ? 576 : 432
    let img: HTMLImageElement | null = null
    let current = -1
    let progress = 0
    let cancelled = false

    const draw = (index: number) => {
      if (!img || index === current) return
      current = index
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr
        canvas.height = h * dpr
      }
      const sx = (index % COLS) * fw
      const sy = Math.floor(index / COLS) * fh
      // cover-fit the frame into the canvas
      const scale = Math.max(canvas.width / fw, canvas.height / fh)
      const dw = fw * scale
      const dh = fh * scale
      ctx.fillStyle = '#080a0d'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, sx, sy, fw, fh, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh)
    }

    const apply = (p: number) => {
      progress = p
      draw(Math.min(COUNT - 1, Math.floor(p * COUNT)))
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`
      CAPTIONS.forEach((c, i) => {
        const el = captionRefs.current[i]
        if (!el) return
        const next = CAPTIONS[i + 1]?.at ?? 1.01
        const local = (p - c.at) / Math.max(0.01, next - c.at)
        const opacity = reduced ? (i === 0 ? 1 : 0) : Math.max(0, Math.min(1, Math.min(local * 4, (1 - local) * 4 + 0.25)))
        el.style.opacity = String(opacity)
        el.style.transform = `translateY(${(1 - opacity) * 24}px)`
      })
    }

    const load = async () => {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}hero-frames/${mobile ? 'mobile' : 'desktop'}.txt`)
        const b64 = (await res.text()).trim()
        const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0))
        const url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }))
        const image = new Image()
        image.src = url
        await image.decode()
        if (cancelled) return
        img = image
        current = -1
        apply(progress)
      } catch {
        /* hero stays dark with copy visible if frames fail */
      }
    }
    void load()

    if (reduced) {
      apply(0)
      return () => { cancelled = true }
    }
    const trigger = ScrollTrigger.create({
      trigger: wrap,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.35,
      onUpdate: (self) => apply(self.progress),
    })
    apply(0)
    const onResize = () => { current = -1; apply(progress) }
    window.addEventListener('resize', onResize)
    return () => {
      cancelled = true
      trigger.kill()
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <section ref={wrapRef} className="scroll-hero" aria-label="STREET">
      <div className="scroll-hero-sticky">
        <canvas ref={canvasRef} className="scroll-hero-canvas" aria-hidden="true" />
        <div className="scroll-hero-shade" aria-hidden="true" />
        {CAPTIONS.map((c, i) => (
          <div
            key={c.kicker}
            ref={(el) => { captionRefs.current[i] = el }}
            className="scroll-hero-caption"
            aria-hidden={i > 0}
          >
            <small>{c.kicker}</small>
            <strong>{c.text}</strong>
          </div>
        ))}
        <div className="scroll-hero-progress" aria-hidden="true"><span ref={barRef} /></div>
        {children}
      </div>
    </section>
  )
}
