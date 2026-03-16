import React, { useEffect, useState } from 'react';
import axios from 'axios';
import PostCard from './PostCard.jsx';

export default function PostList({ onSelect }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('/api/posts')
      .then((res) => setPosts(res.data))
      .catch((err) => console.error('Failed to fetch posts:', err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading posts...</p>;
  if (!posts.length) return <p>No posts found. Make sure the Post Fetcher is running.</p>;

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(280, 1fr))',
      gap: 16,
    }}>
      {posts.map((post) => (
        <PostCard key={post.media_id} post={post} onClick={() => onSelect(post)} />
      ))}
    </div>
  );
}
