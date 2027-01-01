// Everything drawn on the lock screen. It lives inside GNOME's own unlock dialog, so it
// can never outlast it: when GNOME destroys the dialog the scene is gone too.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import GnomeDesktop from 'gi://GnomeDesktop';
import Graphene from 'gi://Graphene';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {formatDateWithCFormatString} from 'resource:///org/gnome/shell/misc/dateUtils.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {MusicCard} from './card.js';
import {DigitRoll} from './digits.js';
import {LiveDots} from './dots.js';
import {Glow} from './glow.js';
import * as M from './motion.js';
import {RevealEffect} from './reveal.js';
import {IslandRow} from './row.js';
import {liveIsland} from './source.js';
import {Status} from './status.js';

const BRIGHTNESS = 0.56;
const GUARD_MS = 400;       // an animation the compositor stopped drawing is finished this late at most
const DWELL_MS = 200;       // the pointer stays on the island this long before the music card opens
const LEAVE_MS = 300;       // and may be off the card this long before it closes

/** Move an actor to another parent. Clutter drops the keyboard focus on the way: put it back. */
function move(actor, parent, index) {
    const focus = global.stage.key_focus;
    const focused = focus && actor.contains(focus);
    actor.get_parent()?.remove_child(actor);
    parent.insert_child_at_index(actor, index);
    if (focused)
        focus.grab_key_focus();
}

export class Scene {
    constructor({island, picture, settings}) {
        this._island = island;
        this._picture = picture;        // null: GNOME's blurred wallpaper is used instead
        this._settings = settings;
        this._date = settings.get_string('date-position');
        this._stack = settings.get_string('clock-layout') === 'stack' ? 1 : 0;
        this._size = M.clockSize(settings.get_string('clock-size'), Main.layoutManager.primaryMonitor, this._date === 'beside');
        this._blur = settings.get_int('blur-strength');
        this._speed = settings.get_int('animation-speed') / 100;
        this._state = {reveal: 0, clock: 0, shrink: 0, row: 0, date: 0, pulse: 0};
        this._open = 0;                 // password field, 0..1
        this._saved = [];
    }

    get attached() {
        return !!this._root;
    }

    /** Build the actors inside `dialog` and take GNOME's own clock etc. off screen. */
    attach(dialog) {
        if (this._root)
            return;
        this._dialog = dialog;
        const stage = {width: global.stage.width, height: global.stage.height};
        this._scale = St.ThemeContext.get_for_stage(global.stage).scale_factor;

        this._backdrop = new Clutter.Actor({name: 'lokscrnBackdrop', ...stage});
        if (this._picture)
            this._buildBackdrop(stage);
        dialog.insert_child_above(this._backdrop, dialog._backgroundGroup);
        this._root = new Clutter.Actor({name: 'lokscrnScene', ...stage});
        dialog.add_child(this._root);
        this._root.connect('destroy', () => this._forget());

        this._buildClock();
        this._buildIsland();
        this._hideStock();
        this._wall = new GnomeDesktop.WallClock({time_only: true});
        this._wallId = this._wall.connect('notify::clock', () => {
            this._updateTime(this._mayMove);
            this._render();
        });
        this._updateTime();
        this._buildGlow(stage);
        this._takePrompt();
        this._watchStatus();
        this._render();
    }

    /** Extras: without them the lock screen works just the same. */
    _watchStatus() {
        let status = null;
        const show = () => {
            if (!this._root || !status)
                return;
            this._row.update(status, this._state.row === 0);
            this._card.update(status);
            this._glow?.follow(status.music, status.between);
        };
        try {
            // GNOME empties its box while the dialog goes away, when half of our actors are gone already
            this._dialog.connect('destroy', () => this._dropStatus());
            status = this._status = new Status({box: this._dialog._notificationsBox, settings: this._settings, onChange: show});
            show();
        } catch (e) {
            logError(e, '[lokscrn] no status in the island');
        }
    }

    /** Small changes move only on a screen that rests and that somebody may be looking at. */
    get _mayMove() {
        return this._when === 'move';
    }

