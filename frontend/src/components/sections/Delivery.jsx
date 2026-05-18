import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { AnimatedSection } from '../ui/AnimatedSection'
import { Button } from '../ui/Button'
import { useCart } from '../../store/cart'
import { SkeletonCard } from '../ui/Spinner'

function formatCOP(n) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(n)
}

function CartBadge({ count }) {
  if (!count) return null
  return (
    <motion.span
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      className="absolute -top-2 -right-2 w-5 h-5 bg-wine text-white text-[10px] font-bold rounded-full flex items-center justify-center"
    >
      {count}
    </motion.span>
  )
}

function StepIndicator({ step }) {
  const steps = ['Selecciona', 'Tus datos', 'Confirmado']
  return (
    <div className="flex items-center justify-center gap-0 mb-10">
      {steps.map((label, i) => (
        <div key={label} className="flex items-center">
          <div className="flex flex-col items-center gap-1.5">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors duration-300 ${
              i < step ? 'bg-wine text-white' : i === step ? 'bg-gold text-charcoal' : 'bg-gray-200 text-gray-400'
            }`}>
              {i < step ? '✓' : i + 1}
            </div>
            <span className={`text-[11px] font-semibold hidden sm:block ${i === step ? 'text-charcoal' : 'text-gray-400'}`}>{label}</span>
          </div>
          {i < steps.length - 1 && (
            <div className={`w-12 sm:w-20 h-0.5 mx-2 transition-colors duration-300 ${i < step ? 'bg-wine' : 'bg-gray-200'}`} />
          )}
        </div>
      ))}
    </div>
  )
}

function MenuGrid() {
  const [categories, setCategories] = useState([])
  const [active, setActive] = useState(null)
  const [loading, setLoading] = useState(true)
  const add = useCart((s) => s.add)
  const remove = useCart((s) => s.remove)
  const cartItems = useCart((s) => s.items)

  useEffect(() => {
    fetch('/api/menu')
      .then((r) => r.json())
      .then((d) => { setCategories(d); if (d.length) setActive(d[0].id) })
      .catch(console.warn)
      .finally(() => setLoading(false))
  }, [])

  const current = categories.find((c) => c.id === active)

  if (loading) return <div className="grid sm:grid-cols-2 gap-4">{[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}</div>

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-6">
        {categories.map((c) => (
          <button key={c.id} onClick={() => setActive(c.id)}
            className={`px-4 py-2 rounded-full text-xs font-bold tracking-wide transition-all ${active === c.id ? 'bg-wine text-white' : 'bg-gray-100 text-gray-500 hover:bg-cream'}`}>
            {c.name}
          </button>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {current?.items?.map((item) => {
          const qty = cartItems[item.id]?.quantity || 0
          return (
            <div key={item.id} className="flex items-center gap-4 bg-white border border-gray-100 rounded-xl p-4 hover:shadow-sm transition-shadow">
              {item.image && (
                <img src={item.image} alt={item.name} className="w-16 h-16 rounded-lg object-cover flex-none" loading="lazy" />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-serif font-semibold text-charcoal text-sm leading-snug">{item.name}</p>
                <p className="text-wine font-bold text-sm mt-0.5">{formatCOP(item.price)}</p>
              </div>
              <div className="flex items-center gap-2 flex-none">
                {qty > 0 ? (
                  <>
                    <button onClick={() => remove(item.id)} className="w-7 h-7 rounded-full bg-gray-100 hover:bg-wine hover:text-white text-charcoal font-bold text-sm transition-colors">−</button>
                    <span className="w-4 text-center font-bold text-sm">{qty}</span>
                    <button onClick={() => add(item)} className="w-7 h-7 rounded-full bg-wine text-white font-bold text-sm hover:bg-wine-dark transition-colors">+</button>
                  </>
                ) : (
                  <button onClick={() => add(item)} className="w-7 h-7 rounded-full bg-gray-100 hover:bg-wine hover:text-white text-charcoal font-bold text-sm transition-colors">+</button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Multi-step delivery / order flow.
 * Step 0: item selection, Step 1: customer + address, Step 2: success
 */
export function Delivery({ config }) {
  const [step, setStep] = useState(0)
  const [orderNumber, setOrderNumber] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const items = useCart((s) => s.items)
  const itemsArray = useCart((s) => s.itemsArray)
  const subtotal = useCart((s) => s.subtotal)
  const total = useCart((s) => s.total)
  const deliveryFee = useCart((s) => s.deliveryFee)
  const clearCart = useCart((s) => s.clear)
  const count = useCart((s) => Object.values(s.items).reduce((sum, i) => sum + i.quantity, 0))

  const { register, handleSubmit, formState: { errors } } = useForm()

  const onSubmit = async (data) => {
    setSubmitting(true)
    setError('')
    try {
      const payload = {
        ...data,
        items: itemsArray.map((i) => ({ id: i.id, quantity: i.quantity })),
        payment_method: data.payment_method,
      }
      const endpoint = data.payment_method === 'mercadopago' ? '/api/checkout' : '/api/checkout-door'
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Error')

      if (data.payment_method === 'mercadopago' && json.init_point) {
        window.location.href = json.sandbox_init_point || json.init_point
        return
      }
      setOrderNumber(json.order_number)
      clearCart()
      setStep(2)
    } catch (e) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section id="domicilios" className="bg-white py-24 lg:py-32">
      <div className="max-w-3xl mx-auto px-6">
        <AnimatedSection className="text-center mb-10">
          <p className="section-eyebrow">Disfruta en casa</p>
          <h2 className="section-title">Pedir a Domicilio</h2>
          <p className="text-gray-400 text-sm mt-2">Pago contra entrega · Entrega aprox. 45–60 min · Hasta {config.deliveryFee ? '10 km' : '10 km'} desde el Parkway</p>
        </AnimatedSection>

        <StepIndicator step={step} />

        <AnimatePresence mode="wait">
          {/* Step 0: Menu */}
          {step === 0 && (
            <motion.div key="step0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
              <MenuGrid />
              {count > 0 && (
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-8 bg-cream rounded-2xl p-6 sticky bottom-6 shadow-xl">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-500">Subtotal</span><span>{formatCOP(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-3">
                    <span className="text-gray-500">Domicilio</span><span>{formatCOP(deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-charcoal text-lg mb-5">
                    <span>Total</span><span>{formatCOP(total)}</span>
                  </div>
                  <Button variant="wine" full onClick={() => setStep(1)}>Continuar →</Button>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Step 1: Details */}
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label-sm">Nombre *</label>
                    <input {...register('customer_name', { required: true })} className="input-base" placeholder="Tu nombre" />
                    {errors.customer_name && <p className="err-msg">Requerido</p>}
                  </div>
                  <div>
                    <label className="label-sm">Teléfono *</label>
                    <input {...register('customer_phone', { required: true })} type="tel" className="input-base" placeholder="3001234567" />
                    {errors.customer_phone && <p className="err-msg">Requerido</p>}
                  </div>
                </div>
                <div>
                  <label className="label-sm">Email (para confirmación)</label>
                  <input {...register('customer_email')} type="email" className="input-base" placeholder="tu@email.com" />
                </div>
                <div>
                  <label className="label-sm">Dirección de entrega *</label>
                  <input {...register('address', { required: true })} className="input-base" placeholder="Calle 45 #10-23, Apto 301, Chapinero" />
                  {errors.address && <p className="err-msg">Requerido</p>}
                </div>
                <div>
                  <label className="label-sm">Notas para el domiciliario</label>
                  <textarea {...register('notes')} rows={2} className="input-base resize-none" placeholder="Portería, piso, referencias..." />
                </div>

                {/* Order summary */}
                <div className="bg-cream rounded-xl p-5">
                  <h4 className="font-semibold text-charcoal mb-4 text-sm">Resumen del pedido</h4>
                  {itemsArray.map((i) => (
                    <div key={i.id} className="flex justify-between text-sm py-1.5 border-b border-cream-dark last:border-0">
                      <span className="text-gray-600">{i.name} × {i.quantity}</span>
                      <span className="font-semibold">{formatCOP(i.price * i.quantity)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm mt-3"><span className="text-gray-500">Domicilio</span><span>{formatCOP(deliveryFee)}</span></div>
                  <div className="flex justify-between font-bold text-charcoal text-base mt-2"><span>Total</span><span>{formatCOP(total)}</span></div>
                </div>

                {/* Payment method */}
                <div className="space-y-3">
                  <label className="label-sm">Método de pago</label>
                  {[
                    { value: 'door', icon: '🚪', title: 'Pago en puerta', sub: 'Efectivo o transferencia al recibirlo' },
                    { value: 'mercadopago', icon: '💳', title: 'MercadoPago', sub: 'Tarjeta, PSE, Nequi, transferencia' },
                  ].map((m) => (
                    <label key={m.value} className="flex items-center gap-4 border-2 border-gray-100 rounded-xl p-4 cursor-pointer has-[:checked]:border-wine has-[:checked]:bg-wine/5 transition-colors">
                      <input {...register('payment_method', { required: true })} type="radio" value={m.value} defaultChecked={m.value === 'door'} className="accent-wine" />
                      <span className="text-2xl">{m.icon}</span>
                      <div>
                        <p className="font-semibold text-charcoal text-sm">{m.title}</p>
                        <p className="text-gray-400 text-xs">{m.sub}</p>
                      </div>
                    </label>
                  ))}
                </div>

                {error && <p className="text-wine text-sm text-center bg-wine/5 rounded-lg p-3">{error}</p>}

                <div className="flex gap-3">
                  <Button type="button" variant="outline-wine" onClick={() => setStep(0)}>← Volver</Button>
                  <Button type="submit" variant="gold" full disabled={submitting}>
                    {submitting ? 'Procesando...' : 'Hacer pedido'}
                  </Button>
                </div>
              </form>
            </motion.div>
          )}

          {/* Step 2: Success */}
          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-12">
              <span className="text-6xl block mb-5">🎉</span>
              <h3 className="font-serif text-2xl font-semibold text-charcoal mb-2">¡Pedido recibido!</h3>
              <p className="text-wine font-bold text-lg mb-3">Pedido {orderNumber}</p>
              <p className="text-gray-500 mb-8">Te contactaremos en los próximos minutos para confirmar. ¡Prepárate para disfrutar!</p>
              <Button variant="outline-wine" onClick={() => setStep(0)}>Hacer otro pedido</Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}
