# Portfolio studio

GitHub Pages serves the public site and the editor at `/portfolio/admin/`. Supabase handles email authentication, PostgreSQL revisions and private file storage. A fresh checkout displays the original site and disables the editor until connected. Use a dedicated Supabase project. No server process is needed on your laptop after deployment.

## Connect once

1. Create a project in [Supabase](https://supabase.com/dashboard/projects). Keep the database password in a password manager. Leave the Data API enabled with the public schema exposed. Never expose the portfolio_private schema. Do not add permissive Storage policies.
2. In Authentication, disable new user signups and anonymous sign-ins. Enable email/password, email confirmation and secure email change. Set a minimum password length of 12 or higher. Leave other sign-in providers off. Use a unique password and protect the mailbox and Supabase account with MFA.
3. In SQL Editor, run all of [setup.sql](setup.sql) once as the project owner. It creates empty, private tables, three RPCs and an immutable private bucket. No one can edit yet.
4. In [config.js](config.js), put the project URL from Connect in `url` (https://PROJECT_REF.supabase.co with no trailing slash) and the **publishable** key from Settings → API Keys in `key` (starts with sb_publishable_). Both are public. Never paste a secret, service role key, database password, access token, email or user ID into the files.
5. For local testing run `python -m http.server 8000 --bind 127.0.0.1` in the repository root. Visit [the local editor](http://127.0.0.1:8000/admin/). For production, include the public config in the one-time code release to the GitHub Pages source branch. Confirm that [the deployed editor](https://abhigyanneog.github.io/portfolio/admin/) shows Sign in before sending an invite. Deploying from a feature branch requires merging it into the Pages source or selecting it in Settings → Pages. Only run trusted code on this GitHub Pages origin, including sibling repositories.
6. Set Authentication → URL Configuration → Site URL to `https://abhigyanneog.github.io/portfolio/admin/`. For local setup use `http://127.0.0.1:8000/admin/` and open the email on that same computer. Use the corresponding exact URL in both templates below. Switch all three URLs back to production after local setup.
7. Under Authentication → Emails, configure custom SMTP with a verified sender and disable link tracking. The built-in sender is restricted to team addresses and has a low rate limit. Check your rate limits before testing recovery.
8. Replace the body of the **Invite user** email with

   ```html
   <a href="https://abhigyanneog.github.io/portfolio/admin/#type=invite&amp;token_hash={{ .TokenHash }}">Choose my password</a>
   ```

   Replace the **Reset password** email body with

   ```html
   <a href="https://abhigyanneog.github.io/portfolio/admin/#type=recovery&amp;token_hash={{ .TokenHash }}">Reset my password</a>
   ```

   Keep the trailing slash before the hash. These single-use links are verified only when a password is submitted. Do not paste them into chat or an issue.

## Enroll the only owner

1. In Authentication → Users choose Add user → Send invitation. Enter your intended reset email. Do not auto-confirm a user or enter a password for them.
2. **Before opening the invitation**, run the following in the private SQL Editor. Substitute the actual invited address only there. Confirm that one row returns true. If no row returns, check the address and invitation. A second owner insert is rejected.

   ```sql
   insert into portfolio_private.owner (uid,email)
   select id,lower(email) from auth.users
   where lower(email)=lower('YOUR_INVITED_EMAIL') and invited_at is not null
   returning singleton;
   ```

3. Open the invitation in your mailbox, verify the address bar, enter your own password twice and select **Set password**. Sign in with that same address and password. Confirm this SQL returns one true row.

   ```sql
   select u.email_confirmed_at is not null and lower(u.email)=o.email as verified
   from portfolio_private.owner o join auth.users u on u.id=o.uid;
   ```

4. To reset, sign out, enter the registered email and select **Forgot password?**. Open the latest reset link in that inbox and set a new password. If a link expires or the password is rejected after verification, request a fresh link. Changing the public contact address does not change the owner. Do not change the Auth email without updating the private owner record or access will be denied.

## Publishing and recovery

- On first sign-in the editor imports the bundled HTML and data files as a private revision. Existing assets remain in GitHub Pages by reference. Check the sections and Preview, then Publish once. Use a dedicated test project for experiments if the production site already uses these settings.
- Save draft before closing the tab. Sign-in tokens live in memory, so a reload requires signing in again. The editor loads the latest saved revision. Another tab saving first triggers a conflict. Copy unsaved text before reloading.
- Open an item to edit, move, hide or delete it. The first four visible credentials appear on the homepage. The original unchanged Azure record is featured separately on the credentials page while first. Edited case study bodies use plain text. Untouched originals keep their formatted tables. A cover or video overrides a project's interactive preview. Clear those fields to restore it. Use HTTPS URLs or file pickers. The animation is fixed.
- Preview shows unsaved visible items. Use Certificates → Preview for the full gallery. Publish replaces the public snapshot atomically. Visitors get it on their next page load without Git. History → Restore loads a previous version into the editor. Review and publish it to undo a mistake. History lists the latest 50 saves. Older revisions remain in PostgreSQL.
- If Supabase is unreachable, the site uses the bundled public content. Hiding a previously public item cannot remove it from Git history, the fallback, caches or previously issued links. Never put secrets in portfolio content. Use sign out on shared devices and close previews.
- The app caps each collection at 300 items, each revision at 1.5 MB and uploads at 50 MB each, subject to lower project limits. PNG, JPEG, WebP, GIF, AVIF, MP4, WebM, MP3 and PDF are allowed. Compress large videos or link externally. Uploads receive unique names. Replaced and abandoned files still count toward storage and revisions consume database space. Back up both before cleanup. File links requested by the app last one hour, so reload long-open pages if necessary. Monitor Storage, egress, database usage and project inactivity limits in Supabase.
- For a production check, open a private browser without signing in. Confirm draft-only changes stay private, then publish a small change, open its file and restore the previous revision. Verify the public dashboard URL requires sign-in. Test both email templates with your actual sender.

[Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates) · [SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [API keys](https://supabase.com/docs/guides/api/api-keys) · [Storage policies](https://supabase.com/docs/guides/storage/security/access-control)
