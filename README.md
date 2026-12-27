# Hillbound — Off-Road Ascent

Climb steep terrain, control your pitch in mid-air, grab coins, and stretch every drop of fuel to set a new distance record right in your browser [0.1.3].

**[Play Hillbound Live](https://github.io)**
![Uploading image.png…]()

## Overview

Hillbound is a browser-based off-road arcade hill-climbing game starting on **MOUNTAIN 01** (`v1.0`) [0.1.3]. Runs reward smooth landings and steady throttle: slam into a slope awkwardly and you lose speed; run dry and the climb ends immediately with an out-of-fuel summary and one-click retry [0.1.3].

## Features

- **Fuel-driven runs:** Manage a live fuel gauge from `100%` down to empty as you push farther up the climb [0.1.3].
- **Mid-air tilt controls:** Pitch forward or backward while airborne so your wheels meet the slope cleanly and keep momentum [0.1.3].
- **Coin collection & levels:** Pick up coins along the route while progressing through levels [0.1.3].
- **Live telemetry HUD:** Tracks distance (`m`), coins, level, air time (`s`), speed (`KM/H`, up to `220`), and fuel (`%`) during each run [0.1.3].
- **Best-run records & fast retries:** Saves your best distance (`m`) and lets you restart mid-run or ride again right after running out of fuel [0.1.3].
- **Keyboard and touch/mouse input:** Play with `A` / `D` keys or the on-screen **REVERSE** and **GAS** buttons [0.1.3].

## Controls

| Input | On the ground | In mid-air |
| --- | --- | --- |
| `D` / **GAS** | Accelerate [0.1.3] | Tilt back [0.1.3] |
| `A` / **REVERSE** | Reverse [0.1.3] | Tilt forward [0.1.3] |
| **Restart** button | Reset the current run [0.1.3] | Reset the current run [0.1.3] |

## Quick Tips

1. **Match the slope before landing:** Use `A` and `D` in the air so both wheels touch down together and preserve speed [0.1.3].
2. **Feather the throttle on crests:** Holding gas over sharp peaks sends you higher than needed, burning fuel without adding forward distance.
3. **Watch air time and speed together:** High speed (`MAX 220 KM/H`) helps clear steep climbs, as long as you level out before touchdown [0.1.3].

## Run Locally

Because Hillbound is hosted as a static web app on GitHub Pages, you can serve the repository folder with any local HTTP server:

```bash
git clone https://github.com
cd Hill-Bound
python3 -m http.server 8000
