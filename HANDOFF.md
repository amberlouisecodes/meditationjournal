# Meditation Journal: set up your own copy

This guide gets you your own private copy of the Meditation Journal app on your iPhone.
Your copy has its own accounts and its own data. Nothing is shared with the person who sent you this.

Plan on about 45 minutes. You only click through websites. No coding and no Terminal.

## What the app does

- Plays a meditation track you choose from the iPhone Files app, inside a calm full-screen dial.
- Logs every session, then asks you to rate it with 1 to 5 stars and write a note.
- Shows your streak and your minutes by day, week, month and year.
- Has a pull-up sheet with two tabs:
  - **Rehearse:** your intention, your old self (thoughts, habits, emotions) and your new self (beliefs, behaviour, feelings).
  - **Abundance:** your purpose, three goals, your morning intention, a to-do list, and three daily choices and actions.
- An AI review button reads your journal and gives you an honest read on how your practice is going.
- Up to two people can each have their own email login.

## What it costs

| Service | What it does | Cost |
| --- | --- | --- |
| GitHub | Holds your copy of the code | Free |
| Supabase | Logins and your saved data | Free plan is plenty |
| Netlify | Puts the app on the web | Free plan is plenty |
| Anthropic | Powers the AI review button | Pay as you go, a few cents per review |

You need a free account on each of the four. Sign up for them now in separate browser tabs. Using "Sign in with GitHub" on Netlify makes step 6 easier.

---

## Step 1. Copy the code

1. Sign in to GitHub.
2. Go to **https://github.com/jaygiraud-dev/meditationjournal**
3. Click **Fork** near the top right, then **Create fork**.

You now have your own copy at `github.com/YOUR-NAME/meditationjournal`. You'll use it in step 6.

Amber's copy is already made: **https://github.com/amberlouisecodes/meditationjournal**. Steps 3 and 4 below use files from it, because it has the guided reflection changes.

## Step 2. Create your Supabase project

1. In Supabase, click **New project**.
2. Give it a name, such as `meditation-journal`.
3. Make up a database password and save it somewhere. You won't need it again for this guide.
4. Pick the region closest to you and click **Create new project**. Wait a minute or two while it sets up.

## Step 3. Create the database tables

1. Open this file in a new tab and copy everything in it:
   **https://github.com/amberlouisecodes/meditationjournal/blob/HEAD/supabase/schema.sql**
   The copy button is the two-squares icon at the top right of the file.
2. In Supabase, click **SQL Editor** in the left sidebar.
3. Paste what you copied and click **Run**. It should say **Success**.
4. To check, click **Table Editor** in the sidebar. You should see three tables: `sessions`, `scripts` and `ai_reviews`.

## Step 4. Turn on the AI review

First get an Anthropic API key:

1. Go to **https://console.anthropic.com** and sign in.
2. Under **Billing**, add a small amount of credit. Five dollars lasts a long time.
3. Click **API Keys**, then **Create Key**. Name it `meditation-journal`.
4. Copy the key, which starts with `sk-ant-`. It is only shown once.

Then give that key to Supabase:

1. In Supabase, click **Edge Functions** in the left sidebar. The icon looks like a lightning bolt.
2. Open **Secrets**. Add one with the name `ANTHROPIC_API_KEY` and paste your key as the value. The name must be exactly that, in capitals. Save.

Then add the review function:

1. Open this file in a new tab and copy everything in it:
   **https://github.com/amberlouisecodes/meditationjournal/blob/HEAD/supabase/functions/ai-review/index.ts**
2. Back in **Edge Functions**, click **Deploy a new function** and choose **Via Editor**.
3. Name the function exactly `ai-review`.
4. Delete the sample code in the editor, paste what you copied, and click **Deploy**.
5. Open the function's settings and make sure **Verify JWT** is turned on.

## Step 5. Copy two values from Supabase

You need two values for step 6. Keep them in a note for now.

