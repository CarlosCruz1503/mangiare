/**
 * Restaurant configuration file.
 * Swap this file (or pass a different config object) to reuse all components
 * for any restaurant project.
 */

export const config = {
  name: 'Mangiare',
  fullName: 'Mangiare Pizzeria y Enoteca',
  tagline: 'Pizzeria Artesanal & Enoteca',
  location: 'Parkway · Bogotá',
  address: 'Avenida Carrera 24 #39b-52, Parkway, Bogotá',
  phone: '+573001234567',
  whatsapp: '573001234567',
  instagram: 'mangiarepizzeriaenoteca',
  email: 'info@mangiare.co',
  coordinates: [4.6282, -74.0721], // [lat, lng]
  currency: 'COP',
  locale: 'es-CO',
  deliveryFee: 5000,

  hero: {
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=1920&q=80',
    eyebrow: 'Parkway · Bogotá',
    title: 'Mangiare',
    subtitle: 'Pizza artesanal & Enoteca en el Parkway',
    description: 'Masa madre de fermentación lenta · Horno de leña · Pasta fresca cada día',
    badges: [
      { num: '13K+', label: 'Seguidores' },
      { num: '475+', label: 'Publicaciones' },
      { num: '5★', label: 'Calificación' },
    ],
  },

  announcement: '🍷 Horarios: Lunes 5pm–9pm · Martes a Jueves 12m–9pm · Viernes y Sábado 12m–10pm',

  about: {
    eyebrow: 'Nuestra historia',
    title: 'Auténtica cocina italiana\nen el corazón del Parkway',
    text: 'Somos una pizzería artesanal y enoteca ubicada en el corazón del Parkway bogotano. Nuestras pizzas se hornean en horno de leña con masa madre de fermentación lenta, y nuestra carta de vinos celebra lo mejor de Italia y el mundo.',
    text2: 'De la mano del chef @educhef87, cada plato es una celebración de la tradición italiana interpretada con productos locales de primera calidad.',
    images: {
      main: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=700&q=80',
      secondary: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&q=80',
    },
    stats: [
      { num: '8h', label: 'Cocción lenta del ragú' },
      { num: '100%', label: 'Pasta hecha a mano' },
      { num: '🇮🇹', label: 'Ingredientes importados' },
    ],
  },

  gallery: [
    { src: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80', alt: 'Interior restaurante', span: 'tall' },
    { src: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=80', alt: 'Pizza artesanal' },
    { src: 'https://images.unsplash.com/photo-1551183053-bf91798d702f?w=600&q=80', alt: 'Pasta fresca' },
    { src: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1000&q=80', alt: 'Selección de vinos', span: 'wide' },
    { src: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80', alt: 'Burrata fresca' },
    { src: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80', alt: 'Chef en cocina', span: 'tall' },
    { src: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&q=80', alt: 'Tiramisú' },
    { src: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=600&q=80', alt: 'Fettuccini' },
  ],

  reservation: {
    heroImage: 'https://images.unsplash.com/photo-1550966871-3ed3cfd6d07a?w=1920&q=80',
    eyebrow: '¿Tienes un plan especial?',
    title: 'Reserva tu mesa',
    description: 'Te garantizamos una experiencia única. Para grupos de más de 8 personas, contáctanos directamente.',
    timeSlots: [
      { value: '12:00', label: '12:00 pm' }, { value: '12:30', label: '12:30 pm' },
      { value: '13:00', label: '1:00 pm' }, { value: '13:30', label: '1:30 pm' },
      { value: '14:00', label: '2:00 pm' }, { value: '14:30', label: '2:30 pm' },
      { value: '19:00', label: '7:00 pm' }, { value: '19:30', label: '7:30 pm' },
      { value: '20:00', label: '8:00 pm' }, { value: '20:30', label: '8:30 pm' },
    ],
  },

  hours: [
    { label: 'Lunes', value: '5:00pm – 9:00pm', closed: false },
    { label: 'Martes – Jueves', value: '12:00m – 9:00pm', closed: false },
    { label: 'Viernes – Sábado', value: '12:00m – 10:00pm', closed: false },
    { label: 'Domingo', value: 'Cerrado', closed: true },
  ],

  nav: [
    { label: 'Nosotros', href: '#nosotros' },
    { label: 'Carta', href: '#carta' },
    { label: 'Galería', href: '#galeria' },
    { label: 'Opiniones', href: '#opiniones' },
    { label: 'Ubicación', href: '#ubicacion' },
    { label: 'Domicilios', href: '#domicilios' },
  ],

  footer: {
    navLinks: [
      { label: 'Nosotros', href: '#nosotros' },
      { label: 'Carta', href: '#carta' },
      { label: 'Galería', href: '#galeria' },
      { label: 'Opiniones', href: '#opiniones' },
      { label: 'Ubicación', href: '#ubicacion' },
    ],
    serviceLinks: [
      { label: 'Reservar mesa', href: '#reservas' },
      { label: 'Pedir domicilio', href: '#domicilios' },
      { label: 'Instagram', href: 'https://instagram.com/mangiarepizzeriaenoteca', external: true },
    ],
  },
}
