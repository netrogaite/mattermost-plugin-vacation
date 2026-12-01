# Vacation Mattermost plugin

This plugin lets each user set vacation mode, a return date, and a short note. It can also sync the note to the user's Mattermost custom status.

When a teammate opens a one-to-one direct message with someone who is on vacation, the plugin shows a warning with the return date and note. The teammate must check the acknowledgment box before **Send message anyway** is enabled. Message posting is also guarded until that confirmation is made.

Vacation data is stored per user in the plugin KV store. Expired records are disabled automatically when read. The direct message lookup endpoint only returns vacation details when the requester and target are both members of that one-to-one DM.

## Use Vacation

1. A Mattermost system admin installs and enables the plugin from **System Console → Plugins → Plugin Management**.
2. Select **Vacation** from the palm-tree button in the app bar on the right.
3. Turn on vacation mode, choose the return date, and optionally add a short note and sync it to your Mattermost custom status.
4. When someone opens a direct message with you, they see the vacation notice. They can message you after acknowledging that you are away.
5. To end vacation mode early, open **Vacation** and turn it off.

## Screenshots

### Vacation settings

![Vacation settings dialog with vacation mode, return date, short message, and custom status options](docs/images/vacation-settings.png)

### Direct message vacation notice

![Vacation notice shown before sending a direct message, with return date, note, acknowledgment, and message actions](docs/images/vacation-warning.png)

## Install a release

Download the universal plugin bundle from the [GitHub Releases](https://github.com/netrogaite/mattermost-plugin-vacation/releases) page. In Mattermost, go to **System Console → Plugins → Plugin Management**, upload the `.tar.gz` bundle, and enable the plugin. Plugin uploads must be enabled by a system admin.

## Build

Build the web app and server binaries, then create the Mattermost plugin archive:

```sh
make dist
```

The archive is written under `dist/`. To install it, enable plugin uploads in Mattermost and upload the archive from **System Console → Plugins → Management**.

## Compatibility and support

The plugin manifest sets the minimum Mattermost server version. Source code, issue tracking, and release archives are available in the [GitHub repository](https://github.com/netrogaite/mattermost-plugin-vacation). Report bugs through [GitHub Issues](https://github.com/netrogaite/mattermost-plugin-vacation/issues).
