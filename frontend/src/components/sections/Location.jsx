import { useEffect } from 'react'
import { AnimatedSection } from '../ui/AnimatedSection'

/**
 * Location section with Leaflet map + contact info.
 * Lazy-loads Leaflet to avoid SSR issues and keep the bundle lighter on initial load.
 */
export function Location({ config }) {
  useEffect(() => {
    // Dynamically initialize Leaflet after mount to avoid SSR issues
    let map = null
    import('leaflet').then((L) => {
      const Lf = L.default || L

      // Fix default marker icon
      delete Lf.Icon.Default.prototype._getIconUrl
      Lf.Icon.Default.mergeOptions({
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      })

      const el = document.getElementById('location-map')
      if (!el || el._leaflet_id) return

      map = Lf.map('location-map', { zoomControl: true, scrollWheelZoom: false })
      map.setView(config.coordinates, 16)

      Lf.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(map)

      Lf.marker(config.coordinates)
        .addTo(map)
        .bindPopup(`<strong>${config.name}</strong><br>${config.address}`)
        .openPopup()
    })

    return () => { if (map) map.remove() }
  }, [])

  return (
    <section id="ubicacion" className="bg-white py-24 lg:py-32">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-start">

          {/* Info */}
          <AnimatedSection variant="fadeLeft">
            <p className="section-eyebrow">Encuéntranos</p>
            <h2 className="section-title mb-8">Dónde estamos</h2>

            <div className="space-y-7">
              <InfoRow icon="📍" title="Dirección">
                <p className="text-gray-500 text-sm leading-relaxed">{config.address}</p>
              </InfoRow>

              <InfoRow icon="🕐" title="Horarios">
                <div className="space-y-2">
                  {config.hours.map((h) => (
                    <div key={h.label} className={`flex justify-between text-sm ${h.closed ? 'opacity-40' : ''}`}>
                      <span className="text-gray-500">{h.label}</span>
                      <span className={`font-semibold ${h.closed ? 'text-gray-400' : 'text-charcoal'}`}>{h.value}</span>
                    </div>
                  ))}
                </div>
              </InfoRow>

              <InfoRow icon="📱" title="Contacto">
                <div className="space-y-1.5">
                  <a
                    href={`https://wa.me/${config.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-sm text-wine hover:text-wine-dark transition-colors font-semibold"
                  >
                    WhatsApp del restaurante
                  </a>
                  <a
                    href={`https://instagram.com/${config.instagram}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-sm text-gray-500 hover:text-charcoal transition-colors"
                  >
                    @{config.instagram}
                  </a>
                </div>
              </InfoRow>
            </div>
          </AnimatedSection>

          {/* Map */}
          <AnimatedSection variant="fadeRight" delay={0.15}>
            <div
              id="location-map"
              className="h-[420px] rounded-2xl overflow-hidden shadow-lg border border-gray-100"
            />
          </AnimatedSection>
        </div>
      </div>
    </section>
  )
}

function InfoRow({ icon, title, children }) {
  return (
    <div className="flex gap-5">
      <span className="text-2xl mt-0.5 flex-none">{icon}</span>
      <div>
        <h3 className="font-bold text-charcoal text-sm mb-2">{title}</h3>
        {children}
      </div>
    </div>
  )
}
