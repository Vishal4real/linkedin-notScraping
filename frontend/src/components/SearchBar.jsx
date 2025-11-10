import { useState } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

function SearchBar({ onSearchComplete, sessionToken }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState(null);

  const validatePublicId = (id) => {
    // LinkedIn public IDs: alphanumeric and hyphens only
    return /^[a-zA-Z0-9-]+$/.test(id) && id.length >= 3 && id.length <= 100;
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!searchQuery.trim()) {
      setError('Please enter a LinkedIn profile ID');
      return;
    }

    const publicId = searchQuery.trim();
    
    if (!validatePublicId(publicId)) {
      setError('Invalid LinkedIn ID format. Use alphanumeric characters and hyphens only.');
      return;
    }

    setIsSearching(true);
    setError(null);

    try {
      const response = await axios.get(`${API_BASE_URL}/profile/${publicId}`, {
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });

      if (response.data.success) {
        onSearchComplete(response.data.profile);
        setSearchQuery('');
      }
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Search failed';
      setError(message);
    } finally {
      setIsSearching(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setError(null);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setError(null);
            }}
            placeholder="Enter LinkedIn public ID (e.g., john-doe)"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isSearching}
          />
          {error && (
            <p className="mt-1 text-sm text-red-600">{error}</p>
          )}
          <p className="mt-1 text-xs text-gray-500">
            Format: alphanumeric characters and hyphens only (e.g., john-doe-123)
          </p>
        </div>
        <button
          type="submit"
          disabled={isSearching || !searchQuery.trim()}
          className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSearching ? 'Searching...' : 'Search'}
        </button>
        {searchQuery && (
          <button
            type="button"
            onClick={clearSearch}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            Clear
          </button>
        )}
      </form>
    </div>
  );
}

export default SearchBar;

