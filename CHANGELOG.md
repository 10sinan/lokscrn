# Changelog

## Unreleased

- **Light from the music:** the main colour of the cover spreads out of the island and tints the whole blurred desktop. The next song's colour spreads over it. The picture behind the clock does not get brighter, and with a grey cover or without music nothing changes.
- **Live password:** what you type drops into the field. A wrong password falls out of the island on both sides, the right one becomes a check mark. Unlocking takes no longer, and the island does not grow while you type.
- Each has a switch in the settings.

## 0.4.0

- **What changes while the screen is locked no longer jumps.** A new minute: only the digits that changed move. The next song: cover and title make way for the new ones. A new notification: the island pulses once and the number rolls. The pause button and, when you seek, the line of the song move too.
- *Animation speed* now also counts for what moves inside the island and for the music card.

## 0.3.0

- **Point at the playing song and the island opens into a small card:** cover, title and artist, how far the song is, and buttons for the previous and the next song. It closes when the pointer leaves, a key is pressed or the screen goes dark.
- A click on the open card does not open the password field. A click anywhere else and every key still do.
- Fixed: locked while Damla's island was open, unlocking blew the island up to that size again before it jumped back to the small one.

## 0.2.0

- **The island tells you more while the screen is locked:** the apps with new notifications and how many there are, the playing song with a pause button, the battery when the charger is plugged in or out and when it runs low. Each can be switched off.
- Notifications never show their text, and apps that GNOME keeps off the lock screen stay off it.
- New setting *Stay on while charging*, off by default: the locked screen does not go dark while the charger is plugged in.
- While music plays, a date that belongs in the island moves below the clock.
- **Matches [Damla](https://github.com/10sinan/damla):** its accent colour and its language, if that version of Damla passes them on. Can be switched off.
- Fixed: GNOME's own media buttons could still be clicked on the lock screen although they were not drawn.

## 0.1.0

First release. GNOME Shell 50 only.

- The desktop stays in place; the blur spreads out of the centre island and the clock flies to the middle.
- The island shows the date while locked and opens into the password field when a key is pressed.
- Starts from the island of [Damla](https://github.com/10sinan/damla) if it is there, otherwise from the panel clock.
- Settings: clock size and layout, where the date goes, blur strength, animation speed.
- English and Turkish.
- If Lokscrn cannot draw its screen, GNOME's own lock screen shows instead; the session stays locked.
