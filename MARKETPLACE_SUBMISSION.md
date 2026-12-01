# Mattermost Marketplace submission

## Listing details

- **Name:** Vacation
- **Summary:** Set a return date and optional note, and show a reminder before someone messages a teammate who is away.
- **Repository:** <https://github.com/netrogaite/mattermost-plugin-vacation>
- **Issues:** <https://github.com/netrogaite/mattermost-plugin-vacation/issues>
- **Release:** <https://github.com/netrogaite/mattermost-plugin-vacation/releases/tag/v1.0.0>
- **Install bundle:** <https://github.com/netrogaite/mattermost-plugin-vacation/releases/download/v1.0.0/com.github.netrogaite.vacation-1.0.0.tar.gz>
- **Icon:** <https://raw.githubusercontent.com/netrogaite/mattermost-plugin-vacation/v1.0.0/public/palm-tree.svg>
- **License:** Apache-2.0
- **Plugin ID:** `com.github.netrogaite.vacation`
- **Minimum server version:** 6.2.1 (as declared in `plugin.json`; validate against the Marketplace test matrix before submission)

## Description

Vacation lets each Mattermost user set a return date and an optional short note. When a teammate opens a direct message with a user who is away, Vacation displays a notice with the return date and note. The sender can defer the message or acknowledge the notice and continue. Users can optionally synchronize the vacation note to their Mattermost custom status. Vacation data stays in Mattermost plugin storage; no external service is required.

## Main use cases

- Let teammates know when a user is away and when they expect to return.
- Reduce accidental interruptions by showing a reminder before composing a direct message.
- Allow urgent messages after the sender acknowledges that the recipient is away.
- Share an optional vacation note through Mattermost's custom status.

## QA test steps

Use two test accounts in a Mattermost instance with plugin uploads enabled:

1. As the recipient, open **Vacation**, enable vacation mode, choose a future return date, add a note, and save.
2. Verify the palm-tree custom status is set when status synchronization is enabled.
3. As the sender, open a direct message with the recipient. Verify the notice shows the recipient name, return date, and note.
4. Verify **Send message anyway** stays disabled until the acknowledgment checkbox is selected.
5. Select **I'll message later** and verify the composer remains blocked for that attempt. Reopen the DM, acknowledge the notice, choose **Send message anyway**, and verify the composer can send.
6. As the recipient, turn vacation mode off and verify the warning no longer appears.
7. Clear the plugin-linked custom status and read the vacation record again; verify Vacation mode is then reported as off.

## Submission checklist

The Marketplace contribution checklist asks for a link reviewers can test, installation/configuration/usage documentation, a public issue tracker, and a linked image. This repository provides those links. Before submitting:

- Push the source and `v1.0.0` release bundle to GitHub.
- Confirm the repository and release are public and the bundle URL downloads successfully.
- Run the QA steps above on the supported Mattermost versions.
- Complete Mattermost's [Marketplace submission form](https://docs.mattermost.com/developers/integrate/marketplace-submissions.html) and coordinate any requested review or follow-up with the Mattermost team.

Marketplace listing is subject to Mattermost review and acceptance; creating this submission draft does not publish or list the plugin by itself.
