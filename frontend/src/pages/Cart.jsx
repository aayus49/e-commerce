import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

export default function Cart() {
  const [cart, setCart] = useState(null)
  const [loading, setLoading] = useState(true)
  const [placingOrder, setPlacingOrder] = useState(false)
  const [toast, setToast] = useState('')

  async function fetchCart() {
    try {
      const { data } = await api.get('/api/cart')
      setCart(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchCart() }, [])

  async function updateQuantity(itemId, quantity) {
    if (quantity < 1) return removeItem(itemId)
    try {
      await api.put(`/api/cart/items/${itemId}`, { quantity })
      fetchCart()
    } catch (err) {
      console.error(err)
    }
  }

  async function removeItem(itemId) {
    try {
      await api.delete(`/api/cart/items/${itemId}`)
      fetchCart()
    } catch (err) {
      console.error(err)
    }
  }

  async function placeOrder() {
    setPlacingOrder(true)
    try {
      await api.post('/api/orders')
      setToast('Order placed! Check your Orders page.')
      setTimeout(() => setToast(''), 4000)
      fetchCart()
    } catch (err) {
      setToast(err.response?.data?.error || 'Failed to place order')
      setTimeout(() => setToast(''), 3000)
    } finally {
      setPlacingOrder(false)
    }
  }

  if (loading) return <div className="text-center mt-16 text-gray-400">Loading cart…</div>

  const items = cart?.items || []
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0)

  return (
    <div className="max-w-2xl mx-auto">
      {toast && (
        <div className="fixed bottom-4 right-4 bg-gray-900 text-white text-sm px-4 py-2 rounded-lg shadow-lg z-50">
          {toast}
        </div>
      )}

      <h1 className="text-2xl font-semibold mb-6">Your cart</h1>

      {items.length === 0 ? (
        <div className="text-center mt-16">
          <p className="text-gray-500 mb-4">Your cart is empty.</p>
          <Link to="/products" className="text-blue-600 hover:underline text-sm">
            Browse products →
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-4"
              >
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-gray-500">£{item.price.toFixed(2)} each</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="w-7 h-7 rounded-full border border-gray-300 text-sm hover:bg-gray-50 flex items-center justify-center"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="w-7 h-7 rounded-full border border-gray-300 text-sm hover:bg-gray-50 flex items-center justify-center"
                  >
                    +
                  </button>
                </div>

                <p className="text-sm font-medium w-16 text-right">
                  £{(item.price * item.quantity).toFixed(2)}
                </p>

                <button
                  onClick={() => removeItem(item.id)}
                  className="text-gray-400 hover:text-red-500 text-xs"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="mt-6 bg-white border border-gray-200 rounded-xl p-4">
            <div className="flex justify-between items-center mb-4">
              <span className="font-medium">Total</span>
              <span className="text-xl font-semibold">£{total.toFixed(2)}</span>
            </div>
            <button
              onClick={placeOrder}
              disabled={placingOrder}
              className="w-full bg-green-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-green-700 disabled:opacity-50"
            >
              {placingOrder ? 'Placing order…' : 'Place order'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
