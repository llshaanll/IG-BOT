import React, { useEffect, useState } from 'react';
import axios from 'axios';

const TONES = ['friendly', 'professional', 'witty', 'urgent', 'casual'];
const DESTINATIONS = ['dm', 'comment', 'both'];
const TRIGGERS = ['keyword', 'any', 'ai_decide'];

export default function RuleEditor({ post, onClose }) {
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

  useEffect(() => {
    axios.get(`/api/posts/${post.media_id}`).then((res) => {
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
    });
  }, [post.media_id]);

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.post(`/api/posts/${post.media_id}/rule`, {
        ...form,
        resources: form.resources.split('\n').map((u) => u.trim()).filter(Boolean),
        keywords: form.keywords.split(',').map((k) => k.trim()).filter(Boolean),
      });
      onClose();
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
      await axios.delete(`/api/posts/${post.media_id}/rule`);
      onClose();
    } catch (err) {
      console.error('Failed to delete rule:', err);
      alert('Failed to delete rule');
    }
  };

  const inputStyle = { width: '100%', padding: 8, marginTop: 4, marginBottom: 16, boxSizing: 'border-box' };

  return (
    <div style={{ maxWidth: 600 }}>
      <h2>Configure Rule: {(post.caption || 'No caption').slice(0, 40)}...</h2>

      <form onSubmit={handleSubmit}>
        <label>Prompt</label>
        <textarea value={form.prompt} onChange={handleChange('prompt')} rows={3} style={inputStyle} />

        <label>Tone</label>
        <select value={form.tone} onChange={handleChange('tone')} style={inputStyle}>
          {TONES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>

        <label>Resources (one URL per line)</label>
        <textarea value={form.resources} onChange={handleChange('resources')} rows={2} style={inputStyle} />

        <label>Destination</label>
        <select value={form.destination} onChange={handleChange('destination')} style={inputStyle}>
          {DESTINATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>

        <label>Trigger Type</label>
        <select value={form.trigger_type} onChange={handleChange('trigger_type')} style={inputStyle}>
          {TRIGGERS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>

        {form.trigger_type === 'keyword' && (
          <>
            <label>Keywords (comma-separated)</label>
            <input value={form.keywords} onChange={handleChange('keywords')} style={inputStyle} />
          </>
        )}

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <input type="checkbox" checked={form.use_ai} onChange={handleChange('use_ai')} />
          Use AI (hide message template)
        </label>

        {!form.use_ai && (
          <>
            <label>Message Template (use {'{{username}}'} for user&apos;s name)</label>
            <textarea value={form.message_template} onChange={handleChange('message_template')} rows={2} style={inputStyle} />
          </>
        )}

        <label>AI Context (extra instructions)</label>
        <textarea value={form.ai_context} onChange={handleChange('ai_context')} rows={2} style={inputStyle} />

        <div style={{ display: 'flex', gap: 12 }}>
          <button type="submit" disabled={saving} style={{ padding: '10px 24px', cursor: 'pointer' }}>
            {saving ? 'Saving...' : 'Save Rule'}
          </button>
          {hasExisting && (
            <button type="button" onClick={handleDelete} style={{ padding: '10px 24px', cursor: 'pointer', color: 'red' }}>
              Delete Rule
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
