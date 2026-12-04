# OpenDesign brief — MD Editor

Status: accepted  
Design system base: OpenDesign `warm-editorial`  
Skills used: `design-brief`, `frontend-design`, `impeccable-design-polish`, `web-design-guidelines`  
Upstream: `nexu-io/open-design` (Apache-2.0), pinned in `skills-lock.json`

## Product context

MD Editor is a calm, fast, local-first Markdown workspace for people who write
documents every day. The primary audience is docs-as-code writers: developers
and technical writers who keep Markdown in a folder or repository and want a
more beautiful, quieter editor than VS Code without Obsidian's plugin maze.
The secondary audience is long-form writers who want Typora-class typography
with a real workspace.

The interface must do three things at once:

1. Get out of the way while writing.
2. Make the workspace legible without turning it into a dashboard.
3. Make every local operation feel instant, safe, and reversible.

## I-Lang brief

```text
[PLAN:@DESIGN|type=desktop_app]
  |palette=earth_tones
  |accent=coral
  |typography=inter
  |display=playfair
  |layout=two_column
  |mood=editorial
  |density=balanced
  |hero=document_title+mode+save_state
  |sections=workspace,editor,preview,inspector,status
  |exclude=gradients,glassmorphism,stock_photos,carousel,decorative_blobs
  |responsive=desktop_first
```

## Resolved dimensions

| Dimension | Value | Source |
| --- | --- | --- |
| Palette | `earth_tones` | Warm paper canvas requested by the product direction |
| Accent | `coral` | Terracotta reads as editorial ink, not a SaaS accent |
| Body typography | `inter` | High legibility at 13–14px UI sizes |
| Display typography | `playfair` | Resolved to the bundled Newsreader/Georgia serif stack |
| Layout | `two_column` | Sidebar + document, with an optional inspector |
| Mood | `editorial` | Magazine-like calm, not a code IDE |
| Density | `balanced` | 24px content padding, 72px section rhythm |
| Constraints | no gradients, glass, stock photos, carousels, blobs | Avoid AI-default visual language |

## Dimensions resolved from defaults

- `display`: `playfair` — editorial mood; implemented with Newsreader and Georgia fallbacks.
- `layout`: `two_column` — sidebar + document; inspector is secondary and collapsible.
- `density`: `balanced` — desktop writing app, not a marketing page.
- `exclude`: gradients, glassmorphism, stock photos, carousel, decorative blobs — no decorative chrome on the writing surface.

## Design-system adaptation

OpenDesign's `warm-editorial` package supplies the starting contract:

- warm paper canvas, `#fbf6ee`
- terracotta accent, `#9b5b32`
- serif display / sans body / mono utility
- calm publication rhythm, 10/16/24px radii

MD Editor keeps that direction but adds:

- a **Graphite** dark theme with equal hierarchy, not an inverted light theme;
- **Newsreader** as the preferred prose face, with Georgia as the system fallback;
- **JetBrains Mono** for code and technical metadata;
- a **semantic token layer** so editor, preview, sidebar, and chrome share one palette;
- a **44/48px app header**, 36px tab strip, 28px status bar;
- an optional **inspector** for outline and document info;
- a **command palette** and quick-open surface designed as the primary power-user path.

Deviations from the raw `warm-editorial` package are intentional and documented
in `DESIGN.md`. No color outside the token set may be introduced by a component.

## Experience goals

- **The page is the product.** Chrome recedes; the document owns the visual weight.
- **One accent.** Terracotta marks selection, cursor, active tab, links, and focus only.
- **Two type voices.** Serif for reading and writing, sans for controls. Mono is a utility face, not a personality.
- **Progressive disclosure.** The default workspace is sidebar + document. Inspector, search, and palette appear on intent.
- **Every state designed.** Welcome, empty, loading, error, conflict, read-only, large file, offline, and reduced motion are explicit.
- **Keyboard-complete.** Every action has a shortcut, and the palette teaches it.
- **Platform-respectful.** Native window controls, native menus, native file dialogs, native spellcheck.

## Success criteria for the design

1. A first-time user can open a file or folder and reach a first keystroke in under 30 seconds.
2. The editor and preview look like the same document in light and dark themes.
3. The writing surface has no more than three competing visual weights: text, selection, and chrome.
4. All body and UI text meets WCAG 2.2 AA contrast.
5. The interface is fully operable by keyboard, including the file tree, tabs, palette, and modals.
6. The design has one memorable quality: **a warm, editorial page that feels native to the desktop**.

## Prototype

The high-fidelity, self-contained prototype lives at
[`design/prototype/index.html`](prototype/index.html). It demonstrates the
workspace shell, welcome state, command palette, settings, outline, mode
switching, light/dark themes, and the editor/preview typography in one
runnable artifact.

## Review trail

- `design-brief`: validated the eight dimensions and resolved defaults.
- `frontend-design`: chose the editorial direction and built the prototype.
- `impeccable-design-polish`: audited hierarchy, spacing, anti-AI-slop, and interaction states.
- `web-design-guidelines`: checked semantics, focus, labels, and accessibility rules.
