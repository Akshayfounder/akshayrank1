# Akshay Rank 1 — study desk

A static study hub for UPSC CSE 2027 and the IFoS 2026 interview. Served by GitHub Pages on
`akshayrank1.duckdns.org` from the `main` branch. No build step, no framework, no tracking.

## Pages

| File | Page | Shows |
| --- | --- | --- |
| `index.html` | Today | newest 14 items across every type |
| `practice.html` | Practice | `drill`, `app`, `pyq` |
| `notes.html` | Notes and booklets | `notes`, `booklet`, `pib`, `digest` |
| `papers.html` | Papers | `pyq` |
| `interview.html` | IFoS interview | `interview` |

Every page loads `content.json` and renders its list in the browser, so new material appears
without touching the HTML. The search box on each page filters the whole index, not just the page.

## Adding material

Append one object to `items` in `content.json` and push to `main`:

```json
{
  "id": "unique-slug",
  "title": "What it is, plainly",
  "subject": "Botany",
  "type": "notes",
  "date": "2026-12-22",
  "summary": "One or two sentences: what it covers and how to use it.",
  "url": "/apps/some-app/",
  "label": "On this site"
}
```

- `type` is one of `drill`, `app`, `pyq`, `notes`, `booklet`, `pib`, `digest`, `interview`.
- `date` is `YYYY-MM-DD`; lists sort newest first.
- `url` is either an on-site path (`/drill/`) or omitted. Do not put private library links in
  this file: it is public. An item with no `url` is listed by title and date only, unlinked.
- Bump `updated` at the top of the file when you add something; Today shows it.

## Apps

`drill/` and `apps/*` are self-contained static apps copied in from their own repositories.
They keep their own `index.html` and relative assets; nothing depends on the old
`*.github.io` addresses.

## Nothing personal

This is a public site. No marks, results, roll numbers, dates of birth, phone numbers, email
addresses, employer details, or links into private storage.
