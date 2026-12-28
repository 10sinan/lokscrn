import GLib from 'gi://GLib';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {ShieldHooks} from './lib/shield.js';

const GRACE_MS = 1000;

export default class LokscrnExtension extends Extension {
    enable() {
        // GNOME turns extensions off and straight on again while locking (it does so for all
        // that were loaded after one that is not allowed on the lock screen). Keep going then.
        if (this._graceId) {
            GLib.source_remove(this._graceId);
            this._graceId = 0;
            return;
        }
        this._hooks = new ShieldHooks(this.getSettings());
    }

    // Runs on the lock screen too (session mode "unlock-dialog"): that is what it draws.
    disable() {
        if (!this._hooks?.busy) {
            this._teardown();
            return;
        }
        if (this._graceId)
            return;
        this._graceId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, GRACE_MS, () => {
            this._graceId = 0;
            this._teardown();
            return GLib.SOURCE_REMOVE;
        });
    }

    _teardown() {
        this._hooks?.destroy();
        this._hooks = null;
    }
}
