/**
 * Host half of the Status pet bundle.
 *
 * The bundle exists only to load its browser half: the pet is a CSS ::after
 * decoration on the Chat view's running-status row (see client.js). Nothing
 * is registered on the Host — no service, no route, no session-log access.
 *
 * @returns {void}
 */
export function apply() {}
