import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { AnimatedSection } from '../ui/AnimatedSection'
import { Button } from '../ui/Button'

function ReviewCard({ review }) {
  return (
    <div className="flex-none w-[320px] sm:w-[360px] bg-white rounded-2xl p-7 shadow-sm border border-gray-100">
      <div className="flex gap-1 text-gold mb-4 text-lg">{'★'.repeat(review.rating)}</div>
      <p className="text-gray-600 text-sm leading-relaxed mb-6 line-clamp-4">"{review.comment}"</p>
      <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
        <div className="w-9 h-9 rounded-full bg-wine/10 flex items-center justify-center text-wine font-serif font-bold">
          {review.customer_name?.[0]?.toUpperCase() || 'U'}
        </div>
        <div>
          <p className="font-semibold text-charcoal text-sm">{review.customer_name}</p>
          <p className="text-gray-400 text-xs">{new Date(review.created_at).toLocaleDateString('es-CO', { year: 'numeric', month: 'long' })}</p>
        </div>
      </div>
    </div>
  )
}

function StarPicker({ value, onChange }) {
  const [hovered, setHovered] = useState(0)
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onMouseEnter={() => setHovered(n)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(n)}
          className={`text-3xl transition-colors ${n <= (hovered || value) ? 'text-gold' : 'text-gray-200'}`}
        >
          ★
        </button>
      ))}
    </div>
  )
}

/**
 * Reviews carousel + review submission form.
 * Loads reviews from /api/reviews/public
 */
export function Reviews() {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [rating, setRating] = useState(5)

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm()

  useEffect(() => {
    fetch('/api/reviews/public')
      .then((r) => r.json())
      .then((d) => setReviews(Array.isArray(d) ? d : d.reviews || []))
      .catch(() => setReviews([]))
      .finally(() => setLoading(false))
  }, [])

  const onSubmit = async (data) => {
    await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, rating }),
    })
    setSubmitted(true)
    reset()
  }

  return (
    <section id="opiniones" className="bg-cream py-24 lg:py-32">
      <div className="max-w-7xl mx-auto px-6">
        <AnimatedSection className="text-center mb-14">
          <p className="section-eyebrow">Lo que dicen</p>
          <h2 className="section-title">Nuestros Mangiatori</h2>
          <div className="flex items-center justify-center gap-3 mt-4">
            <span className="text-gold text-2xl tracking-widest">★★★★★</span>
            <span className="text-gray-400 text-sm">5.0 · Basado en nuestras reseñas</span>
          </div>
        </AnimatedSection>

        {/* Horizontal scroll carousel */}
        {loading ? (
          <div className="flex gap-5 overflow-x-auto scrollbar-none pb-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex-none w-[320px] h-44 bg-white rounded-2xl animate-pulse border border-gray-100" />
            ))}
          </div>
        ) : reviews.length > 0 ? (
          <div className="flex gap-5 overflow-x-auto scrollbar-none pb-4 -mx-6 px-6">
            {reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
          </div>
        ) : (
          <p className="text-center text-gray-400">Sé el primero en dejar una reseña.</p>
        )}

        {/* Write review */}
        <AnimatedSection delay={0.2} className="mt-12 text-center">
          {!showForm ? (
            <Button variant="outline-wine" onClick={() => setShowForm(true)}>
              Dejar una reseña
            </Button>
          ) : submitted ? (
            <div className="max-w-md mx-auto bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center">
              <span className="text-4xl mb-3 block">🎉</span>
              <h3 className="font-serif text-xl font-semibold text-charcoal mb-2">¡Gracias por tu reseña!</h3>
              <p className="text-gray-500 text-sm">Se publicará tras revisión del equipo.</p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="max-w-lg mx-auto bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-left"
            >
              <h3 className="font-serif text-xl font-semibold text-charcoal mb-6">Tu experiencia en Mangiare</h3>
              <div className="space-y-5">
                <div>
                  <label className="text-xs font-bold tracking-wider uppercase text-gray-500 mb-2 block">Nombre</label>
                  <input {...register('customer_name', { required: true })} className="input-base" placeholder="Tu nombre" />
                  {errors.customer_name && <p className="text-wine text-xs mt-1">Requerido</p>}
                </div>
                <div>
                  <label className="text-xs font-bold tracking-wider uppercase text-gray-500 mb-2 block">Calificación</label>
                  <StarPicker value={rating} onChange={setRating} />
                </div>
                <div>
                  <label className="text-xs font-bold tracking-wider uppercase text-gray-500 mb-2 block">Comentario</label>
                  <textarea {...register('comment', { required: true })} rows={4} className="input-base resize-none" placeholder="Cuéntanos tu experiencia..." />
                  {errors.comment && <p className="text-wine text-xs mt-1">Requerido</p>}
                </div>
                <Button type="submit" variant="wine" full disabled={isSubmitting}>
                  {isSubmitting ? 'Enviando...' : 'Enviar reseña'}
                </Button>
                <p className="text-gray-400 text-xs text-center">Las reseñas se publican tras revisión del equipo.</p>
              </div>
            </form>
          )}
        </AnimatedSection>
      </div>
    </section>
  )
}