    /** 'move', 'now' (nobody would see it move) or 'later' (locking or unlocking is under way). */
    get _when() {
        const shield = Main.screenShield;
        if (!St.Settings.get().enable_animations || this._frozen || shield._shortLightbox.visible || shield._longLightbox.visible)
            return 'now';
        return this._state.clock === 1 && !this._timeline ? 'move' : 'later';
    }

    /** Whatever moves while the screen stays locked jumps to its end: it goes dark or is being unlocked. */
    settleDetails() {
        for (const moving of [this._roll, this._row, this._card, this._glow, this._live])
            moving?.finish();
    }

    /** Keep the island as it is: once GNOME leaves the lock screen, it no longer hides what the user keeps off it. */
    freeze() {
        this._frozen = true;
        this._glow?.stop();         // the picture stays as it is, in the middle of a change too
        this.settleDetails();
        this._waitCard(0);
        this._card?.freeze();
        this._dropStatus();
    }

    _dropStatus() {
        this._status?.destroy();
        this._status = null;
    }

    _buildBackdrop(stage) {
        this._sharp = new Clutter.Actor({...stage, content: this._picture.desktop});
        this._backdrop.add_child(this._sharp);
        const far = Math.hypot(Math.max(this._centerX(), stage.width - this._centerX()), stage.height);
        this._soft = Main.layoutManager.primaryMonitor.height * 0.236;
        this._reach = far + this._soft;
        this._cover = new Clutter.Actor({...stage, visible: false});
        const blurred = new St.Widget({...stage, content: this._picture.desktop});
        blurred.add_effect(new Shell.BlurEffect({
            brightness: BRIGHTNESS,
            radius: Math.round(this._blur * 1.2 * Main.layoutManager.primaryMonitor.height / 1080),
            mode: Shell.BlurMode.ACTOR,
        }));
        this._tinted = new Clutter.Actor(stage);       // the light from the music goes here, below the mask
        this._tinted.add_child(blurred);
        this._cover.add_child(this._tinted);
        this._backdrop.add_child(this._cover);
        this._picture.desktop = null;
    }

    /** Only over a picture of the desktop; the lock screen works just the same without. */
    _buildGlow(stage) {
        if (!this._tinted || !this._settings.get_boolean('ambient-light'))
            return;
        try {
            const m = Main.layoutManager.primaryMonitor, {rect} = this._island;
            const y = rect.y + rect.height / 2;
            const clockTop = m.y + m.height / 2 - 0.4 * this._size * this._stack - this._sizes[0][1] / 2;
            this._glow = new Glow({
                picture: this._tinted, area: stage, center: {x: this._centerX(), y}, reach: this._reach, soft: this._soft,
                light: {x: m.width * 0.32, y: Math.max(1, clockTop - y)}, host: this._root, speed: this._speed,
                when: () => this._when,
            });
        } catch (e) {
            logError(e, '[lokscrn] no light from the music');
        }
    }

    _centerX() {
        return this._island.rect.x + this._island.rect.width / 2;
    }

    _buildClock() {
        const px = this._size / this._scale;
        this._parts = ['', ':', ''].map(text => {
            const label = new St.Label({
                text, style_class: 'lokscrn-clock', style: `font-size: ${px}px;`,
                pivot_point: new Graphene.Point({x: 0.5, y: 0.5}),
            });
            this._root.add_child(label);
            return label;
        });
        this._roll = new DigitRoll({host: this._root, size: this._size, speed: this._speed, onFrame: () => this._render()});
        // also for a date in the island: it moves here when music takes its place
        const share = this._date === 'beside' ? 0.288 : 0.256;
        this._dateLabel = new St.Label({style_class: 'lokscrn-date', style: `font-size: ${px * share}px;`, opacity: 0});
        this._root.add_child(this._dateLabel);
    }

