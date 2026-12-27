import { getApp, initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { initializeAuth, inMemoryPersistence, signInAnonymously } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import {
  getDatabase, ref, onValue, query, orderByChild, limitToLast, goOnline, goOffline,
  onDisconnect, update, remove, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';

const url = 'https://oa-kyrgyz-organic-default-rtdb.europe-west1.firebasedatabase.app';
let session, signingIn;

async function guest() {
  // Never publish a storefront account ID or change the storefront's auth state.
  if (!session) {
    const app = initializeApp(getApp().options, 'saael-museum');
    session = { app, auth: initializeAuth(app, { persistence: inMemoryPersistence }) };
  }
  const { app, auth } = session;
  if (!auth.currentUser) {
    signingIn ??= signInAnonymously(auth).finally(() => signingIn = null);
    await signingIn;
  }
  return { db: getDatabase(app, url), uid: auth.currentUser.uid };
}

export async function join({ signal, position, arrive, roster, status, appearance, speechLifetime }) {
  const { db, uid } = await guest();
  if (signal.aborted) return;
  const room = query(ref(db, 'saaelMuseum'), orderByChild('t'), limitToLast(100));
  const mine = ref(db, 'saaelMuseum/' + uid);
  let ready = false, generation = 0, offset = 0, lastSent = 0, lastPose = '';
  let occupied = {}, unsubscribe, entrance, arrivalDeadline, eraseSpeech;
  const now = () => Date.now() + offset;
  const others = () => Object.entries(occupied).filter(([id, p]) => id !== uid && p.t > now() - 60000);

  function reset() {
    generation++;
    clearTimeout(eraseSpeech);
    ready = false;
    unsubscribe?.();
    occupied = {};
    roster([]);
    status('Reconnecting…');
  }

  function publish() {
    if (!ready) return;
    const { x, z, yaw } = position();
    const {name, cloak, hat} = appearance();
    const pose = JSON.stringify([x, z, yaw, name, cloak, hat]);
    if (pose === lastPose && Date.now() - lastSent < 15000) return;
    lastPose = pose;
    lastSent = Date.now();
    const token = generation;
    // Movement updates leave the current speech bubble and its timestamp untouched.
    update(mine, { x, z, yaw, name, cloak, hat, t: serverTimestamp() }).then(() => {
      if (token === generation) status('Live');
    }).catch(() => {
      if (token === generation) reset();
    });
  }

  async function say(text) {
    if (!ready || signal.aborted) throw Error('Offline');
    const token = generation;
    clearTimeout(eraseSpeech);
    try {
      await update(mine, { speech: { text, at: serverTimestamp() }, t: serverTimestamp() });
      if (token !== generation) throw Error('Disconnected');
    } finally {
      if (token === generation) {
        eraseSpeech = setTimeout(() => {
          if (ready) update(mine, { speech: null, t: serverTimestamp() }).catch(() => {});
        }, speechLifetime);
      }
    }
  }

  goOnline(db);
  const offClock = onValue(ref(db, '.info/serverTimeOffset'), s => offset = s.val() || 0);
  const offConnection = onValue(ref(db, '.info/connected'), async connected => {
    if (!connected.val()) return reset();
    const token = ++generation;
    try {
      // Arm cleanup on the server before announcing this visitor, including after reconnect.
      await onDisconnect(mine).remove();
      if (token !== generation) return;
      unsubscribe = onValue(room, snapshot => {
        occupied = snapshot.val() || {};
        const people = others();
        // Simultaneous arrivals may see the same empty spot. Only one moves aside.
        const here = position();
        if (!entrance || (Date.now() < arrivalDeadline && entrance.x === here.x && entrance.z === here.z &&
            people.some(([id, p]) => id < uid && p.x === here.x && p.z === here.z))) {
          arrivalDeadline ??= Date.now() + 3500;
          arrive(people.map(([, p]) => p));
          entrance = position();
        }
        if (!ready) {
          ready = true;
          lastPose = '';
          publish();
        }
        roster(people, now());
      }, reset);
    } catch {
      if (token === generation) reset();
    }
  });
  const updates = setInterval(publish, 200);
  const expiry = setInterval(() => {
    if (ready) roster(others(), now());
    else if (navigator.onLine) {
      goOffline(db);
      goOnline(db);
    }
  }, 10000);
  window.addEventListener('pagehide', () => goOffline(db), { signal });
  window.addEventListener('pageshow', () => goOnline(db), { signal });
  signal.addEventListener('abort', () => {
    generation++;
    offConnection();
    offClock();
    unsubscribe?.();
    clearInterval(updates);
    clearInterval(expiry);
    clearTimeout(eraseSpeech);
    if (ready) remove(mine).catch(() => {});
    goOffline(db);
  }, { once: true });
  return say;
}
