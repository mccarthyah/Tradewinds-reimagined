// Shared quest progress helper used by the port screen.
import { questTick } from '../../core/actions.js';

export function progressQuests(state) {
  return questTick(state);
}
