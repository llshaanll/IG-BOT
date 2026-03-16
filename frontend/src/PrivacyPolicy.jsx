import React from 'react';

export default function PrivacyPolicy() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Privacy Policy</h1>
        <p className="text-gray-500 mt-2 text-sm">Last updated: March 16, 2026</p>
      </div>

      <div className="bg-gray-900 rounded-xl border border-gray-800 p-8 space-y-8 text-gray-300 text-sm leading-relaxed">
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">1. Introduction</h2>
          <p>
            IG Bot ("we", "our", "us") operates as an Instagram automation tool that helps account owners manage
            comment and direct message replies. This Privacy Policy explains how we collect, use, and protect
            information when you use our service.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">2. Information We Collect</h2>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong className="text-white">Instagram Account Data:</strong> Your Instagram account ID, username, and access token (provided by you during setup via Meta's official OAuth flow).</li>
            <li><strong className="text-white">Post Data:</strong> Public metadata about your Instagram posts including media IDs, captions, media type, and thumbnail URLs fetched via the Instagram Graph API.</li>
            <li><strong className="text-white">Message Data:</strong> Incoming direct messages and comments sent to your Instagram account that trigger automated replies, as well as conversation history for context.</li>
            <li><strong className="text-white">Reply Rules:</strong> Configuration rules you create, including prompts, tone preferences, keywords, and message templates.</li>
            <li><strong className="text-white">Event Logs:</strong> Records of processed webhook events for deduplication and audit purposes.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">3. How We Use Your Information</h2>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>To receive and process Instagram webhook events (DMs, comments, story replies).</li>
            <li>To generate AI-powered reply messages based on your configured rules.</li>
            <li>To send automated replies via the Instagram Graph API on your behalf.</li>
            <li>To prevent duplicate messages and spam through deduplication.</li>
            <li>To display your posts and rule configurations in the management dashboard.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">4. Data Storage & Security</h2>
          <p>
            Your data is stored in a PostgreSQL database. Access tokens and sensitive credentials are stored as
            environment variables and are never hardcoded or committed to source code. All webhook payloads are
            verified using HMAC SHA-256 signature verification before processing. We use parameterized database
            queries to prevent SQL injection.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">5. Third-Party Services</h2>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong className="text-white">Meta/Instagram Graph API:</strong> Used to receive webhooks, fetch posts, and send replies.</li>
            <li><strong className="text-white">AI Language Models:</strong> Incoming messages may be processed by AI models (Claude or Gemini) running locally via CLI to generate replies. Messages are processed locally and not sent to third-party API endpoints.</li>
            <li><strong className="text-white">Telegram Bot API:</strong> Optionally used to provide a configuration interface via Telegram.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">6. Data Retention</h2>
          <p>
            Conversation history and event logs are retained for the operational period of the bot. You may request
            deletion of your data at any time by contacting us or by removing the application and its associated database.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">7. Your Rights</h2>
          <p>You have the right to:</p>
          <ul className="list-disc list-inside space-y-2 ml-2 mt-2">
            <li>Access the data we store about your account.</li>
            <li>Modify or delete your reply rules at any time via the dashboard or Telegram bot.</li>
            <li>Revoke the Instagram access token to immediately stop all automated processing.</li>
            <li>Request complete deletion of all stored data.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">8. Changes to This Policy</h2>
          <p>
            We may update this Privacy Policy from time to time. Changes will be reflected by updating the
            "Last updated" date at the top of this page.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">9. Contact</h2>
          <p>
            If you have questions about this Privacy Policy or your data, please reach out via the
            repository's issue tracker or contact the account administrator directly.
          </p>
        </section>
      </div>
    </div>
  );
}
