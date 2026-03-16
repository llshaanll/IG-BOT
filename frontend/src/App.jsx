import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import PostList from './PostList.jsx';
import RuleEditor from './RuleEditor.jsx';
import PrivacyPolicy from './PrivacyPolicy.jsx';
import TermsConditions from './TermsConditions.jsx';

function Navbar() {
  const location = useLocation();
  const isActive = (path) => location.pathname === path
    ? 'text-indigo-400'
    : 'text-gray-400 hover:text-white';

  return (
    <nav className="bg-gray-900 border-b border-gray-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">IG</span>
            </div>
            <span className="text-white font-semibold text-lg">IG Bot</span>
          </Link>
          <div className="flex items-center gap-6 text-sm font-medium">
            <Link to="/" className={`transition-colors ${isActive('/')}`}>Dashboard</Link>
            <Link to="/privacy" className={`transition-colors ${isActive('/privacy')}`}>Privacy</Link>
            <Link to="/terms" className={`transition-colors ${isActive('/terms')}`}>Terms</Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

function Footer() {
  return (
    <footer className="bg-gray-900 border-t border-gray-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <p>IG Bot &mdash; AI-powered Instagram automation</p>
          <div className="flex gap-6">
            <Link to="/privacy" className="hover:text-gray-300 transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-gray-300 transition-colors">Terms & Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/" element={<PostList />} />
          <Route path="/post/:mediaId" element={<RuleEditor />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsConditions />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
