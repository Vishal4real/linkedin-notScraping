function ProfileViewer({ profile, isOwnProfile, onViewPosts }) {
  if (!profile) {
    return (
      <div className="text-center text-gray-500 py-8">
        No profile data available
      </div>
    );
  }

  const {
    firstName,
    lastName,
    headline,
    profilePicture,
    location,
    connections,
    followerCount,
    summary,
    currentPosition,
    education
  } = profile;

  const fullName = `${firstName || ''} ${lastName || ''}`.trim() || 'Unknown';
  const locationText = location 
    ? `${location.city || ''}${location.city && location.country ? ', ' : ''}${location.country || ''}`.trim()
    : 'Location not available';

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex flex-col md:flex-row gap-6">
        {/* Profile Picture */}
        <div className="flex-shrink-0">
          {profilePicture ? (
            <img
              src={profilePicture}
              alt={fullName}
              className="w-32 h-32 rounded-full object-cover border-4 border-gray-200"
              onError={(e) => {
                e.target.src = 'https://via.placeholder.com/128?text=No+Photo';
              }}
            />
          ) : (
            <div className="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center border-4 border-gray-300">
              <span className="text-4xl text-gray-400">
                {fullName.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
        </div>

        {/* Profile Info */}
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{fullName}</h1>
          {headline && (
            <p className="text-lg text-gray-600 mb-4">{headline}</p>
          )}

          <div className="space-y-2 mb-4">
            {locationText !== 'Location not available' && (
              <div className="flex items-center text-gray-600">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {locationText}
              </div>
            )}

            <div className="flex gap-4 text-gray-600">
              {connections !== undefined && connections !== null && (
                <span>{connections.toLocaleString()} connections</span>
              )}
              {followerCount !== undefined && followerCount !== null && followerCount > 0 && (
                <span>{followerCount.toLocaleString()} followers</span>
              )}
            </div>
          </div>

          {/* Current Position */}
          {currentPosition && (
            <div className="mb-4 p-3 bg-gray-50 rounded">
              <p className="font-semibold text-gray-900">{currentPosition.title}</p>
              <p className="text-gray-600">{currentPosition.companyName}</p>
              {currentPosition.location && (
                <p className="text-sm text-gray-500">{currentPosition.location}</p>
              )}
            </div>
          )}

          {/* Summary */}
          {summary && (
            <div className="mb-4">
              <h3 className="font-semibold text-gray-900 mb-2">About</h3>
              <p className="text-gray-700 whitespace-pre-wrap">{summary}</p>
            </div>
          )}

          {/* Education */}
          {education && education.length > 0 && (
            <div className="mb-4">
              <h3 className="font-semibold text-gray-900 mb-2">Education</h3>
              <ul className="space-y-2">
                {education.map((edu, index) => (
                  <li key={index} className="text-gray-700">
                    <p className="font-medium">{edu.schoolName}</p>
                    {edu.degreeName && <p className="text-sm">{edu.degreeName}</p>}
                    {edu.fieldOfStudy && <p className="text-sm text-gray-500">{edu.fieldOfStudy}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 mt-6">
            {onViewPosts && (
              <button
                onClick={() => onViewPosts(profile.publicIdentifier || profile.id)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                View Posts
              </button>
            )}
            <a
              href={`https://www.linkedin.com/in/${profile.publicIdentifier || profile.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              {isOwnProfile ? 'Edit Profile on LinkedIn' : 'View on LinkedIn'}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfileViewer;

