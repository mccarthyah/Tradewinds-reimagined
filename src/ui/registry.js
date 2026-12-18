// Action registry. Kept in its own module with no app.js imports so screen
// modules can register handlers during their own evaluation (avoids the
// circular-import temporal dead zone).
export const ACTIONS = {};

export function defineActions(actions) {
  Object.assign(ACTIONS, actions);
}
