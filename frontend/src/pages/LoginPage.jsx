import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function LoginPage() {
  const [li_at, setLi_at] = useState('')
  const [jsessionid, setJsessionid] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const { login } = useAuth()
  const navigate = useNavigate()

  // Sanitize JSESSIONID - remove unwanted quotes
  const sanitizeJSessionId = (value) => {
    if (!value) return value
    // Remove leading/trailing single or double quotes
    return value.trim().replace(/^['"]+|['"]+$/g, '')
  }

  const handleJSessionIdChange = (e) => {
    const sanitized = sanitizeJSessionId(e.target.value)
    setJsessionid(sanitized)
  }

  const validateCookies = () => {
    if (!li_at || !jsessionid) {
      return 'Both cookies are required'
    }
    if (!li_at.startsWith('AQEDAS') || li_at.length < 100) {
      return 'Invalid li_at cookie format'
    }
    if (!jsessionid.includes('ajax:')) {
      return 'Invalid JSESSIONID cookie format'
    }
    return null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    // Client-side validation
    const validationError = validateCookies()
    if (validationError) {
      setError(validationError)
      setIsLoading(false)
      return
    }

    try {
      console.log('Logging in with cookies:', li_at, jsessionid)
      await login(li_at, jsessionid)
      navigate('/dashboard')
    } catch (err) {
      console.error('Login failed:', err)
      setError(err.message || 'Login failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow-md">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            LinkedIn Voyager Proxy
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Sign in with your LinkedIn cookies
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <div>
              <label htmlFor="li_at" className="block text-sm font-medium text-gray-700">
                li_at Cookie
              </label>
              <input
                id="li_at"
                name="li_at"
                type="password"
                required
                className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="AQEDASxxxxx..."
                value={li_at}
                onChange={(e) => setLi_at(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="jsessionid" className="block text-sm font-medium text-gray-700">
                JSESSIONID Cookie
              </label>
              <input
                id="jsessionid"
                name="jsessionid"
                type="password"
                required
                className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder='ajax:1234567890'
                value={jsessionid}
                onChange={handleJSessionIdChange}
                onPaste={(e) => {
                  // Get pasted content from clipboard
                  const pastedText = (e.clipboardData || window.clipboardData).getData('text')
                  // Sanitize and set immediately
                  const sanitized = sanitizeJSessionId(pastedText)
                  e.preventDefault()
                  setJsessionid(sanitized)
                }}
              />
            </div>
          </div>
          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {isLoading ? 'Logging in...' : 'Sign in'}
            </button>
          </div>
          <div className="mt-4 text-xs text-gray-500">
            <p className="font-semibold mb-2">How to get your cookies:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Open LinkedIn in your browser</li>
              <li>Press F12 to open DevTools</li>
              <li>Go to Application tab (Chrome) or Storage tab (Firefox)</li>
              <li>Click Cookies → https://www.linkedin.com</li>
              <li>Copy the value of "li_at" cookie</li>
              <li>Copy the value of "JSESSIONID" cookie (quotes will be automatically removed)</li>
            </ol>
          </div>
        </form>
      </div>
    </div>
  )
}

export default LoginPage

