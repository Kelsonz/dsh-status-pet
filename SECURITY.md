# Security

This is a client-only decoration bundle.

- No network requests. Every pet image is embedded as a `data:` URL in
  `client.js` from the local `pets/` directory.
- No session-log access, no credentials, no telemetry.
- No Host services, routes, tools, or model-visible content.
- The plugin injects one `<style>` element and CSS variables on `<html>`,
  both removed when the plugin is disposed, and registers a Settings section.
- Selections are stored in browser localStorage. If you choose a custom image
  in Settings, the browser reads only that file with FileReader and stores its
  base64 in this browser's localStorage; nothing is uploaded anywhere.

To report a security issue, please open a private GitHub security advisory on
the repository.
