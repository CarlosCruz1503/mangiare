import { motion } from 'framer-motion'
import { Button } from '../ui/Button'

const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.2 } },
}
const item = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] } },
}

/**
 * Full-viewport hero section.
 * Props: config (restaurant config), ctaLabel, ctaHref, secondaryLabel, secondaryHref
 */
export function Hero({ config, ctaLabel = 'Reservar mesa', ctaHref = '#reservas', secondaryLabel = 'Ver carta', secondaryHref = '#carta' }) {
  const { hero } = config

  return (
    <section id="inicio" className="relative h-screen min-h-[640px] flex items-center justify-center overflow-hidden">
      {/* Background image with subtle scale */}
      <div className="absolute inset-0">
        <img
          src={hero.image}
          alt={config.fullName}
          className="w-full h-full object-cover scale-105 transition-transform duration-[8000ms] ease-out"
          loading="eager"
        />
      </div>

      {/* Overlay gradient */}
      <div className="absolute inset-0 bg-gradient-wine" />

      {/* Content */}
      <motion.div
        className="relative z-10 text-center px-6 max-w-3xl mx-auto"
        variants={container}
        initial="hidden"
        animate="visible"
      >
        <motion.p variants={item} className="text-gold text-xs font-bold tracking-[0.35em] uppercase mb-6">
          {hero.eyebrow}
        </motion.p>

        <motion.h1 variants={item} className="mb-4">
          <span className="block font-script text-white leading-none" style={{ fontSize: 'clamp(4rem, 13vw, 9rem)', textShadow: '0 4px 32px rgba(0,0,0,.45)' }}>
            {hero.title}
          </span>
        </motion.h1>

        <motion.p variants={item} className="font-serif italic text-white/90 mb-5" style={{ fontSize: 'clamp(1.1rem, 3vw, 1.45rem)' }}>
          {hero.subtitle}
        </motion.p>

        <motion.div variants={item} className="flex items-center justify-center gap-3 text-gold/80 my-4">
          <span className="h-px w-10 bg-gold/40" />
          <span className="text-lg">✦</span>
          <span className="h-px w-10 bg-gold/40" />
        </motion.div>

        <motion.p variants={item} className="text-white/55 text-xs tracking-[0.14em] uppercase mb-10">
          {hero.description}
        </motion.p>

        <motion.div variants={item} className="flex flex-wrap gap-4 justify-center mb-12">
          <Button as="a" href={ctaHref} variant="gold" size="lg">{ctaLabel}</Button>
          <Button as="a" href={secondaryHref} variant="outline-white" size="lg">{secondaryLabel}</Button>
        </motion.div>

        {/* Social proof badges */}
        <motion.div variants={item} className="flex items-center justify-center gap-6 text-white/60 text-xs">
          {hero.badges.map((badge, i) => (
            <div key={badge.label} className="flex items-center gap-4">
              {i > 0 && <span className="opacity-30">|</span>}
              <div className="flex flex-col items-center gap-0.5">
                <span className="font-serif text-lg text-white font-bold">{badge.num}</span>
                <span>{badge.label}</span>
              </div>
            </div>
          ))}
        </motion.div>
      </motion.div>

      {/* Scroll indicator */}
      <a
        href="#nosotros"
        className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white/50 animate-bounce-y z-10"
        aria-label="Scroll"
      >
        <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 5v14M5 12l7 7 7-7"/>
        </svg>
      </a>
    </section>
  )
}
