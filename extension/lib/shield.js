// Hooks the scene into GNOME's lock screen (Main.screenShield).
//
// GNOME still does all the locking, unlocking and password checking. Only its curtain
// movement is replaced. Every hook calls the original, and an error in our code only ever
// removes the scene: it must never stop the screen from being locked.
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';

import {Scene} from './scene.js';
import {capture, findIsland} from './source.js';

const HOLD_MS = 10000;      // after locking by hand the screen stays on until this much inactivity

export class ShieldHooks {
    constructor(settings) {
        this._settings = settings;
        this._shield = Main.screenShield;
        this._scene = null;
        this._undo = [];
        this._holdId = 0;
        if (this._shield)
            this._install();
    }

    get busy() {
        return !!this._scene;
    }

    /** Replace a method on one object only; undone by destroy(). */
    _wrap(object, name, make) {
        const own = Object.hasOwn(object, name) ? object[name] : null;
        const original = object[name];
        const mine = make((...args) => original.apply(object, args));
        object[name] = mine;
        this._undo.push(() => {
            if (object[name] !== mine)
                return;
            if (own)
                object[name] = own;
            else
                delete object[name];
        });
    }

    _install() {
        const shield = this._shield, group = shield._lockDialogGroup;

        this._wrap(shield, 'activate', original => animate => {
            if (Main.sessionMode.currentMode !== 'unlock-dialog' && !Main.sessionMode.isGreeter) {
                if (this._scene)            // locked again while still unlocking: finish that first
                    this._drop();
                this._try(() => this._begin());
            }
            original(animate);
        });

        this._wrap(shield, '_resetLockScreen', original => params => {
            const ready = this._scene && shield._dialog && shield._lockScreenState === MessageTray.State.HIDDEN;
            if (ready)
                this._try(() => this._scene.attach(shield._dialog));
            original(params);
            if (ready && !params.animateLockScreen)
                this._try(() => this._scene?.showLocked());
        });

        // the curtain: down = lock, up = unlock
        this._wrap(group, 'ease', original => params => {
            if (!this._scene?.attached || params.translation_y === undefined)
                return original(params);
            const down = params.translation_y === 0;
            group.translation_y = 0;
            let called = false;
            const done = () => {
                if (called)
                    return;
                called = true;
                params.onComplete?.();
                if (!down)
                    this._end();
            };
            if (!this._try(() => down ? this._scene.lock(done) : this._scene.unlock(done, () => this._stayOnTop())))
                done();
            return undefined;
        });

        // GNOME slides the curtain up twice when unlocking; only the second one is ours
        this._wrap(shield, '_hideLockScreen', original => animate => {
            if (!this._scene?.attached) {
                original(animate);
                return;
            }
            if (shield._lockScreenState === MessageTray.State.HIDDEN)
                return;
            shield._lockScreenState = MessageTray.State.HIDING;
            shield._hideLockScreenComplete();
            shield._showPointer();
        });

        this._wrap(shield, '_continueDeactivate', original => animate => {
            this._clearHold();
            // stay above the desktop that is about to come back until the blur is gone
            if (this._scene?.attached) {
                this._stayOnTop();
                group.style = 'background-color: transparent;';     // the desktop shows below the blur
            }
            original(animate);
        });

        // GNOME turns the screen black 0.3 s after locking by hand: wait for inactivity
        this._wrap(shield, '_activateFade', original => (lightbox, time) => {
            if (!this._scene?.attached || lightbox !== shield._shortLightbox || time === 0) {
                original(lightbox, time);
                return;
            }
            if (shield.active)      // late timer: we already went dark for sleep, and may be awake again
                return;
            this._clearHold();
            this._holdFade = () => original(lightbox, time);
            this._holdId = shield.idleMonitor.add_idle_watch(HOLD_MS, () => {
                const fade = this._holdFade;
                this._clearHold();
                fade?.();
            });
        });

        // going to sleep: no animation and no waiting, GNOME delays sleep until we are done
        const sleepId = shield._loginManager.connect('prepare-for-sleep', (_m, aboutToSuspend) => {
            if (!aboutToSuspend || !this._scene)
                return;
            this._try(() => this._scene?.finishNow());
            this._clearHold();
            if (!shield.active)
                shield._activateFade(shield._shortLightbox, 0);
        });
        this._undo.push(() => shield._loginManager.disconnect(sleepId));

        const monitorsId = Main.layoutManager.connect('monitors-changed', () => this._drop());
        this._undo.push(() => Main.layoutManager.disconnect(monitorsId));
    }

    _begin() {
        const shield = this._shield, island = findIsland();
        let picture = null;
        try {
            picture = capture(island, [shield._longLightbox, shield._shortLightbox]);
        } catch (e) {
            logError(e, '[lokscrn] no picture of the desktop, using the wallpaper');
        }
        this._scene = new Scene({island, picture, settings: this._settings});
        // above the panel, so that its status icons are neither seen nor clickable
        Main.layoutManager.uiGroup.set_child_above_sibling(shield.actor, Main.layoutManager.panelBox);
    }

    /** Other extensions put their actors back on top while we are still unlocking. */
    _stayOnTop() {
        const ui = Main.layoutManager.uiGroup;
        if (ui.get_last_child() !== this._shield.actor)
            ui.set_child_above_sibling(this._shield.actor, null);
    }

    _end() {
        this._clearHold();
        this._scene?.detach();
        this._scene = null;
        this._shield._lockDialogGroup.style = null;
        Main.layoutManager.uiGroup.set_child_below_sibling(this._shield.actor, Main.layoutManager.panelBox);
    }

    /** Fall back to GNOME's own lock screen, keeping the session locked. */
    _drop() {
        const scene = this._scene, fade = this._holdFade;
        if (!scene)
            return;
        try {
            scene.finishNow();      // GNOME is waiting for the curtain to arrive
        } catch (e) {
            logError(e, '[lokscrn]');
        }
        try {
            this._end();
        } catch (e) {
            this._scene = null;
            logError(e, '[lokscrn]');
        }
        if (Main.sessionMode.currentMode === 'unlock-dialog')
            fade?.();
    }

    _try(work) {
        try {
            work();
            return true;
        } catch (e) {
            logError(e, '[lokscrn] falling back to the normal lock screen');
            this._drop();
            return false;
        }
    }

    _clearHold() {
        if (this._holdId)
            this._shield.idleMonitor.remove_watch(this._holdId);
        this._holdId = 0;
        this._holdFade = null;
    }

    destroy() {
        this._drop();
        for (const undo of this._undo.reverse())
            undo();
        this._undo = [];
    }
}
