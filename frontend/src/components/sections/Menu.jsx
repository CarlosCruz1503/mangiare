import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AnimatedSection } from '../ui/AnimatedSection'
import { SkeletonCard } from '../ui/Spinner'
import { Button } from '../ui/Button'
import { useCart } from '../../store/cart'

function formatCOP(n) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(n)
}

function MenuCard({ item, showAddToCart = true }) {
  const add = useCart((s) => s.add)
  const cartItems = useCart((s) => s.items)
  const qty = cartItems[item.id]?.quantity || 0
  const remove = useCart((s) => s.remove)

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="group bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
    >
      {item.image_url && (
        <div className="aspect-video overflow-hidden">
          <img
            src={item.image_url}
            alt={item.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        </div>
      )}
      <div className="p-5">
        {item.badge && (
          <span className="inline-block bg-gold text-charcoal text-[10px] font-bold tracking-widest uppercase px-3 py-1 rounded-full mb-3">
            {item.badge}
          </span>
        )}
        <div className="flex justify-between items-start gap-3 mb-2">
          <h3 className="font-serif text-[1.05rem] font-semibold text-charcoal leading-snug">{item.name}</h3>
          <span className="font-serif text-wine font-bold text-[1.05rem] whitespace-nowrap">{formatCOP(item.price)}</span>
        </div>
        {item.description && (
          <p className="text-gray-400 text-sm leading-relaxed mb-4">{item.description}</p>
        )}
        {showAddToCart && (
          qty > 0 ? (
            <div className="flex items-center gap-3">
              <button
                onClick={() => remove(item.id)}
                className="w-8 h-8 rounded-full bg-wine/10 text-wine font-bold hover:bg-wine hover:text-white transition-colors flex items-center justify-center"
              >−</button>
              <span className="font-bold text-charcoal w-4 text-center">{qty}</span>
              <button
                onClick={() => add(item)}
                className="w-8 h-8 rounded-full bg-wine/10 text-wine font-bold hover:bg-wine hover:text-white transition-colors flex items-center justify-center"
              >+</button>
              <span className="text-xs text-gray-400 ml-auto">{formatCOP(item.price * qty)}</span>
            </div>
          ) : (
            <button
              onClick={() => add(item)}
              className="w-full text-xs font-bold tracking-widest uppercase text-wine border border-wine/30 rounded-lg py-2.5 hover:bg-wine hover:text-white hover:border-wine transition-colors"
            >
              + Agregar
            </button>
          )
        )}
      </div>
    </motion.article>
  )
}

/**
 * Tabbed menu section. Loads categories and items from /api/menu.
 * showAddToCart: pass false to show a read-only menu (e.g., for display only)
 */
export function Menu({ showAddToCart = true }) {
  const [categories, setCategories] = useState([])
  const [active, setActive] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/menu')
      .then((r) => r.json())
      .then((data) => {
        setCategories(data)
        if (data.length > 0) setActive(data[0].id)
      })
      .catch(console.warn)
      .finally(() => setLoading(false))
  }, [])

  const current = categories.find((c) => c.id === active)

  return (
    <section id="carta" className="bg-white py-24 lg:py-32">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <AnimatedSection className="text-center mb-12">
          <p className="section-eyebrow">Lo que ofrecemos</p>
          <h2 className="section-title">Nuestra Carta</h2>
          <p className="section-desc mx-auto mt-3">Ingredientes de temporada, técnica italiana y pasión por el oficio</p>
        </AnimatedSection>

        {/* Category tabs */}
        {!loading && categories.length > 0 && (
          <AnimatedSection delay={0.1}>
            <div className="flex flex-wrap gap-2 justify-center mb-10">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActive(cat.id)}
                  className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 border-2 ${
                    active === cat.id
                      ? 'bg-wine text-white border-wine'
                      : 'bg-gray-50 text-gray-500 border-transparent hover:bg-cream hover:text-charcoal'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </AnimatedSection>
        )}

        {/* Items grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {current && (
              <motion.div
                key={current.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {current.items?.map((item) => (
                  <MenuCard key={item.id} item={item} showAddToCart={showAddToCart} />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {/* CTA */}
        <AnimatedSection delay={0.2} className="mt-16 text-center bg-cream rounded-2xl p-10">
          <p className="text-gray-500 mb-6">¿Tienes alguna restricción alimentaria? Avísanos al reservar.</p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Button as="a" href="#domicilios" variant="outline-wine">Pedir a domicilio</Button>
            <Button as="a" href="#reservas" variant="wine">Reservar mesa</Button>
          </div>
        </AnimatedSection>
      </div>
    </section>
  )
}
