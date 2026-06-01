import { useState, useEffect, useCallback } from 'react'
import api from '../api/client'

export default function Products() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(true)
  const [addingId, setAddingId] = useState(null)
  const [toast, setToast] = useState('')

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (search) params.search = search
      if (category) params.category = category
      const { data } = await api.get('/api/products', { params })
      setProducts(data.products)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [search, category])

  useEffect(() => {
    api.get('/api/products/categories').then(({ data }) => setCategories(data))
  }, [])

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 300)
    return () => clearTimeout(timer)
  }, [fetchProducts])

  async function addToCart(productId) {
    setAddingId(productId)
    try {
      await api.post('/api/cart/items', { productId, quantity: 1 })
      setToast('Added to cart!')
      setTimeout(() => setToast(''), 2500)
    } catch (err) {
      setToast(err.response?.data?.error || 'Failed to add to cart')
      setTimeout(() => setToast(''), 2500)
    } finally {
      setAddingId(null)
    }
  }

  return (
    <div>
      {toast && (
        <div className="fixed bottom-4 right-4 bg-gray-900 text-white text-sm px-4 py-2 rounded-lg shadow-lg z-50">
          {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="text"
          placeholder="Search products…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-gray-100 rounded-xl h-52 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <p className="text-gray-500 text-center mt-16">No products found.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product) => (
            <div
              key={product.id}
              className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col gap-2"
            >
              <span className="text-xs text-blue-600 font-medium">{product.category}</span>
              <h3 className="text-sm font-medium leading-snug">{product.name}</h3>
              <p className="text-xs text-gray-500 flex-1 line-clamp-2">{product.description}</p>
              <div className="flex items-center justify-between mt-1">
                <span className="font-semibold text-sm">£{product.price.toFixed(2)}</span>
                <span className="text-xs text-gray-400">{product.stock} left</span>
              </div>
              <button
                onClick={() => addToCart(product.id)}
                disabled={addingId === product.id || product.stock === 0}
                className="mt-1 w-full bg-blue-600 text-white rounded-lg py-1.5 text-xs font-medium hover:bg-blue-700 disabled:opacity-40"
              >
                {product.stock === 0 ? 'Out of stock' : addingId === product.id ? 'Adding…' : 'Add to cart'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
