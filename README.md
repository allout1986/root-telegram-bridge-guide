# eBazarr App: bridging guide

**eBazarr App** helps you run a Root community: moderation, tickets, games, and a bridge to other platforms. This guide is about the bridge. It connects Root channels with Telegram groups, channels and forum topics, and with Discord channels and threads. Messages, replies, edits, reactions, photos and files sync between every chat you link. One conversation can live in Root, Telegram and Discord at the same time, or in any two of them.

**The app has these steps too.** Open its channel in Root and choose **Linked chats**. That page also shows whether everything is connected, and what to fix if it isn't. eBazarr App replaces BridgerBot.

This guide is for community admins. Telegram and Discord are each optional: set up the one you use, or both. Photos and files from Telegram need one optional extra step to show in Root ([Media links](#optional-media-links-from-telegram)).

If something doesn't work as described here, see [Help](#help).

## 1. Create a Telegram bot for your community

Skip this step if you only bridge Discord.

Each community needs **its own** Telegram bot. Telegram lets only one bridge use a bot at a time.

1. In Telegram, open [@BotFather](https://t.me/BotFather) and send `/newbot`. Pick a name and a username.
2. BotFather replies with a **token** like `123456789:AAH…`. Keep it private: anyone with it can control the bot.
3. Send `/setprivacy` to BotFather, choose your bot, then **Disable**. Otherwise the bot can't see ordinary group messages.

## 2. Create a Discord bot for your community

Skip this step if you only bridge Telegram.

Each community needs **its own** Discord bot.

1. In the [Discord Developer Portal](https://discord.com/developers/applications), choose **New Application** and give it a name.
2. Open **Bot**. Under **Privileged Gateway Intents**, turn on **Message Content Intent** and save. Without it Discord refuses the bot's connection.
3. Still under **Bot**, choose **Reset Token** and copy the **token**. Keep it private: anyone with it can control the bot.
4. Open **Installation** (or **OAuth2 → URL Generator**), tick the `bot` scope and these permissions: **View Channels**, **Send Messages**, **Send Messages in Threads**, **Embed Links**, **Attach Files**, **Add Reactions**, **Read Message History**.
5. Open the link Discord gives you and add the bot to your server. Or do step 3 of this guide first: the app's **Linked chats** page then has a link with the right permissions (**Set up Discord**, step 4), so you can skip step 4 here.

The bot must be able to see each channel you link. For a private channel or private thread, add the bot (or a role it has) to it.

## 3. Install the app in Root

1. Install **eBazarr App** from the Root App Store.
2. Open the app's settings in your community:
   - **Bridge admins:** the roles or members allowed to link and unlink channels.
   - **Telegram bot token:** paste the token from step 1, if you use Telegram.
   - **Discord bot token:** paste the token from step 2, if you use Discord.
3. In the app's **Channel assignment**, tick each Root channel you want to bridge. The bot can't see a channel it isn't assigned to.

Anyone in your community who can manage apps can see these settings.

## 4. Add the bot to Telegram

Add your Telegram bot to the group or channel.
- **Channels and forum topics:** make the bot an **admin**.
- **Groups:** a member is enough, but make it an admin if you want Telegram reactions to show elsewhere. Telegram only tells admin bots about reactions.

## 5. Link your chats

**In the app:** on the **Linked chats** page, choose **Link a channel** and your Root channel. Then choose a Discord channel from the list, or open Telegram and choose the group there. The list has the Discord channels that everyone on your server can read. For a private channel, a thread, a Telegram channel or a topic, choose **A command** and post it there.

**With commands:** ask for a code in one chat, post it in the other.

1. In one chat, ask for a code: `!bridge link` in Root or Discord, `/link` in Telegram. The bot replies with a ready-made command for each other platform you use, each with its own code.
2. In the other chat, post the command given for its platform, such as `!bridge link ABC123` in Root or Discord, or `/link@your_bot ABC123` in Telegram.

Each code links one chat and works once, for 10 minutes.

Done. Messages now sync between the two.

**To have the same conversation in all three places**, use both codes. For example: type `!bridge link` in the Root channel, then post the Telegram command in Telegram and the Discord command in Discord.

- In a Telegram forum, post the command **inside the topic** you want to link.
- In Discord, post it **inside a thread or forum post** to link just that thread.
- A chat that is already linked somewhere else must be unlinked before it can join a different group of chats.

Who can link: in Root, your bridge admins; in Telegram, chat admins; in Discord, the server owner and members with Administrator, Manage Server or Manage Channels.

## Commands

In Root (bridge admins, except `status` and `help`):

| Command | What it does |
|---|---|
| `!bridge link` | Get a code for each other platform you use |
| `!bridge link CODE` | Link this channel using a code from the other chat |
| `!bridge unlink` | Stop syncing this channel |
| `!bridge status` | Show what this channel is linked to |
| `!bridge diag` | Show connection and media diagnostics |
| `!bridge help` | List the commands |

In Telegram (chat admins):

| Command | What it does |
|---|---|
| `/link` | Get a code for each other platform you use |
| `/link CODE` | Link this chat or topic using a code from the other chat |
| `/unlink` | Stop syncing this chat or topic |
| `/bridge` | Show what this chat or topic is linked to |

In Discord (server owner, or members with Administrator, Manage Server or Manage Channels; `status` and `help` are open to everyone):

| Command | What it does |
|---|---|
| `!bridge link` | Get a code for each other platform you use |
| `!bridge link CODE` | Link this channel or thread using a code from the other chat |
| `!bridge unlink` | Stop syncing this channel or thread |
| `!bridge status` | Show what this channel or thread is linked to |
| `!bridge help` | List the commands |

These commands unlink only the chat you run them in. The others keep syncing with each other. In the app, you can unlink one chat or all of them.

## Optional: media links from Telegram

Photos and files posted **in Root** reach Telegram and Discord with no extra setup. Files posted **in Telegram** reach Discord, and files posted **in Discord** reach Telegram, with no extra setup either.

Photos and files posted **in Telegram** need a small helper to show **in Root**, because Root doesn't let bots upload files. The bot posts them in Root as links instead. The links point to a tiny **Cloudflare Worker** you run on your own free Cloudflare account, which fetches each file from Telegram when someone opens it. It stores nothing. Without it, Telegram files show in Root as placeholders like `[photo]`.

You need a free [Cloudflare account](https://dash.cloudflare.com/sign-up). Cloudflare's free plan allows 100,000 requests a day, which is plenty for most communities.

First, make a **link secret**: any random string of at least 32 characters. The app's **Linked chats** page has a new one to copy, under **Show files from Telegram in Root**. A password manager's generator works well too.

### Option A: Deploy button (needs a GitHub or GitLab account)

The button deploys from a Git repository **in your own account**. It creates that repository for you (a copy of just the Worker), connects it to Cloudflare, and redeploys whenever the repository changes. You need a free [GitHub](https://github.com/signup) or GitLab account; if you'd rather not have one, use Option B.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/allout1986/root-telegram-bridge-guide/tree/main/media-worker)

1. Click the button and sign in to Cloudflare.
2. Connect your GitHub (or GitLab) account when asked, and pick a name for the new repository. Private is fine.
3. When asked, enter:
   - `TELEGRAM_BOT_TOKEN`: the **same** token you entered in the app's settings.
   - `LINK_SECRET`: your link secret.
4. Deploy. Cloudflare shows the Worker's address, like `https://root-bridge-media.<your-name>.workers.dev`.

**Connecting a repository yourself** (Workers & Pages → Create → Import a repository) also works, but the Worker lives in a subfolder. In the build settings set:
- **Root directory / Path:** `media-worker` (leave it at `/` and the build runs on the wrong folder and fails)
- **Build command:** leave empty
- **Deploy command:** `npx wrangler deploy`
- **Worker name:** `root-bridge-media`, matching `name` in `wrangler.toml` (or edit that file to match)

Then add the two secrets under the Worker's **Settings → Variables and Secrets**, as in Option B step 3.

### Option B: Cloudflare dashboard (no GitHub needed)

1. In the [Cloudflare dashboard](https://dash.cloudflare.com), go to **Workers & Pages → Create → Start with Hello World**, name it (for example `root-bridge-media`) and **Deploy**.
2. Choose **Edit code**, replace everything with the contents of [`media-worker/worker.mjs`](media-worker/worker.mjs), then **Deploy**.
3. Go to the Worker's **Settings → Variables and Secrets** and add two variables of type **Secret**:
   - `TELEGRAM_BOT_TOKEN`: the **same** token you entered in the app's settings.
   - `LINK_SECRET`: your link secret.
4. Copy the Worker's address from its overview page, like `https://root-bridge-media.<your-name>.workers.dev`.

### Then, in Root

In the app's settings, under **Media links**:
- **Media link host URL:** the Worker's address.
- **Media link secret:** your link secret.

On the app's **Linked chats** page, **Files from Telegram** should now say **Working**. If not, the page says what to fix. If a link in Root says "File not found on Telegram", the Worker has the token of another bot.

If you change your Telegram bot token, update the Worker's `TELEGRAM_BOT_TOKEN` too.

## Good to know

- Deleting a message in Root or Discord deletes its copies elsewhere. Telegram doesn't tell bots about deletions, so deleting in Telegram doesn't remove the copies.
- Telegram lets bots fetch files up to 20 MB. Bigger files stay placeholders.
- Replies, edits and reactions are matched for 30 days. Older messages aren't linked anymore.
- Telegram's animated stickers can't be shown outside Telegram.
- A file posted in Discord shows in Root as Discord's own link. Discord expires these links after about a day; the file stays in Discord.
- Discord messages hold 2,000 characters. A longer message from Root or Telegram arrives as several Discord messages.
- A relayed message never pings `@everyone`, a role or a member in Discord.
- If replies arrive in Discord without their reply link, the Discord bot is missing **Read Message History** in that channel.
- Messages from other bots and webhooks in a linked Discord channel are relayed. Don't run a second bridge bot in the same channels: the two can relay each other's messages in a loop.
- If the Discord bot doesn't connect, look in the community's app log in Root. The usual causes are Message Content Intent left off, or a wrong token.

## Privacy

See the [privacy policy](https://ebazarrapp.greybuys.com/privacy).

## Help

Contact [ebazarr@greybuys.com](mailto:ebazarr@greybuys.com).
