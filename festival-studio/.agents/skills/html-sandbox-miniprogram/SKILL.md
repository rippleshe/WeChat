---
name: html-sandbox-miniprogram
description: Build and iterate a 1:1 fidelity HTML/CSS/SVG WeChat Mini Program simulator with live role/time-lock controls and ego-browser E2E visual verification before porting natively to WXML/WXSS/TS.
---

# 1:1 HTML Mini Program Sandbox & E2E Loop

1. **Exact Mobile Geometry**: Render inside authentic mobile viewports (`390×844` iPhone primary, toggleable `375×667` iPhone SE compact, `414×896` Android tall) with exact WeChat safe-area insets (`44–47px` status bar + top navigation height + `••• ○` capsule clearance + `34px` bottom home indicator).
2. **Feature & State Parity**: Mirror the exact asynchronous repository (`scenes`, `contributions`, `preferences`, `isUnlocked`, `viewerRole`, `inviteToken`, `idempotencyKey`, moderation keywords, slot allocation) plus native WeChat polyfills (`showToast`, `showModal`, picker, share card preview, Canvas 2D hand-draw & poster export).
3. **Inspector Outside the Phone**: Place testing controls (`Switch Role: Owner/Visitor`, `Time Lock: Locked/Unlocked`, `Fill 9 / 20 Lanterns`, `Share Link / Revoke`, `Reset`, `Viewport Size`) strictly **outside** the simulated phone bezel so screenshots of the phone canvas represent the pure app UI without pollution.
4. **Iterative Verification with `ego-browser`**: On every design/interaction iteration, start a local static server, drive actual clicks/typing/canvas-drawing/scroll/modal-flows via `ego-browser` Node scripts in a persistent TaskSpace, capture viewport screenshots, inspect screenshots visually, and document concrete fixes before the next iteration.
5. **Strict 1:1 Port Discipline**: Map finalized sandbox DOM to native WXML (`div -> view`, `img -> image`, `span -> text`, `canvas -> type="2d"`), extract tokens to `styles/_tokens.scss`, verify 0 CSS incompatibilities (`position: sticky` traps, fixed `vh` clipping, `<button>` UA width override), and run `pnpm run verify`.
