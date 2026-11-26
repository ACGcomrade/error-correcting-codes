# Hamming Code Visualization

An animation based on Kai Luo's algebraic construction, with a short English stage title and no visible calculations. [Play the animation](https://acgcomrade.github.io/error-correcting-codes/hamming-algebra/). For local preview, open `index.html` through the repository's static server, or directly in a browser. It has no external dependencies.

- `scene.js`: timing windows, bit states, and reusable SVG objects. `TIMING` uses story seconds; `playbackRate` converts them to real playback time (currently 1.25×).
- `player.js`: independent playback, pause, replay, keyboard control, and seeking for both animations. Starting one pauses the other.
- `extension-scene.js`: the 52-second correction-regions extension below the distance/ball diagram, with its own timing, geometry, and shape morphing.
- `style.css`: centered layout and player appearance.
- `assets/hamming-distance-and-ball.svg`: the four-bit distance and radius-two ball diagram below the player. Click it to open the full-size SVG. Its editable drawing source is in `storyboards/hamming-distance-and-ball/render.py` at the repository root.

The message `1010` is encoded into the article's codeword `1011010` before any transmission error occurs. Position five then changes from white to black, giving `1011110`. This same received word remains on screen while its fixed position signatures and check rows are revealed. Check response `101` locates the error. Correction returns that same ball to white before the message is extracted vertically. Once the arrows disappear, the four message balls gather into a centered, evenly spaced row. The sequence assumes at most one changed bit.

Real playback times: encoding 0–8.8 s; complete codeword 8.8–12 s; single-bit error 12–16 s; position signatures 16–25.6 s; check rows 25.6–31.2 s; reading checks 31.2–37.6 s; location 37.6–42.4 s; correction 42.4–48.8 s; message recovery 48.8–60 s. Vertical extraction completes at 55.2 s; the balls gather at 56.8–58.8 s and then hold. Total duration: 60 seconds.

The extension uses twelve circular regions with distinct center shapes: triangle, pentagon, three-point star, ring, hexagon, square, four-point star, circle, rectangle, five-point star, cross, and six-point star. Sixteen received shapes per region move toward their center while their contours smoothly restore the regular shape. The regions remain circular during the uniform camera zoom. A neutral, asymmetric concave shape in the overlap has two candidate codewords and remains unresolved.

Extension timing: one region 0–6.5 s; many regions 6.5–12 s; recovery 12–24 s; overlap 24–29 s; closer view 29–33 s; ambiguity 33–40 s; return to disjoint regions 40–52 s. Shapes are visual symbols for complete words and abstract metric-ball membership, rather than a proposed shape-recognition decoder. The page order is Hamming animation, distance/ball diagram, then extension animation. Neither player starts automatically.

To publish for the first time, select **Settings → Pages → Build and deployment → Source → GitHub Actions** in the repository, then commit and push the prepared files to `main`. The `Deploy GitHub Pages` workflow publishes `animations/` when its contents change on `main`. Each animation lives in its own directory so more visualizations can be added without changing existing playback links.
