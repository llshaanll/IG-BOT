import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const TONES = ['friendly', 'professional', 'witty', 'urgent', 'casual'];
const DESTINATIONS = ['dm', 'comment', 'both'];
const TRIGGERS = ['keyword', 'any', 'ai_decide'];

export default function RuleEditor() {
  const { mediaId } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [form, setForm] = useState({
    prompt: '',
    tone: 'friendly',
    resources: '',
    destination: 'dm',
    trigger_type: 'keyword',
    keywords: '',
    message_template: '',
    use_ai: false,
    ai_context: '',
  });
  const [saving, setSaving] = useState(false);
  const [hasExisting, setHasExisting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`/api/posts/${mediaId}`).then((res) => {
      setPost(res.data.post);
      if (res.data.rule) {
        const r = res.data.rule;
        setForm({
          prompt: r.prompt || '',
          tone: r.tone || 'friendly',
          resources: (r.resources || []).join('\n'),
          destination: r.destination || 'dm',
          trigger_type: r.trigger_type || 'keyword',
          keywords: (r.keywords || []).join(', '),
          message_template: r.message_template || '',
          use_ai: r.use_ai ?? false,
          ai_context: r.ai_context || '',
        });
        setHasExisting(true);
      }
    }).finally(() => setLoading(false));
  }, [mediaId]);

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.post(`/api/posts/${mediaId}/rule`, {
        ...form,
        resources: form.resources.split('\n').map((u) => u.trim()).filter(Boolean),
        keywords: form.keywords.split(',').map((k) => k.trim()).filter(Boolean),
      });
      navigate('/');
    } catch (err) {
      console.error('Failed to save rule:', err);
      alert('Failed to save rule');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this rule?')) return;
    try {
      await axios.delete(`/api/posts/${mediaId}/rule`);
      navigate('/');
    } catch (err) {
      console.error('Failed to delete rule:', err);
      alert('Failed to delete rule');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-6 text-sm"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Dashboard
      </button>

      {post && (
        <div className="flex items-center gap-4 mb-8 p-4 bg-gray-900 rounded-xl border border-gray-800">
          {post.display_image && (
            <img src={post.display_image} alt="" className="w-16 h-16 rounded-lg object-cover" />
          )}
          <div>
            <h2 className="font-semibold">{(post.caption || 'No caption').slice(0, 60)}</h2>
            <p className="text-sm text-gray-500 mt-0.5">{post.media_type} &middot; {post.media_id}</p>
          </div>
        </div>
      )}

      <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
        <h3 className="text-lg font-semibold mb-6">
          {hasExisting ? 'Edit Reply Rule' : 'Create Reply Rule'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">System Prompt</label>
            <textarea
              value={form.prompt}
              onChange={handleChange('prompt')}
              rows={3}
              placeholder="Instructions for the AI assistant..."
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Tone</label>
              <select
                value={form.tone}
                onChange={handleChange('tone')}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {TONES.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Destination</label>
              <select
                value={form.destination}
                onChange={handleChange('destination')}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {DESTINATIONS.map((d) => <option key={d} value={d}>{d.toUpperCase()}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Resources (one URL per line)</label>
            <textarea
              value={form.resources}
              onChange={handleChange('resources')}
              rows={2}
              placeholder="https://example.com/link1&#10;https://example.com/link2"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Trigger Type</label>
            <div className="flex gap-2">
              {TRIGGERS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, trigger_type: t }))}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                    form.trigger_type === t
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-800 text-gray-400 border border-gray-700 hover:border-gray-600'
                  }`}
                >
                  {t === 'ai_decide' ? 'AI Decides' : t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {form.trigger_type === 'keyword' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Keywords (comma-separated)</label>
              <input
                value={form.keywords}
                onChange={handleChange('keywords')}
                placeholder="link, price, join, info"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          )}

          <div className="flex items-center gap-3 py-2">
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, use_ai: !prev.use_ai }))}
              className={`relative w-11 h-6 rounded-full transition-colors ${form.use_ai ? 'bg-indigo-600' : 'bg-gray-700'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${form.use_ai ? 'translate-x-5' : ''}`} />
            </button>
            <span className="text-sm text-gray-300">Use AI-generated replies</span>
          </div>

          {!form.use_ai && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Message Template <span className="text-gray-500">(use {'{{username}}'} for user's name)</span>
              </label>
              <textarea
                value={form.message_template}
                onChange={handleChange('message_template')}
                rows={2}
                placeholder="Hey {{username}}, thanks for reaching out!"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">AI Context (extra instructions)</label>
            <textarea
              value={form.ai_context}
              onChange={handleChange('ai_context')}
              rows={2}
              placeholder="Additional context for the AI..."
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-gray-800">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
            >
              {saving ? 'Saving...' : 'Save Rule'}
            </button>
            {hasExisting && (
              <button
                type="button"
                onClick={handleDelete}
                className="px-6 py-2.5 bg-red-600/10 hover:bg-red-600/20 text-red-400 text-sm font-medium rounded-lg transition-colors ring-1 ring-red-500/20"
              >
                Delete Rule
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
