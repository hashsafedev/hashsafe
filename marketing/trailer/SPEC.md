# Hashsafe trailer: spec (Remotion, product demo in glass), re-cut from the Lastkey v3.1 trailer, shipped 2026-11-30 (~21:25 ist)

GOAL:    a trencher reads that curves fall and hashes stand, checks what one curve key guards on Elysium, watches the Hashsafe app
         make a key, save it, lock HYPE and withdraw with one signature, sees a copied signature rejected, and types hashsafe.fun.
OUTPUT:  Remotion (`remotion/`), 1920 x 1080, 30 fps, h264 crf 20 + aac, metadata stripped. `bash remotion/master.sh` →
         `remotion/out/trailer.mp4` (~1.5 min on the PC) → copied to `marketing/x/trailer.mp4`. 30.1 s, 42,931,270 bytes (42.9 MB).
TIME:    62 beats at 123.9 bpm (B = 0.4841 s). scenes on beats: hook 0 / checker 8 / make 16 / save 24 / lock 32 / withdraw 40 /
         rejected 48 / payout 50 / end 52.5. the three app scenes open with a 1.5-beat title card. `S` in Trailer.tsx holds the starts.
LOOK:    black, chrome and white only, the same glass kit as the Lastkey cut (glass.tsx `Glass`, the site's `.fg` recipe). under the
         glass, always moving: falling hex columns, racing hash rows, chrome rings, soft glows. Satoshi 900/700/500 + JetBrains Mono 500.
         sentence case ("Hashsafe"); only the drawn wordmark is lowercase. glass rules unchanged (no glass under opacity/filter/clip/mask,
         lands opaque on frame one, scale-only entrances, cards clear their contents under an overlay panel).
BRAND:   mark = brand/final/mark-glass-transparent.png (`public/img/mark-glass.png`, objects.tsx `GlassMark`, glint masked by the same png);
         wordmark = brand/final/wordmark.svg path in objects.tsx `Wordmark` (stroke raised from 3 to 6-9 for the screen).
         HYPE mark = hyperliquid's own logo from web/assets/logos/hyperliquid.svg, drawn white (`HypeMark`).
SHOTS:   b0-8 rumour (owner change 2026-11-30 ~21:30 ist: the RSA rumour is the angle, Lastkey's opener restored as is): "Rumors." on a
                glass slab over the rings / Elon's real reply card ("Replying to @franzbruckhoff", "I’ve heard this from a few people") /
                Polymarket's real BREAKING card, "may have cracked 2048-bit RSA" highlighted / "Rumor or not," + "check your wallet." on
                one glass slab. same timing and sfx as Lastkey.
         b8-16 checker: paste 0x989b…2bd0, click, "Reading the chain…", rings lock, "$23,194 behind one curve key · 359.5662 HYPE",
                label "live read, Nov 30".
         b16-24 "Make your key.": click "Make my key", 30 chains burst, "30 hash chains" chip, chains collapse into the glass mark (flash),
                "Your vault: 0x86a1…79f0" (the mainnet canary vault id).
         b24-32 "Back it up.": "Download key file" → glass chip hashsafe-key-86a144.json with a save bar → dragged back in →
                "Matches. Your key file is ready."
         b32-40 "Lock your HYPE.": "Connect your wallet" 0x9A18…E6F0, type 0.01, "Lock it", a generic glass "Confirm transaction"
                panel (hashsafe.fun, HYPE mark + "−0.01 HYPE", to your vault 0x86a1…79f0, Elysium; no wallet brand), Confirm →
                rings slam around the glass mark → "0.01 HYPE is in your vault. See it on the explorer ↗".
         b40-48 withdraw: Withdraw tab, drag the key file in → "0.01 HYPE inside 0x86a1…79f0", paste 0x9A18…E6F0, "Withdraw
                everything" → the canary's real 840-byte signature "to 0x9A18…E6F0" / "Someone copies it and swaps the address."
                (the copy's address scrambles to 0x0000…dEaD).
         b48-50 "Rejected." + "reverted: InvalidSignature". the beat drops out.
         b50-52.5 the drop returns: flash, rings lock, the HYPE mark lands, "0.01 HYPE sent to 0x9A18…E6F0."
         b52.5-62 end: the glass mark drops in, the hairline wordmark draws on and turns chrome, hashsafe.fun typed on a glass pill
                and held ~2.6 s, the real x logo + "tryhashsafe" (no @) and the github logo + "Open source" (repo public at
                github.com/hashsafedev/hashsafe, owner 2026-11-30). no CA, no netlify url.
DATA:    `src/facts.ts`: every address, amount, the live read (with its read time and method) and the real tx hashes (not on screen).
         `src/data.ts` from `gen-data.ts` (run: `node ../../contracts/client/node_modules/tsx/dist/cli.mjs gen-data.ts remotion/src/data.ts`):
         a demo key's 30 chains from a fixed seed (burst + background visuals only), the canary vault id
         0x86a144358d2fb1ee66ad2ec140d7d6c0dbc2a063db9f286e70743721a61779f0 and its real close signature (contracts/canary/canary-sig.json,
         30 x 28 bytes). mainnet runs it stands for (contracts/canary/canary-result.json, contract 0xc243df27…e6a6):
         deposit 0x4443c932…4220, copied signature to 0x…dEaD reverted InvalidSignature 0x9314fff4…de36, withdraw 0x93382ba0…fc5b.
LIVE:    checker wallet 0x989bb1f17c62256af690b517658a0a00d9ef2bd0, read 2026-11-30 15:51:38 utc (21:21 ist): eth_getCode 0x (EOA),
         nonce 2181 (key public), 359.56622 HYPE x 64.5055 (hyperliquid allMids "HYPE") = $23,194. picked as the richest sender in the
         last 3,000 blocks (the explorer's /api/v2 sits behind a vercel checkpoint). address only, no owner named.
NUMBERS: 2048-bit RSA (only with "may have" / "rumors"), 30 hash chains, 840-byte signature, 0.01 HYPE, the live read ($23,194; 359.5662 HYPE), the addresses above. nothing else:
         no "Up to 100 HYPE", no nonce count, no tx hashes or blocks on screen.
HONESTY: no "audited", "safe", "quantum-proof"; no caveats or negative lines about the project. "Rejected." stays (the product working).
BANNED:  a landing-page scroll, bare type on white, anything crossing the type, serif or italic accents, the letter x for the platform,
         a bare @handle for our account, a netlify url, a CA, Solana/SOL/Phantom/Lastkey anything.
SOUND:   same bed and sfx as the Lastkey cut (cc0 "Approach" by Ruskerdax, baked by `bake_bed.py`; Kenney cc0 clicks; synthesised hits).
         mastered two-pass loudnorm (`master.sh`): -16.5 LUFS, mean -16.4 dB, peak -1.4 dBFS, LRA 2.5, no silence over 0.4 s.
QA:      stills sheet `remotion/out/sheet-s1.jpg`, 2 fps review sheet `remotion/out/sheet-rumor.jpg` (`bash review.sh out/trailer.mp4 rumor`), 1 fps `out/sheet-1fps.jpg`.
FILES:   scenes `src/Trailer.tsx`, glass kit `src/glass.tsx`, world `src/world.tsx`, objects `src/objects.tsx`, helpers `src/kit.tsx`,
         fonts `src/fonts.ts`. v2-src/ from the old cut is not carried over.

SOURCES (every sound and image in the film):
- music: "Approach" by Ruskerdax, CC0, opengameart.org/content/approach (`src-music/approach-src.mp3`, cut by `bake_bed.py`).
- click, select, pops, drop: Kenney "Interface Sounds", CC0 (`src-sfx/kenney/License.txt`).
- impacts, whooshes, riser, glitch: synthesised by `synth_sfx.py` (numpy, seeded).
- images: Elon's and Polymarket's real profile pictures and post text, quoted as the news; the project's own mark, wordmark and fonts; the x logo; the github mark; hyperliquid's logo (from the site's own assets) as the HYPE mark.
