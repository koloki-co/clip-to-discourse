// SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { CLIP_STYLES } from "../shared/constants.js";
import { applyTitleTemplate, buildMarkdown, fallbackTitle, normalizeTitle } from "../shared/markdown.js";

// The title-only path must remain independent of Readability and Turndown.
async function extractContent(page, style) {
  if (style === CLIP_STYLES.TITLE_URL) return {};
  if (style === CLIP_STYLES.TEXT_SELECTION) {
    const selectionText = page.selectionText?.trim();
    if (!selectionText) throw new Error("Select text on the page and reopen the popup, or choose another style.");
    try {
      const { htmlToMarkdown, normalizeText } = await import("../shared/extract.js");
      return {
        selectionText: normalizeText(selectionText),
        selectionMarkdown: normalizeText(htmlToMarkdown(page.selectionHtml, { baseUrl: page.url })) || selectionText
      };
    } catch {
      return { selectionText, selectionMarkdown: selectionText };
    }
  }
  const { buildExcerpt, htmlToMarkdown, htmlToMarkdownFullPage, normalizeText } = await import("../shared/extract.js");
  if (style === CLIP_STYLES.EXCERPT) {
    return {
      excerptPlain: buildExcerpt(page.pageText),
      excerpt: buildExcerpt(htmlToMarkdown(page.pageHtml, { baseUrl: page.url }))
    };
  }
  return {
    fullTextPlain: normalizeText(page.fullText),
    fullText: normalizeText(htmlToMarkdownFullPage(page.fullHtml, { baseUrl: page.url }))
  };
}

export async function prepareDraft(page, profile, style) {
  const title = normalizeTitle(page.title) || fallbackTitle();
  if (style === "discourse_post") {
    if (!page.post) throw new Error("Select text within one Discourse post first.");
    const { htmlToMarkdown } = await import("../shared/extract.js");
    const { author, date, url, html } = page.post;
    const attribution = [author, date].filter(Boolean).join(", ");
    // Relative links use the displayed topic path, even when the citation
    // uses Discourse's shorter /p/ permalink.
    const quote = htmlToMarkdown(html, { baseUrl: page.url }).trim().replace(/^/gm, "> ");
    return {
      title: applyTitleTemplate(profile.titleTemplate, title),
      raw: `### ${title}\n${url}\n\n${attribution ? `${attribution}:\n\n` : ""}${quote}`
    };
  }
  const content = await extractContent(page, style);
  return {
    title: applyTitleTemplate(profile.titleTemplate, title),
    raw: buildMarkdown({
      title,
      url: page.url,
      clipStyle: style,
      ...content,
      templates: {
        titleUrl: profile.titleUrlTemplate,
        excerpt: profile.excerptTemplate,
        fullText: profile.fullTextTemplate,
        textSelection: profile.textSelectionTemplate
      }
    })
  };
}

export function withNote(raw, note) {
  return note.trim() ? `${note.trim()}\n\n${raw}` : raw;
}
