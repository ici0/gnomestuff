import GObject from 'gi://GObject';
import St from 'gi://St';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Clutter from 'gi://Clutter';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const VPNIndicator = GObject.registerClass(
class VPNIndicator extends PanelMenu.Button {
    _init() {
        super._init(0.0, 'VPN Indicator', false);

        this._connected = false;
        this._proc = null;
        this._pid = null;

        // Create icon
        this._icon = new St.Icon({
            icon_name: 'network-vpn-symbolic',
            style_class: 'system-status-icon',
        });

        this.add_child(this._icon);
        this._updateIcon();

        // Connect click handler
        this.connect('button-press-event', this._onButtonPress.bind(this));
    }

    _updateIcon() {
        if (this._connected) {
            this._icon.style = 'color: #00ff00;';
        } else {
            this._icon.style = 'color: #888888;';
        }
    }

    _onButtonPress() {
        if (this._connected) {
            this._disconnect();
        } else {
            this._connect();
        }
        return Clutter.EVENT_PROPAGATE;
    }

    _connect() {
        if (this._proc) {
            return;
        }

        try {
            let [, pid, stdin_fd, stdout_fd, stderr_fd] = GLib.spawn_async_with_pipes(
                null,
                ['openconnect-sso', 'server.example.com'],
                null,
                GLib.SpawnFlags.SEARCH_PATH | GLib.SpawnFlags.DO_NOT_REAP_CHILD,
                null
            );

            this._pid = pid;
            this._proc = new Gio.DataInputStream({
                base_stream: new Gio.UnixInputStream({
                    fd: stdout_fd,
                    close_fd: true
                })
            });

            GLib.close(stdin_fd);
            GLib.close(stderr_fd);

            // Watch for process exit
            GLib.child_watch_add(GLib.PRIORITY_DEFAULT, pid, () => {
                this._connected = false;
                this._proc = null;
                this._pid = null;
                this._updateIcon();
            });

            // Monitor output for connection
            this._readOutput();

        } catch (e) {
            logError(e, 'Failed to start VPN');
        }
    }

    _readOutput() {
        if (!this._proc) {
            return;
        }

        this._proc.read_line_async(GLib.PRIORITY_DEFAULT, null, (stream, result) => {
            try {
                let [line] = stream.read_line_finish_utf8(result);

                if (line !== null) {
                    // Check for connection indicators
                    if (line.includes('Connected') ||
                        line.includes('established') ||
                        line.includes('VPN session') ||
                        line.includes('Session established')) {
                        this._connected = true;
                        this._updateIcon();
                    }

                    // Continue reading
                    this._readOutput();
                }
            } catch (e) {
                // Stream closed or error
            }
        });
    }

    _disconnect() {
        if (this._pid) {
            try {
                GLib.spawn_command_line_sync(`kill ${this._pid}`);
            } catch (e) {
                logError(e, 'Failed to kill VPN process');
            }
            this._pid = null;
            this._proc = null;
            this._connected = false;
            this._updateIcon();
        }
    }

    destroy() {
        this._disconnect();
        super.destroy();
    }
});

export default class SimpleVPNExtension extends Extension {
    enable() {
        this._indicator = new VPNIndicator();
        Main.panel.addToStatusArea('vpn-indicator', this._indicator);
    }

    disable() {
        if (this._indicator) {
            this._indicator.destroy();
            this._indicator = null;
        }
    }
}
