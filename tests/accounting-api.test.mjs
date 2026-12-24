import test from 'node:test';
import { loadModule } from './load-module.mjs';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { randomBytes } from 'node:crypto';
import net from 'node:net';

const php = process.env.CMS_PHP || (existsSync('.work/php/php.exe') ? resolve('.work/php/php.exe') : 'php');
const ready = spawnSync(php, ['-r', 'exit(extension_loaded("pdo_sqlite") && extension_loaded("zip") ? 0 : 1);']).status === 0;

test('Accounting: legacy migration, role isolation, exact CRUD totals, periods, conflicts, backup and recovery', { skip: !ready, timeout: 120000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'admiral-accounting-'));
  const port = await new Promise(resolvePort => {
    const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolvePort(p)); });
  });
  const origin = `http://127.0.0.1:${port}`;
  const config = join(dir, 'config.php');
  const esc = s => s.replaceAll('\\', '/').replaceAll("'", "\\'");
  await writeFile(config, `<?php return ['dsn'=>'sqlite:${esc(join(dir, 'db.sqlite'))}','origin'=>'${origin}','development'=>true,'storage'=>'${esc(join(dir,'backups'))}','uploads'=>'${esc(join(dir,'uploads'))}'];`);
  const env = { ...process.env, CMS_CONFIG: config };
  const run = (args, input, status = 0) => {
    const result = spawnSync(php, args, { env, input, encoding: 'utf8' });
    assert.equal(result.status, status, result.stderr); return result.stdout.trim();
  };
  const cli = (args, input, status) => run(['server/cli.php', ...args], input, status);
  const password = randomBytes(24).toString('base64url');
  let server;
  function client() {
    let cookie = '', csrf = '';
    return async (path, body, status = 200, custom = {}) => {
      const response = await fetch(origin + '/api/' + path, { method: body === undefined ? 'GET' : 'POST', headers: { Cookie: cookie, Origin: origin, ...(body === undefined ? {} : { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }), ...custom }, body: body === undefined ? undefined : JSON.stringify(body) });
      if (response.headers.get('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
      const data = await response.json();
      assert.equal(response.status, status, `${path}: ${JSON.stringify(data)}`);
      if (data.csrf) csrf = data.csrf;
      return data;
    };
  }
  try {
    // Start from the deployed singleton schema; migration must not change its credentials.
    run(['-r', `require 'server/app.php'; db()->exec('CREATE TABLE admins (id INTEGER PRIMARY KEY, username VARCHAR(200) NOT NULL, password VARCHAR(255) NOT NULL, generation VARCHAR(64) NOT NULL)'); query('INSERT INTO admins VALUES(1,?,?,?)',['staff',password_hash('${password}',PASSWORD_DEFAULT),'legacy-generation']);`]);
    const before = run(['-r', "require 'server/app.php';echo query('SELECT password FROM admins WHERE id=1')->fetchColumn();"]);
    run(['-r', `require 'server/app.php';
      db()->exec('CREATE TABLE accounting_orders (id VARCHAR(32) PRIMARY KEY, date VARCHAR(10) NOT NULL, name VARCHAR(250) NOT NULL, plate VARCHAR(40) NOT NULL, amount BIGINT NOT NULL, labor BIGINT NOT NULL, parts BIGINT NOT NULL, warehouse BIGINT NOT NULL, managers BIGINT NOT NULL, revision INTEGER NOT NULL)');
      query('INSERT INTO accounting_orders VALUES(?,?,?,?,?,?,?,?,?,?)',[str_repeat('a',32),'2024-05-01','Ремонт ЗН 88','А123АА777',100099,100,200,300,400,7]);`]);
    cli(['install']); cli(['install']);
    assert.equal(run(['-r', "require 'server/app.php';echo query('SELECT password FROM admins WHERE id=1')->fetchColumn();"]), before);
    cli(['user', 'owner', 'superadmin'], password + '\n');
    cli(['user', 'bookkeeper', 'accountant'], password + '\n');
    // An existing employee cannot accidentally be overwritten/promoted by the creation command.
    cli(['user', 'staff', 'superadmin'], password + '\n', 255);
    server = spawn(php, ['-S', `127.0.0.1:${port}`, '-t', 'dist', 'server/router.php'], { env, stdio: ['ignore','ignore','pipe'] });
    let logs = ''; server.stderr.on('data', data => { logs += data; });
    for (let i=0;i<80;i++) { try { await fetch(origin+'/api/content'); break; } catch { await new Promise(r=>setTimeout(r,100)); } }
    assert.equal(server.exitCode, null, logs);
    const guest = client(), staff = client(), owner = client(), accountant = client();
    await guest('session');
    await guest('accounting', undefined, 401);
    await guest('accounting/orders', {}, 401);
    async function login(request, username, role) {
      await request('session'); const user = await request('login', { username, password });
      assert.equal(user.role, role); assert.equal((await request('session')).role, role);
    }
    await login(staff, 'staff', 'admin');
    await login(owner, 'owner', 'superadmin');
    await login(accountant, 'bookkeeper', 'accountant');
    for (const path of ['manifest','documents/content','documents/seo','admin/news','media','preview']) {
      await accountant(path, undefined, 403);
      await accountant(path, {}, 403);
    }
    await staff('documents/content'); await owner('documents/content');
    await staff('accounting', undefined, 403);
    await staff('accounting/orders', {}, 403);
    await owner('accounting/orders', {}, 403, { 'X-CSRF-Token': '' });
    await accountant('accounting/expenses', {}, 403, { Origin: 'https://other.invalid' });
    const legacyPath='accounting?to=2024-12-31';
    const old=(await owner(legacyPath)).orders[0];
    assert.deepEqual([old.name,old.plate,old.payment,old.order_number,old.profit,old.revision],['Ремонт ЗН 88','А123АА777',null,null,99099,7]);
    const oldEdit={date:old.date,revision:7,amount:'1000,99',payment:'',order_number:''};
    const edited=await accountant('accounting/orders/'+old.id,oldEdit);
    assert.equal(edited.name,old.name);
    assert.deepEqual([edited.payment,edited.order_number,edited.profit,edited.plate],[null,null,99099,old.plate]);
    const paymentPath='accounting?from=2027-01-01&to=2027-01-31';
    const base={date:'2027-01-01',name:'ТО',plate:'М001КА',order_number:'0012',amount:'100,50',labor:'',service_km:'1,02',drivers:'2,03',commission:0,tax:0,profit:0};
    const { previewOrder, savePayload } = await loadModule('src/admin/accounting.tsx');
    const form={...base, amount:'12 500,50 ₽', parts:'0р', warehouse:'\u00a0', managers:'', payment:'card'};
    const payload=savePayload(form,true);
    assert.deepEqual([payload.amount,payload.parts,payload.labor,payload.warehouse,payload.managers,payload.service_km],
      ['12500.50','0.00','0.00','0.00','0.00','1.02']);
    assert.throws(()=>savePayload({...form,drivers:'1,2,3'},true),/Вознаграждение водителям/);
    for(const [payment,fee,tax,profit] of [['card',251,1106,8388],['sbp',101,1106,8538],['cash',0,0,9745]]){
      const row=await accountant('accounting/orders',{...base,payment},201);
      const preview=previewOrder({...base, payment, parts:'',warehouse:'',managers:''});
      assert.deepEqual(preview,{commission:row.commission,tax:row.tax,profit:row.profit});
      assert.deepEqual([row.order_number,row.commission,row.tax,row.profit,row.labor],['0012',fee,tax,profit,0]);
    }
    const report=await owner(paymentPath);
    assert.deepEqual([report.totals.commission,report.totals.tax,report.totals.service_km,report.totals.drivers,report.totals.net,report.expenses.length],[352,2212,306,609,26671,0]);
    for(const bad of [{payment:null},{payment:'other'},{order_number:'З/Н 123'},{order_number:''},{drivers:'-1'},{service_km:'2.333'}])
      await owner('accounting/orders',{...base,payment:'card',...bad},422);
    const card=report.orders.find(o=>o.payment==='card');
    const changed=await owner('accounting/orders/'+card.id,{...base,payment:'cash',drivers:'',revision:card.revision});
    assert.equal(changed.profit,9948);
    await owner('accounting/orders/'+card.id,{...base,payment:'',revision:changed.revision},422);
    assert.equal((await owner(paymentPath)).totals.net,28231);
    const input = { order_number:'1234',payment:'cash', date: '2026-03-01', name: 'ЗН-1', plate: 'А123АА777', amount: '10 000,10', labor: '1000.01', parts: '2000.02', warehouse: '300.03', managers: '400.04', profit: 99999999 };
    const first = await accountant('accounting/orders', input, 201);
    assert.equal(first.profit, 630000); // exactly 6300.00 rubles
    const last = await owner('accounting/orders', { ...input, date:'2026-03-31', name:'ЗН-2', amount:'0.10', labor:'0.20', parts:'0', warehouse:'0', managers:'0' }, 201);
    assert.equal(last.profit, -10);
    await owner('accounting/orders', { ...input, date:'2026-04-01' }, 201);
    const expense = await accountant('accounting/expenses', { date:'2026-03-31', description:'Аренда', amount:'1000.99' }, 201);
    await accountant('accounting/expenses', { date:'2026-02-28', description:'Прошлый месяц', amount:'5' }, 201);
    const path = 'accounting?from=2026-03-01&to=2026-03-31';
    let data = await owner(path);
    assert.equal(data.orders.length, 2); assert.equal(data.expenses.length, 1);
    assert.deepEqual(data.totals, { amount:1000020,labor:100021,parts:200002,warehouse:30003,managers:40004,service_km:0,drivers:0,commission:0,tax:0,profit:629990,expenses:100099,net:529891 });
    await owner('accounting?from=2026-03-31&to=2026-03-01', undefined, 422);
    await owner('accounting?from=2026-02-30', undefined, 422);
    await owner('accounting?from[]=2026-03-01', undefined, 422);
    assert.equal((await owner('accounting?from=2025-01-01&to=2025-12-31')).totals.net, 0);
    assert.equal((await owner('accounting?from=2026-03-31&to=2026-03-31')).orders.length, 1);
    for (const amount of ['-1','1.001','1e4','1000000000',true,null,0.1,'NaN']) await accountant('accounting/orders', { ...input, amount }, 422);
    for (const date of ['2026-02-29','2026-13-01','0000-01-01','bad']) await accountant('accounting/orders', { ...input, date }, 422);
    for (const [amount, expected] of [['1 200,50 ₽',120050],['1,200.50',120050],['1.200,50',120050],['25,',2500],[',5',50],['0р',0]]) {
      const minimal={date:'2028-04-04',payment:'cash',order_number:'42',amount};
      const saved=await accountant('accounting/orders',minimal,201);
      assert.deepEqual([saved.name,saved.plate,saved.profit],['','',expected]);
      const preview=previewOrder({...minimal,labor:'',parts:'0р',warehouse:'',managers:'',service_km:'',drivers:''});
      assert.equal(preview.profit,expected);
      await accountant('accounting/orders/'+saved.id,{action:'delete',revision:saved.revision});
    }
    await accountant('accounting/expenses', { date:input.date, description:'', amount:'0' }, 422);
    await accountant('accounting/orders/'+first.id, { ...input, revision: first.revision, amount:'11000.10' });
    await accountant('accounting/orders/'+first.id, { ...input, revision:first.revision }, 409);
    await staff('accounting/orders/'+first.id, { action:'delete', revision:2 }, 403);
    assert.equal((await owner(path)).totals.profit, 729990);
    await accountant('accounting/expenses/'+expense.id, { date:'2026-03-31', description:'Аренда уточнена', amount:'10.01', revision:expense.revision });
    assert.equal((await owner(path)).totals.net, 728989);
    await owner('accounting/expenses/'+expense.id, { action:'delete', revision:expense.revision }, 409);
    await owner('accounting/expenses/'+expense.id, { action:'delete', revision:2 });
    assert.equal((await owner(path)).totals.net, 729990);
    await owner('accounting/orders/'+last.id, { action:'delete', revision:last.revision });
    await owner('accounting/orders/'+last.id, { action:'delete', revision:last.revision }, 409);
    data = await owner(path); assert.equal(data.totals.net, 730000);
    // Persistence after a new session, backup including finance, and session revocation on restore.
    const fresh = client(); await login(fresh, 'bookkeeper', 'accountant');
    assert.deepEqual((await fresh(path)).totals, data.totals);
    const snapshot = cli(['backup','--keep']);
    await owner('accounting/orders/'+first.id, { action:'delete', revision:2 });
    assert.equal((await owner(path)).orders.length, 0);
    cli(['restore', snapshot, '--confirm']);
    await owner('accounting', undefined, 401);
    await login(owner,'owner','superadmin');
    assert.deepEqual((await owner(path)).totals, data.totals);
    await login(staff,'staff','admin');
    await staff('accounting',undefined,403);
    await login(accountant,'bookkeeper','accountant');
    // The role is checked from the database every request, not trusted from a stale browser session.
    run(['-r', "require 'server/app.php';query(\"UPDATE admins SET role='admin' WHERE username='bookkeeper'\");"]);
    await accountant('accounting', undefined, 403);
    await accountant('logout', {});
  } finally {
    if (server && server.exitCode === null) { server.kill(); await new Promise(resolveExit=>server.once('exit',resolveExit)); }
    await rm(dir, { recursive:true, force:true });
  }
});
