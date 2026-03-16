import React from 'react';
import { Link } from 'react-router-dom';

export default function PostCard({ post }) {
  const caption = (post.caption || 'No caption').slice(0, 80);

  return (
    <Link
      to={`/post/${post.media_id}`}
      className="group bg-gray-900 border border-gray-800 rounded-xl overflow-hidden hover:border-indigo-500/50 transition-all duration-200 hover:shadow-lg hover:shadow-indigo-500/5"
    >
      <div className="aspect-square bg-gray-800 relative overflow-hidden">
        {post.display_image ? (
          <img
            src={post.display_image}
            alt={caption}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="w-12 h-12 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
        <div className="absolute top-3 right-3">
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium backdrop-blur-sm ${
            post.has_rule
              ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/30'
              : 'bg-gray-900/60 text-gray-400 ring-1 ring-gray-700'
          }`}>
            {post.has_rule ? 'Rule Active' : 'No Rule'}
          </span>
        </div>
        <div className="absolute top-3 left-3">
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-black/50 text-gray-300 backdrop-blur-sm">
            {post.media_type}
          </span>
        </div>
      </div>
      <div className="p-4">
        <p className="text-sm text-gray-300 line-clamp-2 leading-relaxed">{caption}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-gray-600">
            {post.posted_at ? new Date(post.posted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}
          </span>
          <span className="text-xs text-indigo-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
            Configure &rarr;
          </span>
        </div>
      </div>
    </Link>
  );
}
