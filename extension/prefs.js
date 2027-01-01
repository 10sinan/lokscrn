import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences, gettext as _} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class LokscrnPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage();
        window.add(page);

        const clock = new Adw.PreferencesGroup({title: _('Clock and date')});
        page.add(clock);
        clock.add(this._choice(settings, 'clock-size', _('Clock size'),
            [['small', _('Small')], ['medium', _('Medium')], ['large', _('Large')]]));
        clock.add(this._choice(settings, 'clock-layout', _('Clock layout'),
            [['row', _('Side by side')], ['stack', _('Stacked')]]));
        clock.add(this._choice(settings, 'date-position', _('Date'),
            [['island', _('In the island')], ['below', _('Below the clock')], ['beside', _('Next to the clock')]]));

        const island = new Adw.PreferencesGroup({title: _('Island')});
        page.add(island);
        island.add(this._switch(settings, 'show-notifications', _('Notifications'),
            _('App icons and a number, never the text. Leaves out apps that GNOME keeps off the lock screen.')));
        island.add(this._switch(settings, 'show-music', _('Music'), _('The playing song, with a pause button. Point at it for more.')));
        island.add(this._switch(settings, 'show-battery', _('Battery'),
            _('When the charger is plugged in or out, and when the battery is low')));

        const screen = new Adw.PreferencesGroup({title: _('Screen')});
        page.add(screen);
        screen.add(this._switch(settings, 'stay-on-charging', _('Stay on while charging'),
            _('The locked screen does not go dark while the charger is plugged in')));

        const look = new Adw.PreferencesGroup({
            title: _('Look and motion'),
            description: _('Changes show the next time the screen is locked.'),
        });
        page.add(look);
        look.add(this._slider(settings, 'blur-strength', _('Blur strength'), 50, 100));
        look.add(this._slider(settings, 'animation-speed', _('Animation speed (%)'), 50, 200));
        look.add(this._switch(settings, 'ambient-light', _('Light from the music'),
            _('The colour of the cover spreads over the blurred desktop')));
        look.add(this._switch(settings, 'live-password', _('Live password'),
            _('The dots drop in, fall when the password is wrong and become a check mark when it is right')));
        look.add(this._switch(settings, 'follow-damla', _('Match Damla'),
            _('Use the colours and the language of the Damla extension, if it is on')));
    }

    _choice(settings, key, title, options) {
        const row = new Adw.ComboRow({title, model: Gtk.StringList.new(options.map(o => o[1]))});
        const sync = () => (row.selected = Math.max(0, options.findIndex(o => o[0] === settings.get_string(key))));
        sync();
        settings.connect(`changed::${key}`, sync);
        row.connect('notify::selected', () => settings.set_string(key, options[row.selected][0]));
        return row;
    }

    _switch(settings, key, title, subtitle) {
        const row = new Adw.SwitchRow({title, subtitle});
        settings.bind(key, row, 'active', Gio.SettingsBindFlags.DEFAULT);
        return row;
    }

    _slider(settings, key, title, lower, upper) {
        const row = Adw.SpinRow.new_with_range(lower, upper, 5);
        row.title = title;
        settings.bind(key, row, 'value', Gio.SettingsBindFlags.DEFAULT);
        return row;
    }
}
