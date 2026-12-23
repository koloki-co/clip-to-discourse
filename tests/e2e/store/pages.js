// SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { readFileSync } from "node:fs";

const artwork = file => readFileSync(new URL(file, import.meta.url)).toString("base64");

function article({ title, section, illustration, paragraphs, dark = false }) {
  return `<!doctype html><meta charset="utf-8"><title>${title}</title>
  <style>
    body { margin:0; color:#1b3745; background:#faf6ea; font:26px/1.48 Georgia,serif }
    body.dark { color:#fff5dc; background:#10243a }
    article { width:690px; padding:46px 0 0 60px }
    .dark article { width:650px }
    header { display:flex; align-items:center; gap:14px; font:bold 29px Georgia,serif; letter-spacing:-.7px }
    header span { margin-left:auto; font:600 19px system-ui; letter-spacing:0 }
    article img { display:block; width:100%; margin:24px 0 32px }
    h1 { font-size:52px; letter-spacing:-1.6px; line-height:1.1; margin:0 0 24px }
    p { margin:0 0 22px; text-wrap:pretty }
    strong { white-space:nowrap }
    ::selection { color:#152f40; background:#ffce75 }
  </style>
  <body class="${dark ? "dark" : ""}"><article>
    <header>
      <svg width="51" height="37" viewBox="0 0 51 37">
        <circle cx="32" cy="12" r="11" fill="#ef6125"/>
        <path fill="currentColor" d="M0 35L17 6 34 35ZM25 14L30 5 50 35H37Z"/>
      </svg>
      Field Notes <span>${section}</span>
    </header>
    <img src="data:image/svg+xml;base64,${artwork(illustration)}" alt="">
    <h1>${title}</h1>${paragraphs}
  </article>`;
}

export const perseids = article({
  title: "How to spot the Perseids",
  section: "Astronomy",
  illustration: "../../../assets/images/field-notes.svg",
  paragraphs: `<p>Every August, Earth passes through a trail of dust left by Comet Swift-Tuttle.</p>
    <p id="passage">Find a spot away from street lights. Give your eyes <strong>20 minutes</strong> to adjust to the dark.</p>
    <p>Lie back and look up. The more sky you can see, the better your chances.</p>`
});

export const swifts = article({
  title: "The return of the swifts",
  section: "British birds",
  illustration: "swifts.svg",
  paragraphs: `<p>Listen for a high scream above the rooftops. Look up and you might catch a glimpse of sickle-shaped wings.</p>
    <p id="passage">Swifts return in <strong>late April</strong> and often nest under the eaves.</p>
    <p>Watch for birds vanishing into gaps beneath the roof tiles.</p>`
});

export const moon = article({
  title: "When to look for craters",
  section: "Astronomy",
  illustration: "moon.svg",
  dark: true,
  paragraphs: `<p>A full Moon lights up the night sky, but it can be hard to pick out the shape of a crater.</p>
    <p>Try looking through binoculars at first or last quarter. Along the boundary between light and dark, the low Sun casts long shadows across the crater floors.</p>`
});

export const discussion = `<!doctype html><meta charset="utf-8"><title>Where to watch the Perseids</title>
<style>
  body { margin:0; color:#263b42; font:24px/1.46 system-ui }
  header { display:flex; align-items:center; gap:14px; padding:23px 60px; background:#123951; color:#fff5dc; font:bold 30px Georgia,serif }
  main { margin:52px 60px; width:680px }
  h1 { margin:0 0 8px; font-size:38px; letter-spacing:-1.1px }
  aside { margin-bottom:32px; font-size:20px }
  aside::before { display:inline-block; content:""; width:15px; height:15px; background:#ef6125; margin-right:9px }
  article { position:relative; padding:27px 0 29px 79px; border-block-start:2px solid #d9e4e7 }
  article:last-child { border-block-end:2px solid #d9e4e7 }
  b { position:absolute; left:0; width:56px; border-radius:50%; background:#16627c; color:white; text-align:center; line-height:56px }
  article:nth-of-type(2) b { background:#a54324 }
  .names { font-weight:bold; font-size:21px }
  .post-date { float:right; font:19px system-ui; color:#526670 }
  p { margin:12px 0 0 }
  ::selection { color:#152f40; background:#ffce75 }
</style>
<header>
  <svg width="44" height="44" viewBox="0 0 44 44" fill="#ffce75">
    <path d="M25 2A20 20 0 1 0 42 28A18 18 0 0 1 25 2M34 4Q35 12 42 13Q35 14 34 22Q33 14 26 13Q33 12 34 4"/>
  </svg>
  Night Sky Club
</header>
<main>
  <h1>Where to watch the Perseids</h1>
  <aside>Observing nights</aside>
  <article data-post-id="420">
    <b>J</b><div class="post-date"><time datetime="2026-08-08">8 Aug</time></div>
    <div class="names"><span class="username">Jo</span></div>
    <div class="cooked"><p>Is anyone heading out to see the meteors on Wednesday? I’d love to join you.</p></div>
  </article>
  <article data-post-id="421">
    <b>S</b><div class="post-date"><time datetime="2026-08-09">9 Aug</time></div>
    <div class="names"><span class="username">Sam</span></div>
    <div class="cooked"><p>Meet <span id="passage">by the boathouse</span> at <strong>10 pm</strong>.</p></div>
  </article>
  <article data-post-id="422">
    <b>J</b><div class="post-date"><time datetime="2026-08-09">9 Aug</time></div>
    <div class="names"><span class="username">Jo</span></div>
    <div class="cooked"><p>I’ll bring a blanket and a flask. See you there!</p></div>
  </article>
</main>`;
