# Ridgeline RC

## Home Assistant OS

1. Extract the ZIP on your computer. Copy the entire ridgeline folder into the addons share using the Samba share app or another file transfer method. Verify that /addons/ridgeline/config.yaml exists alongside Dockerfile and the app directory. Do not put it in /config or /config/custom_components.
2. Open Settings → Apps → Install app (formerly Settings → Add-ons → Add-on Store). In the three-dot menu, check for updates or reload, then find Ridgeline RC under Local apps. Installation needs internet access to pull Node 24 Alpine. Supported processors are amd64 and aarch64.
3. Install and start the app. Use Open Web UI or open http://homeassistant.local:3188/ in a separate browser tab. Substitute the server's LAN IP if the name fails. If port 3188 is occupied, change the host port in the app's network settings.
4. Friends on the same trusted LAN can open that URL. For a separate session, use New private room and then share the full URL including the room parameter. Copy from the address bar if clipboard access is unavailable.

## Home Assistant Container

The local app store requires Supervisor. For an ordinary Docker host, from the extracted ridgeline directory run:

    docker build -t ridgeline-rc .
    docker run -d --name ridgeline-rc --restart unless-stopped -p 3188:3000 ridgeline-rc

## Access and privacy

The game has no authentication or Home Assistant integration. Anyone who can reach its port can play. Room URLs separate groups without verifying identity. Keep this port on a trusted network. For remote friends, use a VPN with access limited to this service, or a dedicated HTTPS reverse proxy with access controls. Route the entire hostname to the game, including WebSocket upgrades at /play. Do not expose the Home Assistant dashboard or forward router ports for this game.

The game renders on each player's device. Use a WebGL2 browser. Browser gamepad support may require trusted HTTPS. A reverse proxy with a trusted certificate can provide it. Over plain LAN HTTP, keyboard and touch work. The app stores no accounts or world state. Browser preferences are saved per origin.
