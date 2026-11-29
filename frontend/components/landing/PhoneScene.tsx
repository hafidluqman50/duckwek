'use client'

import { useEffect, useRef, type ReactNode } from 'react'

// Phone-only scene strip of a How-it-works card: adds `is-in` once when the card is 60 % in view, so the CSS scene plays once (plan 0014 §3.4).
export function PhoneScene({ children, className = '', run }: { children: ReactNode; className?: string; run?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = ref.current

    if (!element) return

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { element.classList.add('is-in'); observer.disconnect() }
    }, { threshold: 0.6 })

    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  return <div ref={ref} data-scene aria-hidden="true" className={`md:hidden ${className}`} style={run ? ({ '--run': run } as React.CSSProperties) : undefined}>{children}</div>
}
