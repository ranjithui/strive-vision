# Website enquiries → Google Sheet (free)

The tour guide on the home page asks visitors about their project and sends each
enquiry here. Each one becomes a row in a Google Sheet, and you can get an email for every new enquiry too.
It runs on your own Google account with Google Apps Script. There's no server and no cost.

Until this is set up, the guide still works: visitors finish by sending the
enquiry on WhatsApp (or email) with everything already filled in.

## Setup (about 5 minutes)

1. Sign in to the Google account that should own the enquiries, and create a new
   Google Sheet at <https://sheets.new>. Name it, for example, *Strive Vision enquiries*.
2. In the sheet, open **Extensions → Apps Script**.
3. Delete what is in the editor, paste the whole of [`enquiries.gs`](enquiries.gs), and click **Save**.
4. Optional: to get an email for each enquiry, set `NOTIFY_EMAIL` near the top,
   for example `const NOTIFY_EMAIL = 'hello@strivevision.com';`, and save again.
5. Click **Deploy → New deployment**. Click the gear next to *Select type* and choose **Web app**. Then set:
   - *Description*: `Website enquiries`
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**. The website's visitors aren't signed in to Google, so this has to be Anyone.
     They can only add an enquiry. They can't see the sheet.
6. Click **Deploy**, then **Authorize access** and allow it. Google may warn that
   the app isn't verified, because it's your own script. Choose *Advanced → Go to … (unsafe)* to continue.
7. Copy the **Web app URL**. It ends in `/exec`.
8. In the website code, open `js/tour-script.js`, find `ENQUIRY`, and paste the URL:

   ```js
   export const ENQUIRY = {
     endpoint: 'https://script.google.com/macros/s/XXXXXXXX/exec',
   ```

9. Publish the site and send a test enquiry through the guide. A row should appear on the
   *Enquiries* tab within a few seconds.

To check the web app is live, open the `/exec` URL in a browser. It should show
`{"ok":true,"service":"Strive Vision enquiries"}`.

## Changing the script later

After you edit the script, go to **Deploy → Manage deployments**, click the pencil, choose
**Version: New version** and click **Deploy**. The URL stays the same.

## What gets saved

| Column   | From the guide's question                 |
|----------|-------------------------------------------|
| Received | Date and time it arrived                  |
| Name     | "What's your name?"                       |
| Phone    | "Best number to reach you?"               |
| Email    | "And your email?" (optional)              |
| Services | "What can we help you with?"              |
| Start    | "When would you like to start?"           |
| Details  | "Anything else we should know?" (optional)|
| Source   | `Guided tour`                             |
| Page     | The page it was sent from                 |

## Limits and safeguards

- Google's free quotas easily cover a business website, and email notifications
  allow about 100 a day on a free account.
- The script accepts at most 60 enquiries an hour (`MAX_PER_HOUR`) and ignores
  obvious bot submissions. Text that would run as a spreadsheet formula is stored as plain text.
- Visitors tick a consent box before sending. Only the details they type are stored.
