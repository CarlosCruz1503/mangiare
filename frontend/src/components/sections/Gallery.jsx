import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AnimatedSection } from '../ui/AnimatedSection'

/**
 * Responsive masonry gallery with lightbox.
 * config.gallery: array of { src, alt, span? ('tall'|'wide') }
 * On mobile: 2 cols, no spans. On sm+: 3 cols. On lg+: 4 cols with spans.
 */
export function Gallery({ config }) {
  const [lightbox, setLightbox] = useState(null)

  return (
    <section id="galeria" className="bg-[#111] py-24 lg:py-32">
      <div className="max-w-7xl mx-auto px-6">
        <AnimatedSection className="text-center mb-14">
          <p className="section-eyebrow text-gold">El ambiente</p>
          <h2 className="section-title text-white">Una experiencia completa</h2>
        </AnimatedSection>
      </div>

      {/* Desktop: CSS-grid with spans. Mobile: simple 2-col grid */}
      <div className="lg:hidden grid grid-cols-2 sm:grid-cols-3 gap-1">
        {config.gallery.map((photo, i) => (
          <motion.div
            key={photo.src}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.04 }}
            className="relative overflow-hidden cursor-zoom-in group h-40 sm:h-52"
            onClick={() => setLightbox(photo)}
          >
            <img src={photo.src} alt={photo.alt} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" loading="lazy" />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-300 flex items-center justify-center">
              <span className="text-white text-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300">⊕</span>
            </div>
          </motion.div>
        ))}
      </div>

      <div
        className="hidden lg:grid gap-1"
        style={{ gridTemplateColumns: 'repeat(4,1fr)', gridAutoRows: '220px' }}
      >
        {config.gallery.map((photo, i) => {
          const spanClass = photo.span === 'tall' ? 'row-span-2' : photo.span === 'wide' ? 'col-span-2' : ''
          return (
            <motion.div
              key={photo.src}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.04 }}
              className={`relative overflow-hidden cursor-zoom-in group ${spanClass}`}
              onClick={() => setLightbox(photo)}
            >
              <img src={photo.src} alt={photo.alt} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" loading="lazy" />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-300 flex items-center justify-center">
                <span className="text-white text-4xl opacity-0 group-hover:opacity-100 transition-opacity duration-300">⊕</span>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/92 flex items-center justify-center p-4"
            onClick={() => setLightbox(null)}
          >
            <motion.img
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.25 }}
              src={lightbox.src}
              alt={lightbox.alt}
              className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              className="absolute top-6 right-6 text-white/70 hover:text-white text-4xl leading-none w-10 h-10 flex items-center justify-center"
              onClick={() => setLightbox(null)}
              aria-label="Cerrar"
            >×</button>
            <p className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/50 text-sm">{lightbox.alt}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
