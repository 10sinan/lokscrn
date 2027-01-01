<div align="center">

# Lokscrn

### Lock the screen right where it is.

![GNOME Shell 50](https://img.shields.io/badge/GNOME_Shell-50-4a86cf?style=flat-square&logo=gnome&logoColor=white) ![License](https://img.shields.io/badge/license-GPL--3.0-5ee6b5?style=flat-square) [![Download](https://img.shields.io/github/v/release/10sinan/lokscrn?style=flat-square&label=download&color=ff8a5c)](https://github.com/10sinan/lokscrn/releases/latest)

<img src="docs/img/demo.gif" width="960" alt="The desktop blurs, the clock flies to the centre, a password is typed and the desktop comes back">

<br>

## One island, three moments

<table>
<tr>
<td width="33%" align="center"><img src="docs/img/island.png" alt="The island shows Tuesday December 29"><br><b>Locked</b><br><sub>It shows the date.</sub></td>
<td width="33%" align="center"><img src="docs/img/open.png" alt="The island has opened into a password field"><br><b>Press a key</b><br><sub>It opens into the password field.</sub></td>
<td width="33%" align="center"><img src="docs/img/wrong.png" alt="The island says: Sorry, that didn't work. Please try again."><br><b>Mistyped</b><br><sub>It shakes and tells you.</sub></td>
</tr>
</table>

## What it tells you

<table>
<tr>
<td width="33%" align="center"><img src="docs/img/news.png" alt="The island shows a mail icon, a chat icon, the number 3 and the date"><br><b>Notifications</b><br><sub>Which apps and how many, never the text.</sub></td>
<td width="33%" align="center"><img src="docs/img/music.png" alt="The island shows a cover, Harbour Lights by The Paper Boats and a pause button"><br><b>Music</b><br><sub>Pause or skip it without unlocking.</sub></td>
<td width="33%" align="center"><img src="docs/img/charger.png" alt="The island shows a charging battery and 64%"><br><b>Battery</b><br><sub>When you plug it in, and when it runs low.</sub></td>
</tr>
</table>

<img src="docs/img/card.png" width="420" alt="The island has opened into a card: cover, title, artist, how far the song is, and previous, pause and next buttons"><br>
<b>Point at the song</b><br><sub>The island opens into a card.</sub>

## Make it yours

<table>
<tr>
<td width="50%" align="center"><img src="docs/img/below.jpg" alt="Clock with the date below it"><br><sub>Date below the clock</sub></td>
<td width="50%" align="center"><img src="docs/img/beside.jpg" alt="Clock with the date next to it"><br><sub>Date next to the clock</sub></td>
</tr>
<tr>
<td width="50%" align="center"><img src="docs/img/stacked.jpg" alt="Large clock, hours above minutes"><br><sub>Hours over minutes</sub></td>
<td width="50%" align="center"><img src="docs/img/large.jpg" alt="Large clock with the date below it"><br><sub>Large clock</sub></td>
</tr>
</table>

Clock size and layout, where the date goes, what the island shows, light from the music, live password, blur strength, animation speed.

## No Damla? No problem

<img src="docs/img/panel.gif" width="640" alt="The same animation starting from the ordinary GNOME panel clock">

With [Damla](https://github.com/10sinan/damla) it all starts from the centre island, as at the top.<br>Without it, from the plain panel clock, as here.

Together they look like one: the lock screen keeps Damla's colours and speaks its language.

</div>

## Install

[**Download the zip**](https://github.com/10sinan/lokscrn/releases/latest), then in the folder you downloaded it to:

```bash
gnome-extensions install --force lokscrn@10sinan.github.io.shell-extension.zip
# log out and back in, then:
gnome-extensions enable lokscrn@10sinan.github.io
```

Press <kbd>Super</kbd>+<kbd>L</kbd>. The settings are in the Extensions app.

> **GNOME does the locking and checks your password.** Lokscrn only changes the look.

<details>
<summary><b>Good to know</b></summary>

- **Notifications** show as app icons and a number, never with their text. Apps that you keep off the lock screen in GNOME's settings do not show, and neither does their music.
- **Hidden while locked:** the top bar, with its keyboard layout, accessibility and quick settings menus. Switching the layout with the keyboard still works.
- **The live password** knows how many characters there are, never which ones. After a wrong one the dots can be seen for about half a second longer than GNOME's, while they fall. With *Live password* switched off you get GNOME's own.
- **Behind the clock is your blurred desktop.** Text of normal size cannot be read, but the position and colours of windows can be made out.
- **GNOME's own lock screen shows instead** if Lokscrn cannot draw its screen or the monitors change while locked, including its notifications if you allow them there. The session stays locked.
- **If the computer goes to sleep within a second or two of unlocking,** the desktop may be visible for a moment on waking. The session is locked all the same.
- **After locking by hand,** the screen goes dark once nothing has been touched for 10 seconds. With *Stay on while charging* in the settings (off by default) it stays lit as long as the charger is plugged in.
- **To update,** install the new zip the same way, then log out and back in. **To remove:** `gnome-extensions uninstall lokscrn@10sinan.github.io`

</details>

<details>
<summary><b>Development</b></summary>

- `extension/` the extension, `po/` translations
- `npm test` motion, layout and what the island shows
- `npm run test:session` locks and unlocks throwaway GNOME sessions with a fake login service. Set `PACK=dist/….zip` to test the built package, `DAMLA=…` to test with another copy of Damla.
- `npm run pack` builds the package into `dist/` and checks it
- `tools/session/demo.sh` films the pictures on this page again, in throwaway sessions

</details>

Found a problem? [Report it](https://github.com/10sinan/lokscrn/issues) with the output of `journalctl --user -b | grep lokscrn`. · [GPL-3.0](LICENSE)