    _buildIsland() {
        const {colors, height} = this._island;
        this._colors = `background-color: ${colors.background}; border-color: ${colors.border};`;
        this._pill = new St.Widget({name: 'lokscrnIsland', style_class: 'lokscrn-island', clip_to_allocation: true});
        this._u = height / 28;
        this._dot = new St.Widget({style_class: 'lokscrn-dot', width: 6 * this._u, height: 6 * this._u});
        if (this._island.accent)
            this._dot.style = `background-color: ${this._island.accent};`;
        this._pill.add_child(this._dot);
        this._row = new IslandRow({
            host: this._pill, u: this._u, scale: this._scale, room: Math.min(300 * this._u, Main.layoutManager.primaryMonitor.width * 0.4),
            speed: this._speed, language: this._island.language, dateInIsland: this._date === 'island',
            mayMove: () => this._mayMove, onFrame: () => this._render(),
        });
        this._pill.add_child(this._row.actor);
        this._card = new MusicCard({
            host: this._pill, u: this._u, scale: this._scale, room: Main.layoutManager.primaryMonitor.width * 0.9,
            speed: this._speed, accent: this._island.accent, mayMove: () => this._mayMove, onFrame: () => this._render(),
        });
        this._pill.add_child(this._card.actor);
        this._pill.set({reactive: true, track_hover: true});
        this._pill.connect('motion-event', () => {
            this._pointerMoved();
            return Clutter.EVENT_PROPAGATE;
        });
        this._pill.connect('notify::hover', () => this._pointerCrossed());
        this._root.add_child(this._pill);
        if (this._picture?.face) {
            const b = this._picture.faceBox;
            this._face = new Clutter.Actor({x: b.x, y: b.y, width: b.width, height: b.height, content: this._picture.face});
            this._root.add_child(this._face);
            this._picture.face = null;
            this._still = new Clutter.Actor({x: b.x, y: b.y, width: b.width, height: b.height, content: this._picture.still});
            this._root.add_child(this._still);
            this._picture.still = null;
        }
        for (const part of this._parts)      // the clock flies in front of the island
            this._root.set_child_above_sibling(part, null);
    }

    // ---- music card ----

