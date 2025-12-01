#!/bin/bash

EXTENSION_UUID="simple-vpn@gnomestuff"
EXTENSION_DIR="$HOME/.local/share/gnome-shell/extensions/$EXTENSION_UUID"

echo "Installing Simple VPN extension..."

# Create extensions directory if it doesn't exist
mkdir -p "$HOME/.local/share/gnome-shell/extensions"

# Remove old version if exists
if [ -d "$EXTENSION_DIR" ]; then
    echo "Removing old version..."
    rm -rf "$EXTENSION_DIR"
fi

# Copy extension files
echo "Copying extension files..."
cp -r "$EXTENSION_UUID" "$EXTENSION_DIR"

# Enable the extension
echo "Enabling extension..."
gnome-extensions enable "$EXTENSION_UUID"

echo ""
echo "Installation complete!"
echo ""
echo "To activate the extension:"
echo "  - On X11: Press Alt+F2, type 'r', and press Enter"
echo "  - On Wayland: Log out and log back in"
echo ""
echo "The VPN icon will appear in your top panel."
echo "Click it to connect/disconnect to server.example.com"
