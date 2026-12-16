# Root ↔ Telegram Bridge: setup guide

The **Root ↔ Telegram Bridge** bot connects Root channels with Telegram groups, channels and forum topics. Messages, replies, edits, reactions, photos and files sync both ways.

This guide is for community admins. Setup takes about 10 minutes. Photos and files from Telegram need one optional extra step ([Media links](#optional-media-links-from-telegram)).

## 1. Create a Telegram bot for your community

Each community needs **its own** Telegram bot. Telegram lets only one bridge use a bot at a time.

1. In Telegram, open [@BotFather](https://t.me/BotFather) and send `/newbot`. Pick a name and a username.
2. BotFather replies with a **token** like `123456789:AAH…`. Keep it private: anyone with it can control the bot.
3. Send `/setprivacy` to BotFather, choose your bot, then **Disable**. Otherwise the bot can't see ordinary group messages.

## 2. Install the bot in Root

1. Install **Root ↔ Telegram Bridge** from the Root App Store.
2. Open the bot's settings in your community:
   - **Bridge admins:** the roles or members allowed to link and unlink channels.
   - **Telegram bot token:** paste the token from step 1.

Anyone in your community who can manage apps can see these settings.

## 3. Add the bot to Telegram

Add your bot to the Telegram group or channel.
- **Channels and forum topics:** make the bot an **admin**.
- **Groups:** a member is enough, but make it an admin if you want Telegram reactions to show in Root. Telegram only tells admin bots about reactions.

## 4. Link a channel

1. In the Root channel, type `!bridge link`. The bot replies with a command like `/link ABC123`. The code works for 10 minutes.
2. Post that command in the Telegram group. In a forum, post it **inside the topic** you want to link.

Done. Messages now sync both ways.

## Commands

In Root (bridge admins, except `status` and `help`):

| Command | What it does |
|---|---|
| `!bridge link` | Get a code to link this channel |
| `!bridge unlink` | Stop syncing this channel |
| `!bridge status` | Show what this channel is linked to |
| `!bridge diag` | Show connection and media diagnostics |
| `!bridge help` | List the commands |

In Telegram (chat admins):

| Command | What it does |
|---|---|
| `/link CODE` | Link this chat or topic using a code from Root |
| `/unlink` | Stop syncing this chat or topic |
| `/bridge` | Show what this chat or topic is linked to |

## Optional: media links from Telegram

Photos and files posted **in Root** reach Telegram with no extra setup.

Photos and files posted **in Telegram** need a small helper, because Root doesn't let bots upload files. The bot posts them in Root as links instead. The links point to a tiny **Cloudflare Worker** you run on your own free Cloudflare account, which fetches each file from Telegram when someone opens it. It stores nothing. Without it, Telegram files show in Root as placeholders like `[photo]`.

You need a free [Cloudflare account](https://dash.cloudflare.com/sign-up). Cloudflare's free plan allows 100,000 requests a day, which is plenty for most communities.

First, make a **link secret**: any random string of at least 32 characters. A password manager's generator works well.

### Option A: Deploy button (needs a GitHub or GitLab account)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/allout1986/root-telegram-bridge-guide/tree/main/media-worker)

1. Click the button and sign in to Cloudflare and GitHub (or GitLab). Cloudflare copies this Worker into your account.
2. When asked, enter:
   - `TELEGRAM_BOT_TOKEN`: the **same** token you entered in the bot's settings.
   - `LINK_SECRET`: your link secret.
3. Deploy. Cloudflare shows the Worker's address, like `https://root-bridge-media.<your-name>.workers.dev`.

### Option B: Cloudflare dashboard (no GitHub needed)

1. In the [Cloudflare dashboard](https://dash.cloudflare.com), go to **Workers & Pages → Create → Start with Hello World**, name it (for example `root-bridge-media`) and **Deploy**.
2. Choose **Edit code**, replace everything with the contents of [`media-worker/worker.mjs`](media-worker/worker.mjs), then **Deploy**.
3. Go to the Worker's **Settings → Variables and Secrets** and add two variables of type **Secret**:
   - `TELEGRAM_BOT_TOKEN`: the **same** token you entered in the bot's settings.
   - `LINK_SECRET`: your link secret.
4. Copy the Worker's address from its overview page, like `https://root-bridge-media.<your-name>.workers.dev`.

### Then, in Root

In the bot's settings, under **Media links**:
- **Media link host URL:** the Worker's address.
- **Media link secret:** your link secret.

Check it with `!bridge diag`. It should say Telegram→Root file links are on.

If you change your Telegram bot token, update the Worker's `TELEGRAM_BOT_TOKEN` too.

## Good to know

- Deleting a message in Root deletes it in Telegram. Telegram doesn't tell bots about deletions, so deleting in Telegram doesn't remove the Root copy.
- Telegram lets bots fetch files up to 20 MB. Bigger files stay placeholders.
- Replies, edits and reactions are matched for 30 days. Older messages aren't linked anymore.
- Telegram's animated stickers can't be shown outside Telegram.

## Privacy

See the [privacy policy](https://github.com/allout1986/root-telegram-bridge-privacy).

## Help

Contact [ebazarr@greybuys.com](mailto:ebazarr@greybuys.com).
