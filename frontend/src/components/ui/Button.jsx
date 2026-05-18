/**
 * Generic Button component.
 * variant: 'gold' | 'wine' | 'outline-wine' | 'outline-white' | 'wa'
 * size: 'sm' | 'md' | 'lg'
 * full: boolean (full width)
 */
export function Button({ children, variant = 'wine', size = 'md', full = false, className = '', as: Tag = 'button', ...props }) {
  const base = 'btn'
  const variantClass = {
    gold: 'btn-gold',
    wine: 'btn-wine',
    'outline-wine': 'btn-outline-wine',
    'outline-white': 'btn-outline-white',
    wa: 'btn-wa',
  }[variant] || 'btn-wine'

  const sizeClass = { sm: 'px-5 py-2.5 text-[11px]', md: '', lg: 'px-10 py-4 text-sm' }[size] || ''
  const fullClass = full ? 'w-full justify-center' : ''

  return (
    <Tag className={[base, variantClass, sizeClass, fullClass, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </Tag>
  )
}
