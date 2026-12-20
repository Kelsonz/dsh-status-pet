# Security

This is a client-only decoration bundle.

- No network requests. Every pet image is embedded as a `data:` URL in
  `client.js` from the local `pets/` directory.
- No file access at runtime, no session-log access, no credentials, no telemetry.
- No Host services, routes, tools, or model-visible content.
- The plugin only injects one `<style>` element and a CSS variable on
  `<html>`, both removed when the plugin is disposed. The selected pet id is
  stored in browser localStorage.

To report a security issue, please open a private GitHub security advisory on
the repository.
