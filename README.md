<p align="center">
  <img src="docs/media/battlezone-baby-cover.jpg" alt="Battlezone Baby — original artwork by Andy J Myers" width="900">
</p>

<h1 align="center">BATTLEZONE BABY</h1>

<p align="center">
  <strong>Tread softly. Fire loudly.</strong><br>
  A full-screen vector tank arcade game by Andy J Myers, with visual engineering by Codex.
</p>

<p align="center">
  <a href="https://andyjmyers.github.io/battlezone-baby/"><strong>PLAY THE GAME</strong></a>
  &nbsp;·&nbsp;
  <a href="docs/media/battlezone-baby-promo.mp4"><strong>WATCH THE 38-SECOND PROMO</strong></a>
</p>

---

Battlezone Baby turns the original music visualisation into the game it always wanted to be: mouse-aimed cannon fire, tank driving on `WASD`, incoming missiles, saucers, procedural explosions, crunchy sci-fi sound design and six Alchemies that change both the battlefield and the rules of combat.

<table>
  <tr>
    <td width="50%"><img src="docs/media/battle-30.0s.jpg" alt="Neon vector tank battle"></td>
    <td width="50%"><img src="docs/media/battle-73.0s.jpg" alt="Gold and Gunfire desert battlefield"></td>
  </tr>
  <tr>
    <td><img src="docs/media/battle-137.0s.jpg" alt="Emerald Badlands vector battlefield"></td>
    <td><img src="docs/media/battle-223.0s.jpg" alt="Lunar Artillery vector battlefield"></td>
  </tr>
</table>

## The cabinet

- High-tech tank startup theatre with fast slicing titles and an explosive system check
- Classic first-person vector combat with a modern, music-responsive finish
- Ballistic mouse aiming: horizontal movement turns the turret, vertical movement sets range
- Turret inertia, shell arcs, recoil, weak points, rear armour and long-range bonuses
- Five distinct enemy roles: battle tanks, flanking scouts, missile carriers, heavy armour and saucers
- Rotating eliminate, intercept and survival missions with escalating tactical pressure
- Playable wingsuit interludes every three missions across mountains, moonscapes, jungle canopies and sea cliffs
- Vector gates, aerial hazards, boost/airbrake handling, low-skimming bonuses and clean-run armour restoration
- Six gameplay-changing Alchemies: Emerald, Neon, Negative, Lunar, Storm and Desert
- Original **Battlezone Baby** soundtrack included by default
- Local music-folder selection — chosen audio never leaves your machine
- Procedural engine, cannon, missile, impact, explosion and UI sound effects
- Full after-action scorecard covering accuracy, criticals, longest hit, combo, missions and rank
- Persistent local Hall of Fame with three-character initials and performance grade
- The only respectable continue screen: **INSERT 10p**
- Fullscreen with `F`; hide the control card with `H`

## Controls

| Control | Action |
|---|---|
| `W A S D` | Drive and steer |
| Mouse | Aim cannon and set range |
| Click / Space | Fire |
| `Q` | Cycle Alchemy |
| `F` | Fullscreen |
| `H` | Hide controls |
| `P` / `Esc` | Pause |

During wingsuit interludes, move the mouse to bank and dive, hold `W` to boost and `S` to airbrake. Fly through vector gates, avoid hazards and skim the terrain for bonus points.

## Run locally

No build step and no dependencies are required. Serve the `dist` directory with any static web server:

```bash
python -m http.server 4173 --directory dist
```

Then open `http://localhost:4173`.

## Credits

Music, concept, artwork and creative direction: **Andy J Myers**  
Visual engineering: **Codex**  
Part of **32 Visualisations**.

The repository includes a web-optimised version of the soundtrack and selected promotional artwork. Copyright remains with their creator; no separate open-source licence is granted for those assets.
