# Lokscrn

A GNOME Shell 50 extension that locks the screen in place: the desktop stays where it is and
blurs, spreading out of the centre island of Damla (or the panel
clock when Damla is not there). The clock flies to the middle, the island shows the date and
opens into the password field.

GNOME still does the locking and checks the password. If anything here fails, the extension
withdraws and GNOME's own lock screen shows; the session stays locked.

- `extension/` the extension, `po/` translations
- `npm test` motion and layout calculations
- `npm run test:session` locks and unlocks throwaway GNOME sessions with a fake login service
