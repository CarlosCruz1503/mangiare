import { create } from 'zustand'

export const useCart = create((set, get) => ({
  items: {},
  deliveryFee: 5000,

  setDeliveryFee: (fee) => set({ deliveryFee: fee }),

  add: (item) =>
    set((state) => ({
      items: {
        ...state.items,
        [item.id]: {
          ...item,
          quantity: (state.items[item.id]?.quantity || 0) + 1,
        },
      },
    })),

  remove: (id) =>
    set((state) => {
      const current = state.items[id]
      if (!current) return state
      if (current.quantity <= 1) {
        const { [id]: _, ...rest } = state.items
        return { items: rest }
      }
      return { items: { ...state.items, [id]: { ...current, quantity: current.quantity - 1 } } }
    }),

  clear: () => set({ items: {} }),

  get count() {
    return Object.values(get().items).reduce((sum, i) => sum + i.quantity, 0)
  },

  get subtotal() {
    return Object.values(get().items).reduce((sum, i) => sum + i.price * i.quantity, 0)
  },

  get total() {
    const s = get()
    return Object.values(s.items).reduce((sum, i) => sum + i.price * i.quantity, 0) + s.deliveryFee
  },

  get itemsArray() {
    return Object.values(get().items)
  },
}))
