# Contact / Inbox

The public form and verification page use the existing public project configuration.
An inquiry is saved before any email request. The owner gets a plain-text notification marked unverified,
and the visitor gets a one-use confirmation link valid for 24 hours. Confirmation sends the current
thank-you template. A pending recipient change leaves the old destination in place until confirmed.

## Enable email

1. Verify a sending domain you control in [Resend](https://resend.com/domains). Use a dedicated sending-only API key. Disable link tracking for verification links.
2. In [Supabase Edge Function secrets](https://supabase.com/dashboard/project/apsneuyppuzneipnyhro/functions/secrets), set RESEND_API_KEY and CONTACT_FROM (e.g. Abhigyan Neog <contact@your-verified-domain.example>). These are separate from Supabase Auth SMTP. Never put them in admin/config.js.
3. In [Resend Webhooks](https://resend.com/webhooks), add
   https://apsneuyppuzneipnyhro.supabase.co/functions/v1/contact?events
   for email.delivered, email.failed, email.bounced, email.suppressed and email.complained.
   Store its signing secret as RESEND_WEBHOOK_SECRET in the same Supabase secrets panel.
   Use a dedicated Resend account or isolate events to this application. Unknown IDs return 503 to allow retry if a webhook arrives before its API response.
4. Check the deployed /portfolio/verify/ page. Submit one test inquiry from a mailbox you control.
   Check Contact / Inbox for one unread entry, check the owner notification, confirm the visitor link,
   then refresh the inbox and check for one acknowledgement. A second confirmation must be rejected.
   To test changing recipients, use a second mailbox you control, confirm it, then repeat with the original address.

## Operations

The unread count polls every 30 seconds while the studio is visible. Search / refresh updates the list and delivery states.
Accepted means the provider accepted a request. Only signed webhook events report delivery or subsequent failure.
Unknown or pending after an interruption requires checking Resend logs. Failed or unconfigured attempts are not automatically replayed.
The inbox remains available even if email fails. Keep private data out of published CMS content.

Each submission costs up to three emails. Per rolling hour: 3 submissions per email, 6 per hashed source and 40 overall.
Duplicate email/body pairs are blocked for five minutes. Monitor quota and spam. Inquiries remain private until removed in Supabase.
Review retention periodically. The database blocks direct visitor access and requires the existing verified owner session for editing.

## Development

For a fresh project only, complete admin/setup.sql and owner verification first. Apply the contact migration once.
Deploy the contact function from the repository root with the Supabase CLI using the included config.
The function handles public submissions, token verification, signed webhooks and owner-authorized changes separately.
Update verifyURL in handler.js before deploying to a different domain or path.
Run node tests/contact.mjs with Node 22+ for mocked transport tests. tests/contact.sql is a rollback-only
integration test for a configured test database with a verified owner. Never commit environment files or live test messages.
