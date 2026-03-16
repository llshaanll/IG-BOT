import React, { useState } from 'react';
import PostList from './PostList.jsx';
import RuleEditor from './RuleEditor.jsx';

export default function App() {
  const [selectedPost, setSelectedPost] = useState(null);

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 20, fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ marginBottom: 24 }}>IG Bot Dashboard</h1>

      {selectedPost ? (
        <div>
          <button
            onClick={() => setSelectedPost(null)}
            style={{ marginBottom: 16, padding: '8px 16px', cursor: 'pointer' }}
          >
            ← Back to Posts
          </button>
          <RuleEditor post={selectedPost} onClose={() => setSelectedPost(null)} />
        </div>
      ) : (
        <PostList onSelect={setSelectedPost} />
      )}
    </div>
  );
}
