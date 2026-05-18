import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '../ui/Button'

/**
 * Reusable sticky navigation.
 * Props: config (from restaurant.js), ctaLabel, ctaHref
 */
export function Nav({ config, ctaLabel = 'Reservar', ctaHref = '#reservas' }) {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id) })
      },
      { rootMargin: '-40% 0px -55% 0px' }
    )
    document.querySelectorAll('section[id]').forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [])

  const handleNav = (href) => {
    setOpen(false)
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      <nav
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled ? 'backdrop-wine shadow-xl py-3' : 'py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          {/* Logo */}
          <a
            href="#inicio"
            onClick={(e) => { e.preventDefault(); handleNav('#inicio') }}
            className="flex items-center gap-2"
          >
            <span className="w-10 h-10 rounded-full bg-wine flex items-center justify-center font-serif text-gold text-xl font-bold leading-none">
              M
            </span>
            <span className="font-serif text-white text-sm font-semibold tracking-[0.14em] hidden sm:block">
              ANGIARE
            </span>
          </a>

          {/* Desktop links */}
          <ul className="hidden lg:flex items-center gap-1">
            {config.nav.map((item) => (
              <li key={item.href}>
                <button
                  onClick={() => handleNav(item.href)}
                  className={`nav-link ${active === item.href.slice(1) ? 'text-gold' : ''}`}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>

          {/* CTA + hamburger */}
          <div className="flex items-center gap-3">
            <Button
              as="a"
              href={ctaHref}
              variant="gold"
              size="sm"
              onClick={(e) => { e.preventDefault(); handleNav(ctaHref) }}
              className="hidden sm:inline-flex"
            >
              {ctaLabel}
            </Button>
            <button
              onClick={() => setOpen(!open)}
              className="lg:hidden flex flex-col gap-[5px] p-2"
              aria-label="Menú"
            >
              <span className={`block w-5 h-0.5 bg-white rounded transition-all duration-300 ${open ? 'rotate-45 translate-y-[7px]' : ''}`} />
              <span className={`block w-5 h-0.5 bg-white rounded transition-all duration-300 ${open ? 'opacity-0' : ''}`} />
              <span className={`block w-5 h-0.5 bg-white rounded transition-all duration-300 ${open ? '-rotate-45 -translate-y-[7px]' : ''}`} />
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-x-0 top-0 z-40 pt-20 pb-8 backdrop-wine shadow-2xl lg:hidden"
          >
            <ul className="flex flex-col gap-1 px-6">
              {config.nav.map((item) => (
                <li key={item.href}>
                  <button
                    onClick={() => handleNav(item.href)}
                    className="w-full text-left text-white/85 font-bold tracking-widest uppercase text-sm py-3 px-4 rounded-lg hover:bg-white/10 transition-colors"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
              <li className="mt-2">
                <Button
                  as="a"
                  href={ctaHref}
                  variant="gold"
                  full
                  onClick={(e) => { e.preventDefault(); handleNav(ctaHref) }}
                >
                  {ctaLabel}
                </Button>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
