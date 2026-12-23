// What can go wrong on the way to the server or to a friend. The network code only names the trouble; what the player
// reads is errors.* in src/lang.
export class Fault extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/** what the server and the browser say, and what we call it */
const HEARD = [
  [/invalid login/i, 'wrongPassword'],
  [/already registered|already been registered/i, 'nameTaken'],
  [/already linked/i, 'alreadyLinked'],
  [/not confirmed/i, 'notConfirmed'],
  [/password/i, 'shortPassword'],
  [/rate|too many|seconds/i, 'tooMany'],
  [/valid.*email|email.*invalid/i, 'badEmail'],
  [/fetch|network|load failed/i, 'offline'],
];

export const codeOf = (e) =>
  e instanceof Fault
    ? e.code
    : HEARD.find(([r]) => r.test(e?.message || ''))?.[1] || (navigator.onLine === false ? 'offline' : 'unknown');
