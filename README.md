# Time Offset

## Run the game

Keep `index.html`, `style.css`, and `game.js` together in the same folder, then open `index.html` in a modern browser. No build step or dependencies are required.

If your browser restricts local files, run a local server from the game folder with Python 3:

```powershell
py -m http.server 8000
```

Then open `http://localhost:8000/` in your browser.

## Objective

Move every coloured box onto a matching coloured goal square.

## Controls

- Select **Play** on the start screen to begin the 60-second timer.
- Use the arrow keys, **W**, **A**, **S**, **D**, or the on-screen direction buttons to move all boxes.
- **Pause** freezes the timer, hazard, and queued moves; press **Resume** to continue.
- **Restart** resets the current level. The win and lose screens also offer **Retry**.
- **Change level** or **Next Level** switches between levels 1 and 2.
- **Mute sounds** toggles the move, win, and lose sounds.

## Movement and Delays

Each box moves after a different delay:

- Blue box: immediately
- Gold box: after 1 second
- Purple box: after 2 seconds

A movement-key press queues a move for all three boxes at their respective delays. Boxes remain inside the 10-by-8 grid.

## Time and Scoring

You have 60 seconds to complete a level. Your score is `max(0, ceil(remaining seconds) × 10 − moves used)`. Each directional key press or on-screen direction button counts as one move, even if a wall or edge blocks it.

## Levels

- **Level 1:** Use the walls to separate the delayed boxes, then guide them to their matching goal squares.
- **Level 2:** Use the separate wall layout to route the boxes past the moving red hazard. If a box touches it, you lose.

The game is won when every box is on its matching goal. The game is lost when time expires or a box touches the level 2 hazard.

### Level 1 solution

After each move, wait for the delayed boxes to finish moving:

1. Press **Right** four times. The lane walls leave Blue at column 2, Gold at column 3, and Purple at column 4.
2. Press **Down** once to move each box onto its goal row.
3. Press **Right** five times. Blue reaches its goal at column 7; the bumper walls stop Gold and Purple there.

### Level 2 solution

Use the hazard’s position to time the crossing:

1. Press **Down** once to move the boxes into rows 2, 4, and 6, below the lane walls.
2. Wait about four seconds, until the hazard reaches row 5 while moving down.
3. Press **Right** six times, about half a second apart. The box delays stagger their crossings of column 4: Blue crosses on row 2, Gold on row 4, and Purple on row 6 while the hazard is elsewhere.
4. Wait for the delayed moves to finish. The boxes arrive at their matching goals; the walls beyond the goals prevent overshooting.
