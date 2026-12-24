// Registering, saving to the account, scores, the board, a second device and signing out. Needs a server behind the
// build (a test project, or a stand-in):  node tests/cdp.mjs tests/account.mjs --url http://localhost:5301/?debug
export default async (p) => {
  if ((await p.eval('return location.port')) !== '5301') {
    throw new Error('this test makes accounts and scores: run it against tests/standin.mjs, never a real server');
  }
  const H = 'const g=__THREE_GAME_TEST_HOOKS__,G=g.G,u=g.ui;u.guard=0;const $=(s)=>document.querySelector(s);';
  const e = (s) => p.eval(H + s);
  const until = async (s) => {
    for (let i = 0; i < 50; i++) {
      if (await e(`return !!(${s})`).catch(() => 0)) return true;
      await p.wait(120);
    }
    return false;
  };
  const fill = (o) =>
    e(
      `for (const [k,v] of Object.entries(${JSON.stringify(o)})) $('.net [name='+k+']').value=v; $('.net form [data-a=send]').click();`,
    );
  const out = {};
  const login = `T_${Date.now()}`.slice(-16);
  const password = 'longenough1';

  await e("u.online('me')");
  await p.wait(400);
  await p.shot('n-signin');
  await e("$('[data-v=up]').click()");
  await p.wait(200);
  await p.wait(300);
  await p.shot('n-register');
  out.logos = await e(
    "return [...document.querySelectorAll('.net .logo img')].map((i) => [i.parentNode.title, i.naturalWidth > 0])",
  );
  await fill({ login: 'no spaces!', password });
  out.badName = await until("$('.note2').textContent.includes('3 to 16')");
  await fill({ login, password });
  out.registered = await until("$('.net [name=name]')");
  out.shownAs = await until(`$('.net [name=name]').value==='${login}'`);
  await p.wait(300);
  await p.eval("await fetch('/test/age')");
  await e('G.save.runs=3; G.save.wins=1; G.save.kills=77; G.save.ash=50;');
  await fill({ name: 'Mò Lamp' });
  out.named = await until("$('.note2').textContent.includes('changed')");
  await p.shot('n-account');

  await e("__THREE_GAME_TEST_HOOKS__.emit('runEnded', {won:true,diff:'med',time:912.4});");
  await p.wait(800);
  await e("$('.net [data-a=tab][data-v=board]').click()");
  out.board = await until("$('.top li')");
  out.row = await e("return $('.top')?.innerText");
  await p.shot('n-board');

  // a reload: still signed in, and the save goes up
  await p.eval("await fetch('/test/age')");
  await e("$('.net [data-a=close]').click()");
  await p.send('Page.reload');
  await p.wait(500);
  await p.ready();
  await e("u.online('me')");
  out.staysSignedIn = await until("$('.net [name=name]')?.value==='Mò Lamp'");
  await e("$('[data-a=out]').click()");
  out.signedOut = await until("$('.net [name=login]')");
  await until("!$('.net form [data-a=send]').disabled"); // the server is still told
  await fill({ login, password: 'nope' });
  await p.shot('n-back');
  out.wrongPassword = await until("$('.note2').textContent.includes('do not match')");

  // another device has nothing yet: the account's save comes down
  await e("G.save.runs=0; G.save.ash=0; G.save.kills=0; localStorage.removeItem('lampwright.cloud')");
  await fill({ login: login.toLowerCase(), password });
  out.saveCameDown = await until('G.save.runs===3 && G.save.kills===77');
  out.now = await e('return [G.mode, G.save.runs, G.save.ash, G.save.kills]');
  return out;
};
