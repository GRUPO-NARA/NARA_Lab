import http from 'node:http';
import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { gitTrail, logicTrail } from '../frontend/app/learning-catalog.mjs';
import { chromium, createAccount, db, login, origin, settle, shots, startServices, stopServices } from './browser-environment.mjs';

/** Prática de GitHub em Chromium, com um GitHub de mentira: trava pela aula 5, link, itens, espera, limite, conclusão e mapa. Execute por test-auth-integration.sh com NARA_TEST_BROWSER=git-practice. */
let browser; const github = { asked: 0, limit: 0, commits: 2, code: '', files: ['README.md', 'jogo.py'], closed: [] };
const fake = http.createServer((request, response) => {
  github.asked++; const send = (status, body, headers = {}) => { response.writeHead(status, headers); response.end(typeof body === 'string' ? body : JSON.stringify(body)); };
  if (github.limit) return send(403, {}, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(github.limit) });
  const repo = '/repos/bia/jogo'; if (!request.url.startsWith(repo)) return send(404, {}); const rest = request.url.slice(repo.length);
  if (!rest) return send(200, { id: 77, full_name: 'bia/jogo', private: false, fork: false }); if (rest.startsWith('/commits')) return send(200, Array.from({ length: github.commits }, (_, i) => ({ sha: `abc${i}def0` })));
  if (rest.startsWith('/git/trees/')) return send(200, { tree: github.files.map(file => ({ path: file, type: 'blob' })) }); if (rest.startsWith('/contents/README.md')) return send(200, `# Jogo\n${github.code}`);
  return rest.startsWith('/issues') ? send(200, github.closed) : send(404, {});
});
try {
  await new Promise(done => fake.listen(0, '127.0.0.1', done));
  await startServices({ GITHUB_API_URL: `http://127.0.0.1:${fake.address().port}` });
  const url = `${origin}/modulos/github/pratica`, map = `${origin}/modulos/nivelamento`, repository = 'https://github.com/bia/jogo', errors = [];
  const emails = ['bia@example.com', 'celular@example.com', 'admin@example.com'], [user, mobile] = [await createAccount(emails[0]), await createAccount(emails[1])];
  const versions = Object.fromEntries((await db.query('SELECT module_id,max(version) AS v FROM learning_courses GROUP BY module_id')).rows.map(row => [row.module_id, row.v]));
  const finish = (id, module, lesson) => db.query('INSERT INTO learning_progress(user_id,module_id,version,lesson_id,viewed_at,completed_at,best_correct) VALUES ($1,$2,$3,$4,now(),now(),6)', [id, module, versions[module], lesson]);
  const enroll = (id, module, state) => db.query('INSERT INTO learning_enrollments(id,user_id,module_id,version,state,started_at,completed_at) VALUES ($1,$2,$3,$4,$5,now(),$6)', [randomUUID(), id, module, versions[module], state, state === 'COMPLETED' ? new Date() : null]);
  for (const id of [user, mobile]) { await enroll(id, 'logic', 'COMPLETED'); await Promise.all(logicTrail.map(lesson => finish(id, 'logic', lesson.id))); await enroll(id, 'github', 'ACTIVE'); await Promise.all(gitTrail.slice(0, 4).map(lesson => finish(id, 'github', lesson.id))); }
  const graduate = async id => { await finish(id, 'github', 'github-pull'); await db.query("UPDATE learning_enrollments SET state='COMPLETED',completed_at=now() WHERE user_id=$1 AND module_id='github'", [id]); }, later = id => db.query("UPDATE github_practice SET checked_at=now()-interval '2 minutes' WHERE user_id=$1", [id]);
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  // Respostas 400, 409 e 503 da entrega fazem parte da jornada; o navegador as registra no console.
  const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/status of (400|409|503)/.test(m.text())) errors.push(m.text()); }); return page; };
  const shot = async (page, name, fullPage = false) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage }); };
  const fits = async page => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Rolagem horizontal na página');
  const field = page => page.getByLabel('Endereço do repositório'), submit = page => page.getByRole('button', { name: 'Conferir', exact: true }), count = (page, state) => page.locator(`.practice-items .is-${state}`).count(), alert = (page, text) => page.locator('.practice-problem', { hasText: text }).waitFor();
  const deliver = async (page, link) => { await field(page).fill(link); await settle(page, submit(page)); await submit(page).click(); };

  const desktop = async () => {
    const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fnivelamento`, emails[0], { width: 1440, height: 900 }));
    // Sem a aula 5, a página volta ao mapa e a prática aparece bloqueada.
    await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); await page.goto(url); await page.waitForURL('**/modulos/nivelamento'); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape'); assert.equal(await page.locator('.nivel-trail .is-locked').count(), 1);
    await graduate(user); await page.reload(); await page.getByRole('dialog').waitFor(); await page.getByRole('button', { name: /Usar|Escolher|Começar|Confirmar/ }).first().click(); await page.getByRole('dialog').waitFor({ state: 'hidden' }); await page.getByText('falta a prática').waitFor(); assert.equal(await page.getByRole('button', { name: /2\. GitHub/ }).textContent(), '2. GitHub5 de 5 aulas'); await page.waitForTimeout(2800);
    for (const width of [800, 1100, 1440]) { await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(250); await fits(page); const boxes = await page.locator('.nivel-trail li').evaluateAll(list => list.map(item => item.getBoundingClientRect()).map(({ left, top }) => ({ left, top }))); assert.ok(Math.abs(boxes[3].left - boxes[4].left) < 2 && Math.abs(boxes[4].top - boxes[5].top) < 2 && boxes[5].left < boxes[4].left, `Etapas 5 e 6 fora do caminho em ${width}px`); }
    await page.locator('.nivel-trail img[alt$=" está na prática"]').waitFor(); await shot(page, '01-mapa', true); await page.getByRole('link', { name: 'Abrir prática' }).click(); await page.getByRole('heading', { name: 'Seu primeiro repositório' }).waitFor(); await submit(page).waitFor();
    github.code = await page.locator('.practice-code code').textContent(); assert.match(github.code, /^NARA-[2-9A-Z]{5}$/); assert.ok((await page.locator('.practice-file').first().textContent()).includes(github.code)); assert.equal(await count(page, 'pending'), 8); await fits(page); await page.waitForTimeout(900); await shot(page, '02-inicio', true);
    for (const title of ['Guarde e envie', 'Crie uma issue', 'Faça a mudança por pull request', 'Atualize e entregue']) await page.locator('.practice-steps summary', { hasText: title }).click(); await fits(page); await shot(page, '03-passos', true); await page.reload(); await submit(page).waitFor();

    await submit(page).click(); await alert(page, 'Cole o endereço'); await deliver(page, 'https://gitlab.com/bia/jogo'); await alert(page, 'Cole o endereço da página do repositório'); assert.equal(github.asked, 0);
    await deliver(page, repository); await page.locator('.practice-result', { hasText: 'Faltam 4 itens' }).waitFor(); assert.equal(await count(page, 'ok'), 4); assert.equal(github.asked, 5); assert.equal(await page.getByRole('link', { name: 'Rever aula 2: Histórico e desfazer' }).getAttribute('href'), '/modulos/github/historico-e-desfazer');
    assert.ok(await page.getByRole('button', { name: /Conferir de novo em \d+ s/ }).isDisabled()); await fits(page); await shot(page, '04-faltando', true);
    // O link e os itens ficam guardados; o limite por hora informa o horário e não apaga nada.
    await later(user); await page.reload(); await submit(page).waitFor(); assert.equal(await field(page).inputValue(), repository); assert.equal(await count(page, 'missing'), 4);
    Object.assign(github, { commits: 3, files: ['README.md', '.gitignore', 'jogo.py'], closed: [{ number: 2, pull_request: { merged_at: '2026-12-28T12:00:00Z' } }, { number: 1 }] });
    await submit(page).click(); await page.locator('.practice-done').waitFor(); assert.equal(await count(page, 'ok'), 8); assert.equal(await field(page).count(), 0); await fits(page); await shot(page, '05-concluida', true);
    await page.getByRole('link', { name: 'Ver meu avanço no mapa' }).click(); await page.getByText('Parada 3 de 4 · próxima aula: Primeira API').waitFor(); await page.getByRole('button', { name: /2\. GitHub/ }).click(); assert.equal(await page.locator('.nivel-trail .is-done').count(), 6); await page.getByRole('link', { name: 'Rever prática' }).waitFor(); await shot(page, '06-mapa-fim', true);
    await page.getByRole('button', { name: 'Lista', exact: true }).click(); await page.locator('.nivel-list li', { hasText: 'Prática' }).getByText('Concluída').waitFor(); await page.context().close();
  };
  const phone = async () => {
    await graduate(mobile); const page = watch(await login(browser, `${origin}/conta?next=%2Fmodulos%2Fgithub%2Fpratica`, emails[1], { width: 390, height: 844 })); await submit(page).waitFor();
    for (const width of [320, 390]) { await page.setViewportSize({ width, height: 844 }); await page.waitForTimeout(250); await fits(page); const small = await page.locator('.practice button:visible, .practice summary, .practice input').evaluateAll(list => list.filter(item => item.getBoundingClientRect().height < 44).length); assert.equal(small, 0, `Alvo menor que 44 px em ${width}px`); await shot(page, `celular-${width}`, true); }
    // Outra conta não conclui com o mesmo repositório, nem com os dois códigos no README.
    github.code += ` ${await page.locator('.practice-code code').textContent()}`;
    await deliver(page, repository); await page.locator('.practice-items', { hasText: 'outra conta' }).waitFor(); await fits(page); await shot(page, 'celular-faltando', true);
    await later(mobile); github.limit = Math.floor(Date.now() / 1000) + 900; await page.reload(); await submit(page).waitFor(); await settle(page, submit(page)); await submit(page).click(); await page.locator('.practice-problem', { hasText: /limite de consultas desta hora\. Seu link está guardado\. Tente de novo às \d\d:\d\d/ }).waitFor(); assert.ok(await count(page, 'missing') > 0); await settle(page, page.locator('.practice-problem')); await shot(page, 'celular-limite');
    await page.goto(map); await page.getByRole('dialog').waitFor(); await page.getByRole('button', { name: /Usar|Escolher|Começar|Confirmar/ }).first().click(); await page.getByRole('dialog').waitFor({ state: 'hidden' }); await page.waitForTimeout(600); await fits(page); await shot(page, 'celular-mapa', true); await page.context().close();
  };
  await desktop(); await phone();
  assert.deepEqual(errors, []);
  console.log('PASS: prática trava pela aula 5; link recusado sem consulta; itens faltando com a aula certa; espera de um minuto; limite com horário; conclusão no mapa; repositório único; 320/390 px.');
} finally { fake.close(); await browser?.close(); await stopServices(); }
