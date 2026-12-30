// Estado de la sesión: escucha Firebase y avisa cuando algo cambia.
import { watch, watchWhere } from './firebase.js';
import { adminEmail } from './config.js';

export const state = { user: null, isAdmin: false, offset: 0, ready: false, error: null };
export const now = () => Date.now() + state.offset;

const OWN = ['investments', 'withdrawals', 'deposits', 'transactions', 'credits'];
const ALL = ['users', 'investments', 'withdrawals', 'deposits', 'credits', 'chatRooms'];
let stops = [];

export function start(authUser, changed) {
  stop();
  const { uid, email } = authUser;
  state.user = { uid, email, name: authUser.displayName || email };
  const waiting = new Set(['profile', ...OWN]);
  const listen = (path, key, apply) => stops.push(watch(path, (v) => {
    apply(v); waiting.delete(key); state.ready = waiting.size === 0; changed();
  }, () => { state.error = 'Some of your data could not be read. Reload the page.'; waiting.delete(key); state.ready = waiting.size === 0; changed(); }));

  stops.push(watch('.info/serverTimeOffset', (v) => { state.offset = v || 0; }));
  listen(`users/${uid}`, 'profile', (v) => {
    state.profile = v || {};
    state.balance = Number(v?.balance) || 0;
    state.user.name = v?.name || state.user.name;
  });
  OWN.forEach((k) => listen(`${k}/${uid}`, k, (v) => { state[k] = v || {}; }));

  stops.push(watchWhere('chatRooms', 'userId', uid, (v) => { state.rooms = v || {}; changed(); }, () => {}));
  state.isAdmin = email === adminEmail;
  if (state.isAdmin) {
    state.all = {};
    ALL.forEach((k) => stops.push(watch(k, (x) => { state.all[k] = x || {}; changed(); },
      () => { state.adminError = 'The Firebase rules do not grant administrator access.'; changed(); })));
  }
}

export function stop() {
  stops.forEach((f) => f()); stops = [];
  Object.assign(state, { user: null, isAdmin: false, ready: false, error: null, adminError: null, all: null, rooms: {}, balance: 0 });
  OWN.forEach((k) => { state[k] = {}; });
}