1. **Project URL.** In Supabase, click the **Connect** button at the top of the page. You can also find it under **Project Settings**, then **Data API**. It looks like `https://abcdefghijk.supabase.co`.
   It must end at `.supabase.co`. Delete anything after that, such as `/rest/v1/`.
2. **Publishable key.** Go to **Project Settings**, then **API Keys**. Copy the **Publishable key**, which starts with `sb_publishable_`.
   Do not use the **Secret key** on the same page. The publishable key is meant to be public. The secret key is not.

## Step 6. Put the app online with Netlify

1. In Netlify, click **Add new project** (it may say **Add new site**), then **Import an existing project**.
2. Choose **GitHub**, approve access if asked, and pick your `meditationjournal` fork.
3. Leave the branch and build settings as they are. They fill in on their own.
4. Find **Add environment variables** on the same page. Add these two:

   | Key | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Your Project URL from step 5 |
   | `VITE_SUPABASE_ANON_KEY` | Your publishable key from step 5 |

   Type the keys exactly as shown. Paste the values with no quotes and no spaces.
5. Click **Deploy**. Wait about a minute until it says **Published**.
6. Optional: under **Project configuration**, then **Change project name**, give it a nicer address, such as `ourjournal`. Your app's address becomes `https://ourjournal.netlify.app`.

Write down your app's address. You need it in the next step.

## Step 7. Tell Supabase where your app lives

Without this step, the confirmation email sends people to a broken page.

1. In Supabase, go to **Authentication**, then **URL Configuration**.
2. Set **Site URL** to your Netlify address, for example `https://ourjournal.netlify.app`.
3. Under **Redirect URLs**, add the same address. Save.

## Step 8. Put it on your iPhone

1. Open your Netlify address in **Safari** on your iPhone.
2. Tap **New here? Create an account** and sign up with your email and a password.
3. Open the confirmation email and tap the link. Then go back to the app and sign in.
4. Tap the **Share** button, then **Add to Home Screen**. From now on, open it from that icon.
5. Tap **Choose from Files** to pick your meditation audio.

If a second person will use your copy, they repeat 1 to 4 on their own phone with their own email.

## Step 9. Lock it so nobody else can sign up

Do this once both of you have accounts.

1. In Supabase, go to **Authentication**, then **Sign In / Providers**.
2. Turn off **Allow new users to sign up**. Save.

You're done.

---

## If something goes wrong

| What you see | What to do |
| --- | --- |
| A **Setup needed** box on the sign-in screen | The two Netlify values from step 6 are missing or wrong. In Netlify, go to **Project configuration**, then **Environment variables**, and fix them. Then go to **Deploys**, then **Trigger deploy**, then **Deploy project**. The box names which value is wrong. |
| **Invalid path specified in request URL** when signing up | Your `VITE_SUPABASE_URL` has extra text after `.supabase.co`. Remove it, then trigger a new deploy as above. |
| The confirmation email opens **localhost** or a page that can't be reached | Do step 7. The account is already confirmed, so just open your app and sign in. |
| You tap **Sign up** twice and it says to wait 59 seconds | Supabase limits repeat emails. Check your inbox, the first email is on its way. |
| The AI review says something went wrong | In Supabase, check that the secret is named exactly `ANTHROPIC_API_KEY` and the function is named exactly `ai-review`. The function's **Logs** tab shows the reason. Also check your Anthropic account has credit. |
| The app looks out of date after an update | Close the app fully, swipe it away, and reopen it. |

## Getting future updates

When the original app gets new features, your fork can pick them up:

1. Go to your fork on GitHub.
2. Click **Sync fork**, then **Update branch**.
   This copy has its own changes (guided reflections, process card, share and export). If GitHub says there are conflicts, stop and ask Claude rather than discarding your changes.
3. Netlify notices the change and redeploys by itself within a couple of minutes.

Your saved sessions and writing are not affected by updates.
