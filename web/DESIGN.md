# DESIGN.md: hashsafe

Same surface as the previous build of this site, rebranded (owner's order, 2026-11-30). Copy is sentence case everywhere; the product is "Hashsafe" in copy, only the drawn wordmark is lowercase.

## ground and colour
- pure black `#000` everywhere; webgl canvases clear to #000. one white band (the live board, `#f4f4f2`) and the white footer.
- white `#fff` text, muted `#8e8e8e`, lines white at .12 / .24. no third colour. real brand marks (x, elysium, hyperliquid) keep their own colours only where they are the real mark.

## type
- Satoshi 900 display (hero one line at 1920, h2s, feature titles, marquee), Satoshi 500/700 body and ui.
- JetBrains Mono for numbers, addresses, hashes, key bytes, labels.
- tabular lining figures on every number; units smaller and quieter (ban 24).

## glass
- zhush's `.fg` recipe only (night glass: smoke tint, grain, top sheen, blur 30 + saturate, lit rim, deep shadow). only where a moving field sits behind it: the hero checker over the rings, the nav capsule, the 01–04 visuals over the hex rain, the check panel over the dotted waves, the curves / lattices / hashes cards. never nested backdrop-filters.

## motion (more than zhush, owner: "add a lot of animations on the background, make the page lively")
- react bits pro islands, mounted near the viewport, paused off screen, unmounted when far, fading in over a css base that already moves from frame 0:
  - `orbit` = chrome-orbit, grey chrome rings: the vault door behind the hero. click aligns the rings (the lock closing). css base: three breathing ellipse rings.
  - `tides` = concentric-tides, greys: the light seam behind the statement (the crack). css base: a pulsing horizontal light line.
  - `rain` = terminal-rain with hex glyphs, greys: hash chains, sticky behind the 01–04 rail, masked off the text column. css base: drifting mono columns.
  - `waves` = dotted-waves, greys: behind "check it yourself". css base: a slow dot grid.
- gsap + scrolltrigger + lenis for the statement word reveal, the rail line drawing, counters on the board.
- hero headline settles from blur at frame 0 (css only). reduced motion: no islands, css bases static, final states shown.

## shape
- pills for every button and chip, 22–30 px glass radii, 36 px top radius on the white band.

## words
- landing: zero tech words (no winternitz, ecdsa, secp256k1, rpc, wei) and no addresses. say "a key made of hashes", "no curve key to break". docs carries the tech.
- angle: curves fall to quantum, lattices took a hit, hashes still stand. never "crypto is broken", "quantum-proof", "100% safe", "audited". no caveats or risk lists; protective ux worded positively.
- evm truth: an address is a hash of the public key; the key goes on chain with the first sent transaction (nonce > 0).
- times in miami time.
