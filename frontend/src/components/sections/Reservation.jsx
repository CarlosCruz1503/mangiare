import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { AnimatedSection } from '../ui/AnimatedSection'
import { Button } from '../ui/Button'

/**
 * Reservation section with background image + two-column layout.
 * config: restaurant config object
 */
export function Reservation({ config }) {
  const { reservation, hours, whatsapp } = config
  const [guests, setGuests] = useState(2)
  const [status, setStatus] = useState('idle') // idle | sending | ok | error

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { name: '', phone: '', email: '', date: '', time: '' },
  })

  const today = new Date().toISOString().split('T')[0]

  const onSubmit = async (data) => {
    setStatus('sending')
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, guests }),
      })
      if (res.ok) { setStatus('ok'); reset(); setGuests(2) }
      else setStatus('error')
    } catch { setStatus('error') }
  }

  return (
    <section id="reservas" className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img src={reservation.heroImage} alt="Mesa restaurante" className="w-full h-full object-cover" loading="lazy" />
        <div className="absolute inset-0 bg-[#1a1a1a]/85" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-start">

          {/* Info */}
          <AnimatedSection variant="fadeLeft">
            <p className="text-gold text-xs font-bold tracking-[0.25em] uppercase mb-3">{reservation.eyebrow}</p>
            <h2 className="font-serif font-bold text-white leading-tight mb-4" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.75rem)' }}>
              {reservation.title}
            </h2>
            <p className="text-white/60 leading-relaxed mb-10">{reservation.description}</p>

            {/* Hours */}
            <div className="space-y-2 mb-10">
              {hours.map((h) => (
                <div key={h.label} className={`flex justify-between items-center py-2.5 border-b border-white/10 ${h.closed ? 'opacity-40' : ''}`}>
                  <span className="text-white/70 text-sm">{h.label}</span>
                  <span className={`text-sm font-semibold ${h.closed ? 'text-white/40' : 'text-white'}`}>{h.value}</span>
                </div>
              ))}
            </div>

            <Button
              as="a"
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hola, quisiera hacer una reserva en Mangiare')}`}
              target="_blank"
              rel="noopener noreferrer"
              variant="wa"
            >
              <WhatsAppIcon />
              Reservar por WhatsApp
            </Button>
          </AnimatedSection>

          {/* Form */}
          <AnimatedSection variant="fadeRight" delay={0.15}>
            <div className="bg-white rounded-2xl p-8 shadow-2xl">
              {status === 'ok' ? (
                <div className="text-center py-8">
                  <span className="text-5xl block mb-4">🎉</span>
                  <h3 className="font-serif text-xl font-semibold text-charcoal mb-2">¡Reserva confirmada!</h3>
                  <p className="text-gray-500 text-sm mb-6">Te contactaremos pronto para confirmar.</p>
                  <Button variant="outline-wine" onClick={() => setStatus('idle')}>Hacer otra reserva</Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label-sm">Nombre completo *</label>
                      <input {...register('name', { required: true })} className="input-base" placeholder="Ana García" />
                      {errors.name && <p className="err-msg">Requerido</p>}
                    </div>
                    <div>
                      <label className="label-sm">Teléfono *</label>
                      <input {...register('phone', { required: true })} type="tel" className="input-base" placeholder="3001234567" />
                      {errors.phone && <p className="err-msg">Requerido</p>}
                    </div>
                  </div>

                  <div>
                    <label className="label-sm">Email</label>
                    <input {...register('email')} type="email" className="input-base" placeholder="ana@email.com" />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label-sm">Fecha *</label>
                      <input {...register('date', { required: true })} type="date" min={today} className="input-base" />
                      {errors.date && <p className="err-msg">Requerido</p>}
                    </div>
                    <div>
                      <label className="label-sm">Hora *</label>
                      <select {...register('time', { required: true })} className="input-base">
                        <option value="">Seleccionar</option>
                        {reservation.timeSlots.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                      {errors.time && <p className="err-msg">Requerido</p>}
                    </div>
                  </div>

                  {/* Guests picker */}
                  <div>
                    <label className="label-sm">Número de personas *</label>
                    <div className="flex items-center gap-4">
                      <button type="button" onClick={() => setGuests(Math.max(1, guests - 1))}
                        className="w-10 h-10 rounded-full bg-gray-100 text-charcoal font-bold hover:bg-wine hover:text-white transition-colors">
                        −
                      </button>
                      <span className="font-serif text-xl font-bold text-charcoal w-6 text-center">{guests}</span>
                      <button type="button" onClick={() => setGuests(Math.min(8, guests + 1))}
                        className="w-10 h-10 rounded-full bg-gray-100 text-charcoal font-bold hover:bg-wine hover:text-white transition-colors">
                        +
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="label-sm">Ocasión especial / notas</label>
                    <textarea {...register('notes')} rows={3} className="input-base resize-none"
                      placeholder="Cumpleaños, aniversario, menú sin gluten..." />
                  </div>

                  {status === 'error' && (
                    <p className="text-wine text-sm text-center">Ocurrió un error. Intenta de nuevo o reserva por WhatsApp.</p>
                  )}

                  <Button type="submit" variant="gold" full disabled={status === 'sending'}>
                    {status === 'sending' ? 'Enviando...' : 'Confirmar reserva'}
                  </Button>
                </form>
              )}
            </div>
          </AnimatedSection>
        </div>
      </div>
    </section>
  )
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  )
}
