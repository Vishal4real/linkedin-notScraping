import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

function PostsList({ publicId, sessionToken, limit = 5 }) {
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (publicId && sessionToken) {
      fetchPosts();
    }
  }, [publicId, sessionToken]);

  const fetchPosts = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await axios.get(
        `${API_BASE_URL}/profile/${publicId}/posts?limit=${limit}`,
        {
          headers: {
            Authorization: `Bearer ${sessionToken}`
          }
        }
      );

      if (response.data.success) {
        setPosts(response.data.posts || []);
      }
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Failed to load posts';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTimestamp = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading posts...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
        {error}
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No posts available
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Recent Posts</h2>
      {posts.map((post) => (
        <div
          key={post.postId}
          className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
        >
          {/* Post Text */}
          {post.text && (
            <p className="text-gray-800 mb-4 whitespace-pre-wrap">{post.text}</p>
          )}

          {/* Media */}
          {post.media && post.media.length > 0 && (
            <div className="mb-4 grid grid-cols-2 gap-2">
              {post.media.map((media, index) => (
                <div key={index}>
                  {media.type === 'IMAGE' && media.url && (
                    <img
                      src={media.url}
                      alt={`Post media ${index + 1}`}
                      className="w-full h-48 object-cover rounded"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                  {media.type === 'DOCUMENT' && (
                    <div className="p-4 bg-gray-100 rounded">
                      <p className="text-sm font-medium">{media.title || 'Document'}</p>
                      {media.url && (
                        <a
                          href={media.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 text-sm hover:underline"
                        >
                          View Document
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Engagement Metrics */}
          <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
            <div className="flex gap-4">
              {post.likeCount > 0 && (
                <span>👍 {post.likeCount.toLocaleString()}</span>
              )}
              {post.commentCount > 0 && (
                <span>💬 {post.commentCount.toLocaleString()}</span>
              )}
              {post.shareCount > 0 && (
                <span>🔗 {post.shareCount.toLocaleString()}</span>
              )}
            </div>
            <span>{formatTimestamp(post.createdAt)}</span>
          </div>

          {/* Link to LinkedIn */}
          {post.permalink && (
            <a
              href={post.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              View on LinkedIn →
            </a>
          )}
        </div>
      ))}
    </div>
  );
}

export default PostsList;

