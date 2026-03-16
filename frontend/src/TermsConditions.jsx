import React from 'react';

export default function TermsConditions() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Terms & Conditions</h1>
        <p className="text-gray-500 mt-2 text-sm">Last updated: March 16, 2026</p>
      </div>

      <div className="bg-gray-900 rounded-xl border border-gray-800 p-8 space-y-8 text-gray-300 text-sm leading-relaxed">
        <section>
          <h2 className="text-lg font-semibold text-white mb-3">1. Acceptance of Terms</h2>
          <p>
            By accessing and using IG Bot ("the Service"), you agree to be bound by these Terms and Conditions.
            If you do not agree with any part of these terms, you must not use the Service.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">2. Description of Service</h2>
          <p>
            IG Bot is an Instagram automation tool that provides AI-powered automatic replies to comments and
            direct messages on your Instagram account. The Service operates by receiving webhook events from
            Instagram, processing them through configurable rules and AI models, and sending replies via the
            Instagram Graph API.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">3. User Responsibilities</h2>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>You are responsible for all content generated and sent by the bot on your behalf.</li>
            <li>You must ensure your use of the Service complies with Instagram's Terms of Use, Community Guidelines, and Platform Policy.</li>
            <li>You are responsible for configuring appropriate reply rules and monitoring the bot's behavior.</li>
            <li>You must not use the Service for spamming, harassment, or any unlawful purpose.</li>
            <li>You are responsible for keeping your access tokens and credentials secure.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">4. AI-Generated Content</h2>
          <p>
            The Service may use AI language models to generate reply messages. While we strive for appropriate
            and helpful responses, AI-generated content may occasionally be inaccurate, inappropriate, or
            unexpected. You acknowledge that:
          </p>
          <ul className="list-disc list-inside space-y-2 ml-2 mt-2">
            <li>AI responses are generated automatically and may not always be perfect.</li>
            <li>You are ultimately responsible for all messages sent from your account.</li>
            <li>You should regularly review and adjust your reply rules and prompts.</li>
            <li>The Service provides a confidence score for each AI reply, but this is an estimate only.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">5. Instagram Platform Compliance</h2>
          <p>
            The Service uses official Instagram/Meta APIs and follows Meta's platform policies. However:
          </p>
          <ul className="list-disc list-inside space-y-2 ml-2 mt-2">
            <li>Meta may change their API, policies, or rate limits at any time, which may affect the Service.</li>
            <li>We are not affiliated with, endorsed by, or sponsored by Meta/Instagram.</li>
            <li>Your Instagram account must be a Business or Creator account to use the Service.</li>
            <li>Any actions taken by Meta against your account due to automated activity are your responsibility.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">6. Rate Limits & Anti-Spam</h2>
          <p>
            The Service includes built-in anti-spam protections including event deduplication and rate limiting.
            However, you should configure your rules responsibly to avoid excessive automated messaging that
            could violate Instagram's policies.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">7. Service Availability</h2>
          <p>
            The Service is provided "as is" without warranty of any kind. We do not guarantee uninterrupted
            or error-free operation. The Service may be unavailable due to maintenance, updates, or
            circumstances beyond our control.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">8. Limitation of Liability</h2>
          <p>
            To the maximum extent permitted by law, we shall not be liable for any indirect, incidental,
            special, consequential, or punitive damages, including but not limited to loss of profits,
            data, or business opportunities, arising from your use of the Service.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">9. Termination</h2>
          <p>
            You may stop using the Service at any time by revoking the Instagram access token and removing
            the application. We reserve the right to suspend or terminate access to the Service at our
            discretion, with or without notice.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">10. Changes to Terms</h2>
          <p>
            We reserve the right to modify these Terms at any time. Continued use of the Service after
            changes constitutes acceptance of the modified terms.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">11. Contact</h2>
          <p>
            For questions about these Terms, please reach out via the repository's issue tracker or
            contact the account administrator directly.
          </p>
        </section>
      </div>
    </div>
  );
}
