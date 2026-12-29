# Contact / Inbox

The public form and verification page use the existing public project configuration.
An inquiry is saved before any email request. The owner gets a plain-text notification marked unverified,
and the visitor gets a one-use confirmation link valid for 24 hours. Confirmation sends the current
thank-you template. A pending recipient change leaves the old destination in place until confirmed.

## Enable email

1. Choose a Gmail sender you control. A dedicated portfolio mailbox is preferable because an app password grants account access.
   Enable [2-Step Verification](https://myaccount.google.com/signinoptions/two-step-verification) and create a
   [Google app password](https://myaccount.google.com/apppasswords) named Portfolio Contact.
   Some managed accounts and Advanced Protection accounts do not allow app passwords.
2. Save these two values in [Supabase Edge Function secrets](https://supabase.com/dashboard/project/apsneuyppuzneipnyhro/functions/secrets).
   Use GMAIL_USER for the full Gmail address and GMAIL_APP_PASSWORD for the generated app password.
   Never use your normal password, commit the values or put them in admin/config.js.
   If you change your Google account password, generate a new app password and replace the secret.
3. No custom domain or webhook is needed. Supabase Auth SMTP and the inbox recipient are separate settings.
   The function connects to smtp.gmail.com using implicit TLS on port 465.
   If you configured a Resend webhook for this function, remove it. Its endpoint now returns HTTP 410.
4. Check the deployed /portfolio/verify/ page. Submit one test inquiry from a mailbox you control.
   Check Contact / Inbox for one unread entry, check the owner notification, confirm the visitor link,
   then refresh the inbox and check for one acknowledgement. A second confirmation must be rejected.
   To test changing recipients, use a second mailbox you control, confirm it, then repeat with the original address.

## Operations

The unread count polls every 30 seconds while the studio is visible. Search / refresh updates the list and delivery states.
Accepted means Gmail accepted the message for processing. Check the sending mailbox for later bounces.
Authentication failed means you should check the two secrets. Unconfigured means the sender or app password is missing or invalid.
For unknown or pending messages, check Gmail Sent before following up. Failed attempts are not replayed automatically.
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
