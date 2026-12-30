import GObject from 'gi://GObject';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';

const Policy = GObject.registerClass(class extends MessageTray.NotificationPolicy {
    get showInLockScreen() { return this.shown; }
});

// news(app, icon, shown on the lock screen?): one more notification from that app
const sources = new Map();
globalThis.news = (app, icon = 'mail-unread-symbolic', shown = true) => {
    let source = sources.get(app);
    if (!source) {
        const policy = new Policy();
        policy.shown = shown;
        source = new MessageTray.Source({title: app, iconName: icon, policy});
        source.connect('destroy', () => sources.delete(app));
        sources.set(app, source);
        Main.messageTray.add(source);
    }
    source.addNotification(new MessageTray.Notification({source, title: 'Secret title', body: 'Secret body'}));
};
globalThis.noNews = app => sources.get(app)?.destroy();

export default class D extends Extension { enable() { global.context.unsafe_mode = true; } disable() {} }
