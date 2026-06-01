import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/products" className="font-semibold text-gray-900 text-lg">
          Demo Shop
        </Link>

        {user && (
          <div className="flex items-center gap-6">
            <Link to="/products" className="text-sm text-gray-600 hover:text-gray-900">
              Products
            </Link>
            <Link to="/cart" className="text-sm text-gray-600 hover:text-gray-900">
              Cart
            </Link>
            <Link to="/orders" className="text-sm text-gray-600 hover:text-gray-900">
              Orders
            </Link>
            <span className="text-sm text-gray-400">{user.name}</span>
            <button
              onClick={handleLogout}
              className="text-sm text-gray-500 hover:text-gray-900"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  )
}
