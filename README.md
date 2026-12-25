# Who Blinked?

A shootout for two people and one webcam. You can only hit somebody whose eyes are shut.

**[Play it](https://noutbook2000.github.io/who-blinked/)**. It needs a webcam and nothing else: no controllers, no account, nothing to install.

![The first screen: one of the two has just blinked](docs/cover.jpg)

A fan game for the Cloud9 booth. It is not made, owned or endorsed by Cloud9 or JetBrains.

## What it is for

People at an event wait: for a match to start, for a seat, for the next talk. Most booth games ask them to learn controls first, and one person plays while the rest look at a back. Here two strangers sit down side by side, and everybody behind them sees who is about to give in.

| Where | What happens there |
| --- | --- |
| **Cloud9 booth** | Queue mode runs by itself. The winner keeps the chair, the next one sits down, and the camera starts the match. The best eyes of the day hang on a second screen, so the whole line sees whom to beat and nobody types a name. |
| **Watch party** | The series is between two maps and the room goes back to its phones. One laptop on the bar gives everybody somebody to shout at. |
| **Stream** | Two hosts settle who goes first. Chat sees every wink, and the freeze-frame ends the argument. |
| **Office** | Somebody has to call the client back. Two rounds decide it. |

It also drills something a player can use: seeing a short opening and firing at once, without firing at a bluff. Every shot shows its reaction time, and the best one of the match is what the winner walks away with. Whoever fired at a wink reads "Fooled", and the last screen counts how often that happened.

## The rules

1. **Load.** Blink six times. Every blink puts a round into the drum.
2. **Stare.** Shut your eyes for a moment and the screen holds them shut for two thirds of a second.
3. **Shoot.** Only while the other one's eyes are shut. Shoot into open eyes and you have to reload.
4. **Bluff.** A wink or a squint is not a blink. Make them waste the shot: the game counts how often they fall for it.
5. **Stay.** Two rounds win.

| Key | |
| --- | --- |
| `A` / `L` | left / right player shoots; both together ask for a rematch |
| `Space` | shoot, when you play alone against the gunman |
| `1` `2` `3` | choose a mode on the first screen |
| `B` | today's best on a second screen |
| `M` `F` `C` `Esc` | sound, full screen, the other camera, leave |

On a touch screen the left player taps the top half and the right player the bottom half.

## The second screen

![Today's best on a second screen](docs/second-screen.jpg)

Press `B` and the wall of the day opens in a window of its own: the five best runs, how many people each of them has beaten and how fast they shoot, and what is going on in the two chairs right now. Drag it to the monitor that faces the line and click it for full screen. Where the browser may see both monitors, it moves there by itself.

The two windows talk through the browser alone, so the leaderboard is live without any network.

## The proof

When somebody is caught blinking, the last pictures from the camera come up as a strip of film, so nobody has to take the game's word for it.

## Privacy

The camera pictures are read inside the page and never leave the computer. This is enforced, not promised: a content security policy allows the page to talk only to the server it came from. That also stops the usage statistics the face library would otherwise send.

Nothing is kept, with one exception that the winner has to choose: in the queue one key hangs their eyes on today's wall. The picture stays in that browser, a click blacks it out, and the first start on another day wipes the wall.

## Running it at a booth

The game is a folder of static files, and everything it needs is inside, so it works without internet.

```bash
git clone https://github.com/noutbook2000/who-blinked.git
cd who-blinked
python3 -m http.server 8000
```

Open http://localhost:8000 and choose **A whole queue, winner stays**. Browsers give the camera only to `localhost` and `https` addresses.

- Put the light in front of the players, not behind them.
- Two chairs close together, the camera at eye height.
- Press `B` for the second screen and `F` for full screen. If a second camera is connected, `C` switches to it.

## How it works

There is no build step and no framework: plain JavaScript modules, Canvas, WebGL and Web Audio.

| File | What it does |
| --- | --- |
| `src/lids.js` | Tells a blink from a wink and a squint. It compares each eye with how that person usually keeps it, so narrow eyes are not punished, and with how it looked a moment ago, so a wink can be held as long as one likes. |
| `src/duel.js` | The referee: who shot whom, and when |
| `src/queue.js` | Who sits, who has left, whose turn it is |
| `src/camera.js` | Finds up to two faces with MediaPipe Face Landmarker, on the device |
| `src/face.js` | The relief of the face, and the lids, lashes and brows drawn over it |
| `src/print.js` | The engraving, a WebGL shader: its lines follow the relief of the face |
| `src/paper.js`, `src/drum.js`, `src/poster.js`, `src/wall.js` | Bullet holes, torn paper, the drum, the poster, the wall of eyes |
| `board.html`, `src/board.js` | The second screen |
| `src/today.js` | What is remembered until the end of the day, in this browser only |
| `src/sound.js` | Every sound, made on the spot from noise and waves |
| `src/main.js` | The scenes and what follows what |

The rules, the queue and the policy of both pages are covered by tests that need no camera:

```bash
npm test
```

It needs a browser with WebAssembly and `requestVideoFrameCallback`; Chrome is the one it has been tested in. Without WebGL the eyes are printed more plainly and the game goes on.

## Licences

The game is under the [MIT licence](LICENSE). In `lib/`: MediaPipe under the [Apache License 2.0](lib/mediapipe/LICENSE), League Gothic and Archivo Narrow under the SIL Open Font License ([1](lib/fonts/OFL-league-gothic.txt), [2](lib/fonts/OFL-archivo-narrow.txt)).

The Cloud9 logo in `lib/cloud9/` is a trademark of Cloud9 and [not under the MIT licence](lib/cloud9/NOTICE.txt). If you make a game of your own out of this one, take it out.

Made for the Cloud9 x JetBrains hackathon Sky's The Limit 2026, category Event Mini Game.
