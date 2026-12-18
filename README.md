# Big Walk memory practice

A small practice board for a lights memory puzzle. Thirty lights sit on a round blue board, and eight of them are secretly red. The goal is to light every green without touching a red.

## How to play

- Tap or click a grey light to reveal it.
  - **Green:** it stays lit and the ring around the board fills up.
  - **Red:** the board locks and the **Reset** button pulses.
- Press **Reset** to clear the board and try again. The red lights stay in the same places, so remember where they were.
- Light all 22 greens to win. Press **Reset** or **New puzzle** to play again with a new layout.
- **New puzzle** shuffles the red lights at any time.

## Running it

The page is plain HTML, CSS and JavaScript, with no build step or dependencies.

- Open `index.html` in a regular browser such as Chrome, Safari or Firefox, or
- serve the folder locally:

  ```bash
  python3 -m http.server 8765 --bind 127.0.0.1
  ```

  and go to http://127.0.0.1:8765.

To put it online, upload all three files together to any static host.

The Rubik font loads from Google Fonts. Without a network connection the page uses the system font.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page layout, with the board drawn as inline SVG (one `<path class="light">` per bulb) |
| `style.css` | Colours, layout and the smaller-screen adjustments |
| `script.js` | Game logic and tap handling |

## Notes for changing it

- **Number of red lights:** `N_RED` at the top of `script.js`. The number of greens is worked out from the number of lights.
- **Adding or moving lights:** add or edit `<path class="light">` elements in the board SVG. The script finds them by class, so nothing else needs updating.
- **Tap targeting:** the bulbs are small, so a tap goes to the nearest light that can still be revealed, within `MAX_D` board units (30). A bulb lights white while pressed and is revealed only if the finger is still nearest it on release, so sliding off cancels the tap.
- **Phones:** below 600px wide, the board takes up more of the screen and the progress ring is thinner. Double-tap zoom and text selection are turned off on the board.
