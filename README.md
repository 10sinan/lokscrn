<div align="center">

# Lokscrn

### Lock the screen right where it is.

Your desktop stays in place and blurs. The clock flies to the centre. You type your password into the island at the top.

![GNOME Shell 50](https://img.shields.io/badge/GNOME_Shell-50-4a86cf?style=flat-square&logo=gnome&logoColor=white) ![License](https://img.shields.io/badge/license-GPL--3.0-5ee6b5?style=flat-square)

<img src="docs/img/demo.gif" width="840" alt="The screen locks, a password is typed and the desktop comes back">

</div>

<table>
<tr>
<td width="50%" align="center"><img src="docs/img/locked.png" alt="Locked screen: the clock in the centre, the date in the island"><br><sub>While locked, the island shows the date.</sub></td>
<td width="50%" align="center"><img src="docs/img/password.png" alt="The island has opened and holds the password field"><br><sub>Press a key and it opens into the password field.</sub></td>
</tr>
</table>

## Install

Requires GNOME Shell **50**.

1. Download `lokscrn@10sinan.github.io.shell-extension.zip` from the [latest release](https://github.com/10sinan/lokscrn/releases/latest).
2. Install it from the folder you downloaded it to:

   ```bash
   gnome-extensions install --force lokscrn@10sinan.github.io.shell-extension.zip
   ```

3. Log out and back in, then turn it on:

   ```bash
   gnome-extensions enable lokscrn@10sinan.github.io
   ```

Press <kbd>Super</kbd>+<kbd>L</kbd> to try it. To update, repeat step 2 with the new zip, then log out and back in.

To remove it: `gnome-extensions uninstall lokscrn@10sinan.github.io`

## Settings

In the Extensions app, or with `gnome-extensions prefs lokscrn@10sinan.github.io`:

| Setting | Options |
|---|---|
| Clock size | small, **medium**, large |
| Clock layout | **side by side**, stacked |
| Date | **in the island**, below the clock, next to the clock |
| Blur strength | 50–100 (**60**) |
| Animation speed | 50–200% (**100%**) |

Defaults are in bold. If animations are turned off in GNOME, the screen locks without them.

With [Damla](https://github.com/10sinan/damla) installed, everything starts from its centre island, as in the pictures. Without it, everything starts from the panel clock.

## Good to know

- **GNOME does the locking and checks the password.** Lokscrn only changes the look and never reads what you type.
- **If Lokscrn cannot draw its screen, or the monitors change while locked,** GNOME's own lock screen shows instead, including its notifications if you allow them there. The session stays locked.
- **What you see behind the clock is your blurred desktop.** Text of normal size cannot be read, but the position and colours of windows can be made out.
- **Notifications, media controls and the top bar are not shown on the lock screen.** That includes the keyboard layout, accessibility and quick settings menus. Switching the layout with the keyboard still works.
- **If the computer goes to sleep within a second or two of unlocking,** the desktop may be visible for a moment on waking. The session is locked all the same.
- **After locking by hand,** the screen goes dark once nothing has been touched for 10 seconds.

Found a problem? [Report it](https://github.com/10sinan/lokscrn/issues). The output of `journalctl --user -b | grep lokscrn` helps a lot.

## Development

- `extension/` the extension, `po/` translations
- `npm test` motion and layout calculations
- `npm run test:session` locks and unlocks throwaway GNOME sessions with a fake login service. Set `PACK=dist/….zip` to test the built package.
- `npm run pack` builds the package into `dist/` and checks it
- `tools/session/demo.sh` films the pictures on this page again

License: [GPL-3.0](LICENSE)
