import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import SearchBar from '../components/SearchBar'
import ProfileViewer from '../components/ProfileViewer'
import PostsList from '../components/PostsList'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1'

function ProfileDashboard() {
  const { sessionToken, logout } = useAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [searchedProfile, setSearchedProfile] = useState(null)
  const [viewingPosts, setViewingPosts] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchMyProfile = async () => {
    if (!sessionToken) {
      navigate('/login')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      console.log("fetchMyProfile reached here-----------")
      const response = await axios.get(`${API_BASE_URL}/profile/me`, {
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      })

      if (response.data.success) {
        setProfile(response.data.profile)
      }
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Failed to load profile'
      setError(message)
      if (err.response?.status === 401) {
        logout()
        navigate('/login')
      }
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchMyProfile()
  }, [sessionToken])

  const handleLogout = async () => {
    try {
      await logout()
    } catch (err) {
      console.error('Logout error:', err)
    }
    navigate('/login')
  }

  const handleSearchComplete = (profile) => {
    setSearchedProfile(profile)
    setViewingPosts(null)
  }

  const handleViewPosts = (publicId) => {
    setViewingPosts(publicId)
  }

  const handleBackToProfile = () => {
    setViewingPosts(null)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (error && !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Logout
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold">LinkedIn Voyager Proxy</h1>
            </div>
            <div className="flex items-center gap-4">
              {viewingPosts && (
                <button
                  onClick={handleBackToProfile}
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  ← Back to Profile
                </button>
              )}
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0 space-y-6">
          {/* Search Bar */}
          {!viewingPosts && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Search Other Profiles</h2>
              <SearchBar
                onSearchComplete={handleSearchComplete}
                sessionToken={sessionToken}
              />
            </div>
          )}

          {/* Posts View */}
          {viewingPosts ? (
            <div className="bg-white rounded-lg shadow p-6">
              <PostsList
                publicId={viewingPosts}
                sessionToken={sessionToken}
                limit={5}
              />
            </div>
          ) : (
            <>
              {/* Own Profile */}
              {profile && (
                <div>
                  <h2 className="text-2xl font-bold mb-4">My Profile</h2>
                  <ProfileViewer
                    profile={profile}
                    isOwnProfile={true}
                    onViewPosts={handleViewPosts}
                  />
                </div>
              )}

              {/* Searched Profile */}
              {searchedProfile && (
                <div>
                  <h2 className="text-2xl font-bold mb-4">Searched Profile</h2>
                  <ProfileViewer
                    profile={searchedProfile}
                    isOwnProfile={false}
                    onViewPosts={handleViewPosts}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default ProfileDashboard