    /** One wait at a time: for opening or for closing the card. 0 just ends it. */
    _waitCard(ms, work) {
        if (this._cardId)
            GLib.source_remove(this._cardId);
        this._cardId = ms && GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
            this._cardId = 0;
            work();
            return GLib.SOURCE_REMOVE;
        });
    }

    /** Only the closed, resting island opens into the card; unlocking has a timeline too. */
    get _cardMayOpen() {
        return !!this._status?.music && this._open === 0 && this._state.row === 1 && !this._timeline &&
            this._pill.hover && !this._row.buttonHover;
    }

    /** Movement, not mere presence: a card that was closed does not come back by itself. */
    _pointerMoved() {
        if (this._card.wanted)
            return;
        if (!this._cardMayOpen)     // also on the pause button, which must not move away from under the pointer
            this._waitCard(0);
        else if (!this._cardId)
            this._waitCard(DWELL_MS, () => this._cardMayOpen && this._card.open(this._pill.width));
    }

    _pointerCrossed() {
        this._waitCard(0);
        if (!this._pill.hover && this._card.wanted)
            this._waitCard(LEAVE_MS, () => this._card.close());
    }

    closeCard() {
        this._waitCard(0);
        this._card?.close();
    }

    _hideStock() {
        const d = this._dialog;
        const keep = (actor, prop, value) => {
            this._saved.push([actor, prop, actor[prop]]);
            actor[prop] = value;
        };
        keep(d._clock, 'opacity', 0);
        if (this._cover)
            keep(d._backgroundGroup, 'visible', false);
        // Really hidden, not see-through: its media buttons would still take clicks and the keyboard.
        // GNOME shows it again through this method whenever there is news.
        const box = d._notificationsBox;
        box._updateVisibility = () => {
            box.hide();
            this._status?.refresh();
        };
        box.hide();
        this._showNews = () => {
            delete box._updateVisibility;
            box._updateVisibility();
        };
    }

    /**
     * GNOME's password box moves into the island as it is: it still belongs to the dialog,
     * which creates, fills and destroys it. We never look at what is typed.
     */
    _takePrompt() {
        const d = this._dialog, box = d._promptBox;
        const progress = d._setTransitionProgress, ensure = d._ensureAuthPrompt;
        // whatever goes wrong from here on, the box must go back: root.destroy() would take it along
        this._unhook = () => {
            for (const id of sizeIds)
                box.disconnect(id);
            delete d._setTransitionProgress;
            delete d._ensureAuthPrompt;
            box.set({x: 0, y: 0, opacity: 255, translation_x: 0});
            move(box, d._stack, 0);
            for (const undo of this._promptUndo ?? [])
                undo();
        };
        // messages, choices and the like change its size at any time
        const sizeIds = ['notify::width', 'notify::height'].map(s => box.connect(s, () => this._renderSoon()));
        move(box, this._pill, -1);

        d._setTransitionProgress = value => {
            progress.call(d, value);
            d._clock.opacity = 0;
            box.set({scale_x: 1, scale_y: 1, translation_y: 0});
            this._open = value;
            if (value > 0)
                this.closeCard();
            this._render();
        };
        d._ensureAuthPrompt = () => {
            const before = d._authPrompt;
            ensure.call(d);
            if (d._authPrompt !== before)
                this._stylePrompt(d._authPrompt);
        };
        if (d._authPrompt)
            this._stylePrompt(d._authPrompt);
        this._open = d._adjustment.value;
    }

    /** Not during layout, where sizes must not be changed. */
    _renderSoon() {
        this._laterId ||= global.compositor.get_laters().add(Meta.LaterType.BEFORE_REDRAW, () => {
            this._laterId = 0;
            if (this._fit)
                this._fit();
            else
                this._render();
            return GLib.SOURCE_REMOVE;
        });
    }

    /** Leave only the field and its messages; follow GNOME's "wrong password" shake. */
    _stylePrompt(prompt) {
        const {_userWell: user, _message: message, cancelButton: cancel} = prompt;
        const spacer = prompt._capsLockWarningLabel.get_previous_sibling();     // keeps a line free for Caps Lock
        prompt.add_style_class_name('lokscrn-prompt');
        user.hide();
        cancel.hide();
        spacer.add_style_class_name('lokscrn-nothing');
        const fit = () => {
            const text = message.visible && message.opacity > 0;
            if (!text && message.visible)
                message.hide();         // GNOME shows it again itself when there is one
            this._render();
        };
        const ids = [
            [message, message.connect('notify::opacity', fit)],
            // shown before its text is set, or for an empty text (password accepted): look again when that is done
            [message, message.connect('notify::visible', () => this._renderSoon())],
            [prompt._capsLockWarningLabel, prompt._capsLockWarningLabel.connect('notify::height', () => this._render())],
        ];
        for (const entry of [prompt._passwordEntry, prompt._textEntry]) {
            ids.push([entry, entry.connect('notify::translation-x', () => {
                this._shake = entry.translation_x * 2;
                this._render();
            })]);
        }
        this._fit = fit;
        prompt.connect('destroy', () => {
            if (this._fit === fit)
                this._fit = null;
        });
        fit();
        const live = this._watchPassword(prompt);
        this._promptUndo = [() => {
            live?.destroy();
            this._fit = null;
            if (this._dialog._authPrompt !== prompt)
                return;
            for (const [object, id] of ids)
                object.disconnect(id);
            prompt.remove_style_class_name('lokscrn-prompt');
            spacer.remove_style_class_name('lokscrn-nothing');
            user.show();
            cancel.show();
            message.show();
        }];
    }

    /** An extra: without it the field works just the same. */
    _watchPassword(prompt) {
        try {
            this._live = new LiveDots({
                prompt, pill: this._pill, root: this._root, box: this._dialog._promptBox, u: this._u, scale: this._scale,
                speed: this._speed, accent: this._island.accent, settings: this._settings,
                mayMove: () => this._mayMove, onFrame: () => this._renderSoon(),
            });
        } catch (e) {
            logError(e, '[lokscrn] no live password');
            this._live = null;
        }
        return this._live;
    }

    _dateTexts(now) {
        const lang = this._island.language;     // Damla has a language of its own
        if (lang) {
            const text = parts => now.toLocaleDateString(lang, parts);
            const day = {day: 'numeric', month: 'long'};
            return {full: text({weekday: 'long', ...day}), day: text(day), weekday: text({weekday: 'long'})};
        }
        const format = Shell.util_translate_time_string('%A %B %-d');     // as on GNOME's lock screen
        return {
            full: formatDateWithCFormatString(now, format),
            day: formatDateWithCFormatString(now, M.withoutWeekday(format)),
            weekday: formatDateWithCFormatString(now, '%A'),
        };
    }

    _updateTime(animate = false) {
        this._roll.finish();
        const before = this._parts.map(part => part.text), widths = this._sizes?.map(s => s[0]);
        M.splitTime(this._wall.clock).forEach((text, i) => (this._parts[i].text = text));
        const {full, day, weekday} = this._dateTexts(new Date());
        this._row.setDate(full);
        this._dateLabel.text = this._date === 'beside' ? `${day}\n${weekday}` : full;
        const natural = a => a.get_preferred_size().slice(2);
        this._sizes = this._parts.map(natural);
        this._dateSize = natural(this._dateLabel);
        this._widthsBefore = null;
        if (animate && before[1] && before[1] === this._parts[1].text && before.some((text, i) => text !== this._parts[i].text)) {
            this._widthsBefore = widths;
            this._roll.start([0, 2].map(i => ({
                label: this._parts[i], before: before[i], widthBefore: widths[i], width: this._sizes[i][0],
            })));
        }
    }

    _render() {
        if (!this._root)
            return;
        const {reveal, clock, shrink, row, date, pulse} = this._state;
        const m = Main.layoutManager.primaryMonitor;

        if (this._cover) {
            this._cover.visible = reveal > 0;
            if (reveal < 1 && !this._mask) {
                this._mask = new RevealEffect();
                this._cover.add_effect(this._mask);
                this._mask.setUniform('area', this._cover.width, this._cover.height);
                this._mask.setUniform('center', this._centerX(), this._island.rect.y + this._island.rect.height / 2);
                this._mask.setUniform('soft', this._soft);
            } else if (reveal >= 1 && this._mask) {
                this._cover.remove_effect(this._mask);   // nothing left to mask: draw it plainly
                this._mask = null;
            }
            this._mask?.setUniform('radius', reveal * this._reach);
        } else {
            this._dialog._backgroundGroup.opacity = 255 * reveal;
        }

        // island
        const u = this._u, pad = 12 * u, box = this._dialog._promptBox, open = this._open, card = this._card.progress;
        const [, , promptWidth, promptHeight] = box.get_preferred_size();
        const rect = M.islandRect({
            source: this._island.rect, height: this._island.height, shrink, pulse: pulse + this._row.pulse / 2,
            row, rowWidth: this._row.width, card, cardSize: this._card.size, open, prompt: {width: promptWidth + 2 * pad, height: promptHeight + 2 * pad}, bounds: m,
        });
        box.set_position(Math.round((rect.width - promptWidth) / 2), Math.round(pad));
        box.opacity = 255 * Math.min(1, Math.max(0, open * 2 - 1)) * (1 - (this._live?.taken ?? 0));
        this._pill.set_position(Math.round(rect.x + (this._shake ?? 0)), Math.round(rect.y));
        this._pill.set_size(Math.round(rect.width), Math.round(rect.height));
        const radius = Math.round(Math.min(26 * this._u, rect.height / 2) / this._scale);
        if (radius !== this._radius)
            this._pill.style = `${this._colors} border-radius: ${this._radius = radius}px;`;
        const closed = Math.max(0, 1 - open * 2.5), rowX = (rect.width - this._row.width) / 2;
        // how much is left of the closed island; none of it shows through the check mark
        const plain = closed * Math.max(0, 1 - card * 2.5) * (1 - (this._live?.covering ?? 0));
        const height = card ? this._island.height : rect.height;    // the row stays at the top of the card
        const dot = this._row.place(Math.round(height), row > 0 ? plain : 0);
        this._row.actor.set_position(Math.round(rowX), Math.round((1 - row) * 16 * u));
        this._row.actor.opacity = 255 * plain * Math.min(1, Math.max(0, row * 1.5 - 0.5));
        this._dot.set_position(M.mix((rect.width - 6 * u) / 2, rowX + dot.x, row), (height - 6 * u) / 2);
        this._dot.opacity = 255 * plain * M.mix(1, dot.opacity, Math.min(1, row)) * (this._face ? Math.min(1, shrink * 2) : 1);
        const cardX = Math.round((rect.width - this._card.size.width) / 2), cover = this._row.coverPlace;
        this._card.actor.set_position(cardX, 0);
        this._row.coverShown = !card;
        this._card.place(closed, cover && {...cover, x: rowX + cover.x - cardX});
        if (this._face)
            this._face.opacity = 255 * Math.max(0, 1 - shrink * 4);
        if (this._still)            // the real clock, until ours takes off
            this._still.visible = shrink === 0;

        this._live?.place({open, left: reveal, width: Math.round(rect.width), height: Math.round(rect.height)});

        // clock and the date next to it
        const size = this._size, from = this._island.clock;
        const beside = this._date === 'beside' ? date : 0;
        const small = from ? from.height / this._sizes[1][1] : 14 * u / size;
        const layout = M.clockLayout({
            size, widths: this._sizes.map((s, i) => M.mix(this._widthsBefore?.[i] ?? s[0], s[0], M.easeInOut(this._roll.done))), stack: this._stack, progress: clock,
            center: {x: m.x + m.width / 2, y: m.y + m.height / 2},
            start: {
                x: from ? from.x + from.width / 2 : this._centerX(),
                y: from ? from.y + from.height / 2 : this._island.rect.y + this._island.rect.height / 2,
                scale: small,
            },
            beside, besideWidth: this._dateSize[0],
        });
        layout.parts.forEach((p, i) => {
            const label = this._parts[i], [w, h] = this._sizes[i];
            label.set_position(Math.round(p.x - w / 2), Math.round(p.y - h / 2));
            label.set_scale(p.scale, p.scale);
            label.opacity = 255 * p.opacity;
        });
        this._roll.place();
        const [w, h] = this._dateSize, there = date * (this._date === 'island' ? this._row.below : 1), away = 1 - there;
        if (this._date === 'beside')
            this._dateLabel.set_position(Math.round(layout.right + layout.gap - away * size * 0.5), Math.round(m.y + m.height / 2 - h / 2));
        else
            this._dateLabel.set_position(Math.round(layout.centerX - w / 2), Math.round(layout.below - away * size * 0.3 - h / 2));
        this._dateLabel.opacity = Math.round(255 * Math.min(1, Math.max(0, there * 1.4 - 0.4)));
    }

    // ---- motion ----

    _run(ms, step, done) {
        this._stop();
        const finish = () => {
            this._stop();
            try {
                step(1);
            } finally {
                done?.();
            }
        };
        ms = St.Settings.get().enable_animations ? ms / this._speed * St.Settings.get().slow_down_factor : 0;
        if (!ms) {
            finish();
            return;
        }
        this._finish = finish;
        this._timeline = new Clutter.Timeline({actor: this._root, duration: ms});
        this._timeline.connect('new-frame', t => step(t.get_progress()));
        this._timeline.connect('completed', finish);
        this._timeline.start();
        this._guard = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms + GUARD_MS, () => {
            this._guard = 0;
            finish();
            return GLib.SOURCE_REMOVE;
        });
    }

    /**
     * Keep the picture still until frames come regularly, then call `next`. `next` starts the
     * real animation: finishNow() during the wait goes through it, so that its `done` is called.
     */
    _whenSettled(onFrame, next) {
        this._stop();
        if (!St.Settings.get().enable_animations) {
            next();
            return;
        }
        const settled = M.settleDetector();
        const timeline = new Clutter.Timeline({actor: this._root, duration: M.WAIT_MAX_MS});
        const go = () => {
            if (this._timeline !== timeline)    // the last frame may already have started it
                return;
            this._stop();
            next();
        };
        this._finish = () => {
            go();
            this._finish?.();
        };
        let last = GLib.get_monotonic_time();
        timeline.connect('new-frame', () => {
            const now = GLib.get_monotonic_time(), gap = (now - last) / 1000;
            last = now;
            onFrame?.();
            if (settled(gap))
                go();
        });
        timeline.connect('completed', go);
        this._timeline = timeline;
        timeline.start();
        this._guard = GLib.timeout_add(GLib.PRIORITY_DEFAULT, M.WAIT_MAX_MS + GUARD_MS, () => {
            this._guard = 0;
            go();
            return GLib.SOURCE_REMOVE;
        });
    }

    /** Drop the running animation where it is, without its `done`. */
    _stop() {
        if (this._guard)
            GLib.source_remove(this._guard);
        this._guard = 0;
        this._finish = null;
        this._timeline?.stop();
        this._timeline = null;
    }

    /** Jump to the end of whatever is running. */
    finishNow() {
        this._finish?.();
    }

    lock(done) {
        this._run(M.LOCK_MS, p => {
            this._state = M.lockFrame(p * M.LOCK_MS, this._date);
            if (p >= 1)
                this._settle();
            this._render();
            if (p >= 1)
                this._glow?.ready();
        }, done);
    }

    /** Locked without an animation (idle, suspend, screen already dark). */
    showLocked() {
        this._stop();
        this._state = M.lockFrame(M.LOCK_MS, this._date);
        this._settle();
        this._render();
        this._glow?.appear();
    }

    _settle() {
        this._sharp?.destroy();     // from here on only the blurred picture is left
        this._sharp = null;
        this._face?.destroy();
        this._still?.destroy();
        this._face = this._still = null;
    }

    /**
     * Damla comes back closed, even if it was open when the screen was locked, and is still
     * growing while we move: go where it is now, not where it was.
     */
    _followIsland() {
        const live = liveIsland();
        if (!live)
            return;
        this._island.rect = live.rect;
        this._island.clock = live.clock ?? this._island.clock;
    }

    /**
     * GNOME turns the other extensions back on right now, which keeps it from drawing for up to
     * half a second. Nobody sees that while the picture stands still, so move only afterwards.
     */
    unlock(done, onFrame) {
        this._settle();
        this.settleDetails();
        this._waitCard(0);
        this._card.freeze();
        const wait = () => {
            onFrame?.();
            if (this._live?.advance())      // the check mark begins while we wait
                this._render();
        };
        this._whenSettled(wait, () => {
            const from = {...this._state}, open = this._open, card = this._card.progress;
            this._run(M.UNLOCK_MS, p => {
                this._followIsland();
                const f = M.unlockFrame(p);
                for (const key of ['reveal', 'clock', 'shrink', 'row', 'date'])
                    this._state[key] = from[key] * f[key];
                this._state.pulse = 0;
                this._open = open * f.date;
                this._card.progress = card * f.date;
                this._live?.advance();
                this._render();
                onFrame?.();
            }, done);
        });
    }

    // ---- end ----

    _forget() {
        this._stop();
        this._dropStatus();
        this._waitCard(0);
        this._roll?.stop();
        this._glow?.stop();
        this._card?.destroy();
        this._row?.destroy();
        this._live?.stop();
        this._live = null;
        if (this._laterId)
            global.compositor.get_laters().remove(this._laterId);
        this._laterId = 0;
        if (this._wallId)
            this._wall.disconnect(this._wallId);
        this._wallId = 0;
        this._wall?.run_dispose();
        this._wall = this._root = this._backdrop = this._cover = this._sharp = this._face = this._still = this._mask = null;
        this._tinted = this._glow = null;
    }

    /** Give GNOME's own lock screen back (error, or the extension was turned off while locked). */
    detach() {
        if (!this._root)
            return;
        this._unhook?.();
        this._showNews?.();
        for (const [actor, prop, value] of this._saved)
            actor[prop] = value;
        this._dialog._backgroundGroup.opacity = 255;
        const {_backdrop: backdrop, _root: root} = this;
        root.destroy();
        backdrop.destroy();
        this._dialog._setTransitionProgress(this._dialog._adjustment.value);
    }
}
