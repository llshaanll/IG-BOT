import React from 'react';

export default function PostCard({ post, onClick }) {
  const caption = (post.caption || 'No caption').slice(0, 80);

  return (
    <div
      onClick={onClick}
      style={{
        border: '1px solid #ddd',
        borderRadius: 8,
        overflow: 'hidden',
        cursor: 'pointer',
        background: '#fff',
      }}
    >
      {post.display_image && (
        <img
          src={post.display_image}
          alt={caption}
          style={{ width: '100%', height: 200, objectFit: 'cover' }}
        />
      )}
      <div style={{ padding: 12 }}>
        <p style={{ margin: '0 0 8px', fontSize: 14, color: '#333' }}>{caption}</p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{
            fontSize: 12,
            padding: '2px 8px',
            borderRadius: 4,
            background: '#f0f0f0',
          }}>
            {post.media_type}
          </span>
          <span style={{
            fontSize: 12,
            fontWeight: 600,
            color: post.has_rule ? '#22c55e' : '#999',
          }}>
            {post.has_rule ? '✅ Rule Active' : '⚪ No Rule'}
          </span>
        </div>
      </div>
    </div>
  );
}
