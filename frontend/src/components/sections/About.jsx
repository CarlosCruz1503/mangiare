import { AnimatedSection, StaggerContainer, StaggerItem } from '../ui/AnimatedSection'
import { Button } from '../ui/Button'

/**
 * Two-column about section with stacked images and animated stats.
 * Fully driven by config.about
 */
export function About({ config }) {
  const { about } = config

  return (
    <section id="nosotros" className="bg-cream py-24 lg:py-32">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 xl:gap-24 items-center">

          {/* Images column */}
          <AnimatedSection variant="fadeLeft" className="relative">
            <div className="rounded-2xl overflow-hidden shadow-2xl aspect-[4/5]">
              <img
                src={about.images.main}
                alt="Interior Mangiare"
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
            <AnimatedSection
              variant="scale"
              delay={0.3}
              className="absolute -right-6 -bottom-8 w-[52%] rounded-2xl overflow-hidden shadow-2xl border-[6px] border-cream aspect-square hidden sm:block"
            >
              <img
                src={about.images.secondary}
                alt="Chef Mangiare"
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </AnimatedSection>
          </AnimatedSection>

          {/* Content column */}
          <AnimatedSection variant="fadeRight" delay={0.15} className="lg:pl-8">
            <p className="section-eyebrow">{about.eyebrow}</p>
            <h2 className="section-title mb-0" style={{ whiteSpace: 'pre-line' }}>
              {about.title}
            </h2>
            <div className="w-12 h-0.5 bg-wine my-6" />
            <p className="text-gray-500 leading-relaxed mb-5">{about.text}</p>
            <p className="text-gray-500 leading-relaxed mb-8" dangerouslySetInnerHTML={{ __html: about.text2.replace('@', '<strong>@') + '</strong>' }} />

            {/* Stats */}
            <StaggerContainer className="grid grid-cols-3 gap-4 mb-10" stagger={0.1} delayStart={0.4}>
              {about.stats.map((stat) => (
                <StaggerItem key={stat.label}>
                  <div className="text-center py-5 px-3 bg-white rounded-xl shadow-sm border border-gray-100">
                    <span className="block font-serif text-2xl font-bold text-wine mb-1">{stat.num}</span>
                    <span className="text-gray-400 text-[11px] uppercase tracking-wider leading-tight">{stat.label}</span>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>

            <Button as="a" href="#reservas" variant="wine">Hacer una reserva</Button>
          </AnimatedSection>
        </div>
      </div>
    </section>
  )
}
