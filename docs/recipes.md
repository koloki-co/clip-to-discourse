<!-- SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Clipping recipes

## Keep one reading list

Create a topic called *To read* on your forum. Check who can see it. Copy its URL, open extension Settings, choose **Append to existing topic** as the default destination and paste the URL into **Default topic link or ID**. Choose **Title + URL** and save. Each clip now adds a link to the same conversation.

`Ctrl+Shift+K` opens the popup for review. `Ctrl+Shift+L` **posts immediately** using the active profile. The second shortcut requires **Title + URL** and a saved category or topic. A tick on the toolbar means success. An exclamation mark means open the popup and check your settings. Use `Command` instead of `Ctrl` on macOS. Reassign conflicts in `chrome://extensions/shortcuts` or your browser's extensions manager.

![The popup in dark mode confirms that the pasted link points to topic 345, Research journal](images/reply-by-link.png)

## Collect research by subject

Create a profile for your notebook. Set a default category and comma-separated tags such as `astronomy, reading-list`. Open the category field to load names. The tags field suggests existing tags when your account can read them. You can still type them.

Highlight a finding, add a note on why it matters and give the topic a title you will search for later. If your category supports featured links, tick **Feature the source link beside the topic title**. This sends the original URL separately, even if you edited it out of the body. Leave it unticked for private links.

## Share a passage with a group

Select only what you have permission to share. Right-click and choose **Clip selection to Discourse**. Edit the Markdown, add a question in the note and paste the group's topic link. A reply uses the topic's category and tags.

When you select text inside a single Discourse post, **Whole Discourse post** can include the surrounding post, its permalink, author and date where available. Preview it to check the quotation. Use **Text selection** for just the highlighted part.

![Only “by the boathouse” is highlighted. The preview includes Sam’s full post, the time to meet and a link back to the post.](images/whole-post.png)

## Switch forums

Keep separate profiles for personal and shared destinations. Choose **New Profile** in Settings to add an account. Duplicating a profile copies its credentials too. Changing the forum address clears the credentials, category, topic and tags in the form. Reload Settings before saving or authorising to restore the old profile.

The reply field offers up to five recent topic IDs for this connection. Select one to check its title. An exact URL match among the last 50 clips shows a reminder. You can still post another passage from the same page. **Clear recent clips** clears both lists for this connection.

## Make a template

For a new topic, try `Reading {{date}}: {{title}}` as the title template. Keep `{{title}}` in it. To include the source once under a selected passage, use this selection template:

```text
### {{title}}

{{text-selection-markdown}}

Source: {{url}}
```

All body templates accept `{{title}}`, `{{url}}`, `{{date}}` and `{{datetime}}` (UTC). Each style supplies its own content:

| Style | Tokens |
| --- | --- |
| Excerpt | `{{excerpt}}` for Markdown or `{{excerpt-plain}}` |
| Full page | `{{full-text}}` for Markdown, `{{full-text-plain}}` or `{{full-text-markdown}}` for a fenced code block |
| Selection | `{{text-selection-markdown}}` or `{{text-selection}}` for plain text |

Save the settings and check the preview on a real page. Unknown tokens expand to empty text. Clear a custom body template to restore the default.
