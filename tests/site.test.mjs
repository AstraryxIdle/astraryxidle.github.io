import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(resolve(root, path), 'utf8');
const home = read('index.html');
const history = read('updates/index.html');

test('homepage keeps one download section, all five worlds and thirteen heroes', () => {
  assert.equal((home.match(/id="download"/g) || []).length, 1);
  assert.equal((home.match(/class="world-card"/g) || []).length, 5);
  assert.equal((home.match(/data-hero-category="/g) || []).length, 13);
  assert.equal((home.match(/data-gallery-type="/g) || []).length, 19);
  for (const id of ['inicio','download','mundos','personagens','sistemas','galeria','atualizacoes','comunidade'])
    assert.ok(home.includes('id="' + id + '"'), 'Missing section: ' + id);
});

test('visitor can reach APK early without losing release validation', () => {
  assert.ok(home.indexOf('id="download"') < home.indexOf('id="mundos"'));
  for (const hook of ['data-release-version','data-release-status','data-release-download','data-release-notes','data-release-action','data-release-size'])
    assert.ok(home.includes(hook), 'Missing release hook: ' + hook);
  assert.match(home,/releases\.js|app\.js/);
  assert.ok(read('config.js').includes("previewVersion: '0.9.0.2'"));
  assert.match(read('releases.js'),/selectPublicApkRelease/);
});

test('download section offers the public Windows x64 installer alongside the Android APK', () => {
  assert.ok(home.includes('id="download-android-title"'));
  assert.ok(home.includes('id="download-windows-title"'));
  assert.ok(home.includes('href="https://github.com/AstraryxIdle/astraryx-releases/releases/download/v0.9.0.2/Astraryx-Idle-v0.9.0.2-Setup-x64-r1.msi"'));
  assert.ok(home.includes('href="https://github.com/AstraryxIdle/astraryx-releases/releases/download/v0.9.0.2/Astraryx-Idle-v0.9.0.2-universal.apk"'));
  assert.match(home, /Abra o arquivo \.msi, escolha a pasta e decida se quer um atalho na área de trabalho\./);
  assert.match(read('i18n.js'), /"Baixar para Windows": "Download for Windows"/);
});

test('illustrated notes cover both APKs and use the current universal download', () => {
  assert.match(home, /class="release-notes-feature"[\s\S]*?href="updates\/brasas-e-estrelas\/index\.html"/);
  assert.match(read('updates/v0.9.0/index.html'), /lang="pt-BR"/);
  assert.match(read('updates/v0.9.0/en.html'), /lang="en"/);
  assert.ok(home.includes('aria-labelledby="release-notes-feature-title"'));
  assert.match(home, /href="updates\/brasas-e-estrelas\/index\.html"[^>]*>Explorar todas as novidades/);
  assert.ok(home.includes('Astraryx Idle 0.8.7.6'));
  const current = read('updates/v0.8.7.6/index.html');
  assert.ok(current.includes('releases/download/v0.8.7.6/Astraryx-Idle-v0.8.7.6-universal.apk'));
  assert.ok(current.includes('0.8.7.5 · Correção da campanha'));
  assert.ok(current.includes('0.8.7.6 · APK universal'));
  assert.ok(current.includes('Android ARM de 32 e 64 bits'));
  for (const id of ['vila','forja','fortaleza','guardiao','loja','android']) {
    assert.ok(current.includes(`id="${id}"`) && current.includes(`href="#${id}"`));
  }
  const art = [...current.matchAll(/src="(media\/[^"\n]+\.webp)"/g)].map(match => match[1]);
  assert.equal(art.length, 9);
  for (const src of art) assert.ok(existsSync(resolve(root, 'updates/v0.8.7.6', src)));
  assert.ok(read('sitemap.xml').includes('/updates/v0.8.7.6/'));
  const notes = read('updates/v0.8.7.5/index.html');
  assert.match(notes, /href="https:\/\/github\.com\/AstraryxIdle\/astraryx-releases\/releases\/download\/v0\.8\.7\.5\/Astraryx-Idle-v0\.8\.7\.5\.apk"/);
  assert.match(notes, /O APK inclui as tabelas de atributos e experiência da Ascensão III/);
  assert.match(notes, /retornar à campanha, inclusive ao coletar Recompensas Offline/);
  assert.match(notes, /instale sobre o app existente/);
  assert.match(notes, /versão mais recente continua necessária para jogar online/);
  assert.match(read('updates/v0.8.7.3/index.html'), /href="https:\/\/github\.com\/AstraryxIdle\/astraryx-releases\/releases\/download\/v0\.8\.7\.3\/Astraryx-Idle-v0\.8\.7\.3\.apk"/);
  assert.match(read('i18n.js'), /The APK includes the Ascension III stat and experience tables/);
  assert.match(read('updates/v0.8.7.2/index.html'), /href="https:\/\/github\.com\/AstraryxIdle\/astraryx-releases\/releases\/download\/v0\.8\.7\.2\/Astraryx-Idle-v0\.8\.7\.2\.apk"/);
  assert.ok(existsSync(resolve(root,'updates/v0.8.7.2/cinco-mundos.jpg')));
  assert.match(read('updates/v0.8.7.1/index.html'), /href="https:\/\/github\.com\/AstraryxIdle\/astraryx-releases\/releases\/download\/v0\.8\.7\.1\/Astraryx-Idle-v0\.8\.7\.1\.apk"/);
  assert.match(read('updates/v0.8.7.0/index.html'), /href="https:\/\/github\.com\/AstraryxIdle\/astraryx-releases\/releases\/download\/v0\.8\.7\.0\/Astraryx-Idle-v0\.8\.7\.0-r2\.apk"/);
  assert.ok(read('sitemap.xml').includes('/updates/v0.8.7.0/'));
  assert.ok(read('sitemap.xml').includes('/updates/v0.8.7.1/'));
  assert.ok(read('sitemap.xml').includes('/updates/v0.8.7.2/'));
  assert.ok(read('sitemap.xml').includes('/updates/v0.8.7.3/'));
  assert.ok(read('sitemap.xml').includes('/updates/v0.8.7.4/'));
  assert.ok(read('sitemap.xml').includes('/updates/v0.8.7.5/'));
  assert.ok(home.includes('data-hero-pick="morgana"'));
  assert.ok(existsSync(resolve(root,'updates/v0.8.6.9/media/morgana-eclipse-promo.svg')));
  assert.ok(existsSync(resolve(root,'updates/v0.8.6.9/media/morgana-eclipse.gif')));
  assert.ok(existsSync(resolve(root,'updates/v0.8.6.9/index.html')));
  const css = read('assets/css/site-v3.css');
  assert.ok(css.includes('.release-notes-feature {'));
  assert.ok(css.includes('@media (max-width:510px)'));
});

test('Morvann uses the in-game turntable and the download still lists installer help', () => {
  assert.match(home,/assets\/heroes-360\/morvann\/retrato\.webp/);
  assert.ok(existsSync(resolve(root,'assets/heroes-360/morvann/vistas.webp')));
  assert.match(home,/App não instalado/);
  assert.ok(existsSync(resolve(root,'updates/v0.7.0/assets/characters/hero-morvann.webp')));
});

test('each current hero has a compatible rotation sheet, a background and six localized skills', () => {
  const catalog = JSON.parse(read('data/hero-fichas.json'));
  assert.equal(catalog.version, 1);
  assert.equal(catalog.heroes.length, 13);
  assert.equal(new Set(catalog.heroes.map(hero=>hero.id)).size, 13);
  for (const hero of catalog.heroes) {
    const folder = 'assets/heroes-360/' + hero.slug + '/';
    assert.ok(home.includes('href="#heroi-' + hero.slug + '"'));
    assert.ok(hero.cell.every(size => size > 0));
    const [left, top, right, bottom] = hero.turntableBounds;
    assert.ok(left >= 0 && top >= 0 && left < right && top < bottom);
    assert.ok(right <= hero.cell[0] && bottom <= hero.cell[1]);
    for (const file of ['vistas.webp','cenario.webp','retrato.webp']) assert.ok(existsSync(resolve(root, folder + file)));
    assert.equal(hero.skills.length, 6);
    for (const skill of hero.skills) {
      assert.ok(existsSync(resolve(root, folder + 'skills/' + skill.id + '.webp')));
      assert.ok(skill.name['pt-BR'] && skill.name.en && skill.description['pt-BR'] && skill.description.en);
      assert.ok(skill.level > 0 && skill.cooldown >= 0);
    }
  }
  assert.ok(home.includes('13 heróis'));
  assert.equal((home.match(/<canvas\b[^>]*data-profile-canvas/g) || []).length, 1);
  assert.doesNotMatch(home, /data-profile-(?:art|illustrate|sprite)\b/);
});

test('progressive enhancement includes hero filters, gallery filters and searchable notes', () => {
  for(const key of ['data-hero-filter','data-gallery-filter']) assert.ok(home.includes(key));
  assert.ok(history.includes('data-update-search'));
  const js=read('app.js');
  assert.ok(js.includes('mountCardFilter'));
  assert.ok(js.includes('updateSearch.addEventListener'));
  assert.ok(read('assets/css/site-v3.css').includes('.character[hidden]'));
});

test('homepage, historical index and current notes have no missing local href/src references', () => {
  for (const page of ['index.html','updates/index.html','updates/brasas-e-estrelas/index.html','updates/brasas-e-estrelas/en.html','updates/v0.9.0/index.html','updates/v0.9.0/en.html','updates/v0.8.9.0/index.html','updates/v0.8.8.5/index.html','updates/v0.8.8.4/index.html','updates/v0.8.7.5/index.html','updates/v0.8.7.4/index.html','updates/v0.8.7.3/index.html','updates/v0.8.7.2/index.html']) {
    const content=read(page);
    const links=[...content.matchAll(/(?:href|src|poster)="([^"]+)"/g)].map(m=>m[1]);
    for (const href of links) {
      if (/^(?:#|https?:|mailto:|data:|javascript:)/i.test(href)) continue;
      const target=href.split(/[?#]/)[0]; if(!target) continue;
      const absolute=resolve(root,dirname(page),decodeURIComponent(target));
      assert.ok(absolute.startsWith(root), 'URL leaves repository: '+href);
      assert.ok(existsSync(absolute), 'Missing '+href+' in '+page);
    }
  }
});

test('the latest bilingual notes match the published beta', () => {
  const { updates: [latest] } = JSON.parse(read('data/updates.json'));
  assert.equal(latest.status, 'published_beta');
  assert.equal(latest.version, '0.9.0.2');
  for (const page of [home, history]) {
    assert.ok(page.includes('Ler notas V0.9.0.2'));
    assert.ok(!page.includes('PRÉVIA · EM OTIMIZAÇÃO'));
  }
  assert.ok(home.includes(`href="${latest.path}" data-patch-notes`));
  assert.ok(history.includes(`href="${latest.slug}/index.html" data-patch-notes`));
  for (const [file, language, other] of [[latest.path, 'pt-BR', 'en.html'], [latest.path_en, 'en', 'index.html']]) {
    const html = read(file);
    assert.ok(html.includes(`<html lang="${language}">`));
    assert.ok(html.includes(`href="${other}"`));
    assert.doesNotMatch(html, /releases\/download|\.apk\b|\.msi\b/i);
    const ids = [...html.matchAll(/<section id="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, 6);
    for (const id of ids) assert.ok(html.includes(`href="#${id}"`));
    assert.equal((html.match(/class="shot"/g) || []).length, 8);
    assert.equal((html.match(/class="viewer /g) || []).length, 2);
    const social = html.match(/property="og:image" content="https:\/\/astraryxidle\.github\.io\/([^"]+)"/);
    assert.ok(social && existsSync(resolve(root, social[1])));
  }
});

test('public editorial update metadata is current, unique, and has notes pages', () => {
  const content=JSON.parse(read('data/updates.json'));
  const paths=new Set();
  for(const update of content.updates){
    assert.ok(!paths.has(update.path), 'Duplicate update '+update.path);
    paths.add(update.path);
    assert.ok(existsSync(resolve(root,update.path)), 'Missing notes '+update.path);
  }
  assert.equal(content.updates[0].slug, 'brasas-e-estrelas');
  assert.equal(content.updates[0].release_confirmed, true);
  for (const [index, slug] of ['v0.9.0','v0.8.9.0','v0.8.8.5','v0.8.8.4','v0.8.8.0','v0.8.7.7','v0.8.7.6','v0.8.7.5','v0.8.7.4','v0.8.7.3','v0.8.7.2','v0.8.7.1','v0.8.7.0','v0.8.6.9','v0.8.6.5','v0.8.6.4','v0.8.6.3','v0.8.6','v0.8.2'].entries()) {
    assert.equal(content.updates[index + 1].slug, slug);
    assert.equal(content.updates[index + 1].release_confirmed, true);
  }
  const currentNotes = read('updates/v0.7.6/index.html');
  for (const marker of ['Dorrik','Convergência do Abismo','Catalisador','Português'])
    assert.ok(currentNotes.includes(marker), 'Missing v0.7.6 notes section: ' + marker);
  assert.ok(currentNotes.includes('data:image/'), 'Screenshots were not preserved');
  const game = JSON.parse(read('data/game.json'));
  assert.equal(game.version,'0.7.4');
  assert.equal(game.heroes.length,12);
  assert.equal(game.worlds.length,5);
  assert.ok(game.heroes.some(hero => hero.name === 'Morvann'));
  for (const name of ['Vaelor','Ceryndra']) assert.ok(game.heroes.some(hero => hero.name === name));
  assert.ok(game.worlds.some(world => world.name === 'Abismo da Corrupção'));
});

test('80900 notes use four local MP4 examples with posters and refreshed portal art', () => {
  const notes = read('updates/v0.8.9.0/index.html');
  assert.match(notes, /Build 80900/);
  assert.match(notes, /Astraryx-Idle-v0\.8\.9\.0-universal\.apk/);
  assert.doesNotMatch(notes, /conta DEV|DEV account|playtest|0\.8\.9\.1/i);
  assert.match(notes, /A Câmara está prevista para uma atualização futura/);
  assert.match(notes, /Primordial Chamber is planned for a future update/);
  assert.match(notes, /ranking|classificação/i);
  assert.match(notes, /a cada seis horas/);
  assert.equal((notes.match(/data-turntable=/g) || []).length, 2);
  assert.equal((notes.match(/class="skill"/g) || []).length, 12);
  assert.equal((notes.match(/<video\b/g) || []).length, 4);
  assert.equal((notes.match(/<video[^>]+controls[^>]+preload="none"/g) || []).length, 4);
  for (const name of ['nythor','skarnath','dragao','inverno']) {
    assert.match(notes, new RegExp('poster="media/' + name + '\\.webp"'));
    const video = readFileSync(resolve(root, 'updates/v0.8.9.0/media/' + name + '.mp4'));
    assert.equal(video.subarray(4, 8).toString(), 'ftyp', name);
    assert.ok(video.indexOf('moov') < video.indexOf('mdat'), name + ' must support faststart');
  }
  assert.match(home,/assets\/portal\/hero-0890\.webp/);
  for (let i = 1; i <= 5; i++) assert.ok(home.includes('assets/screenshots/v0890/mundo-' + i + '.webp'));
  assert.ok(history.includes('href="v0.8.9.0/index.html"'));
  assert.ok(read('sitemap.xml').includes('/updates/v0.8.9.0/'));
});


test('the homepage links to the latest release notes and past releases remain reachable', () => {
  assert.ok(home.includes('class="release-notes-feature"'));
  assert.ok(history.includes('href="v0.8.6.5/index.html"'));
  assert.ok(history.includes('href="v0.8.1/index.html"'));
  assert.ok(history.includes('Arquivo histórico · V0.8.1'));
  assert.ok(existsSync(resolve(root,'updates/v0.8.0/index.html')));
  assert.ok(existsSync(resolve(root,'updates/v0.8.1/index.html')));
  assert.ok(read('updates/v0.8.1/index.html').includes('Ainda não há APK público'));
  assert.ok(read('assets/css/editorial-2026.css').includes('.portal-news-grid'));
});

test('Grondar patch notes include the current universal APK and the loot schedule', () => {
  const page = read('updates/v0.8.7.7/index.html');
  assert.match(page, /Astraryx-Idle-v0\.8\.7\.7-universal\.apk/);
  assert.match(page, /29 de novembro/);
  assert.match(page, /top 10/);
  for (const name of ['arena.webp','lobby.webp','anel.webp','fortaleza.webp']) {
    assert.ok(existsSync(resolve(root, 'updates/v0.8.7.7/media', name)));
  }
});

test('the 80800 release page links to the exact public Android package', () => {
  const page = read('updates/v0.8.8.0/index.html');
  assert.ok(page.includes('https://github.com/AstraryxIdle/astraryx-releases/releases/download/v0.8.8.0/Astraryx-Idle-v0.8.8.0-universal.apk'));
  assert.ok(page.includes('rel="canonical" href="https://astraryxidle.github.io/updates/v0.8.8.0/"'));
  assert.ok(page.includes('build 80800'));
  assert.ok(read('config.js').includes("'v0.8.8.0': 'Astraryx-Idle-v0.8.8.0-universal.apk'"));
});

test('the 80804 release uses the exact APK and the same native shots as the portal gallery', () => {
  const page = read('updates/v0.8.8.4/index.html');
  const apkName = 'Astraryx-Idle-v0.8.8.4-universal.apk';
  assert.ok(page.includes('https://github.com/AstraryxIdle/astraryx-releases/releases/download/v0.8.8.4/' + apkName));
  assert.ok(page.includes('rel="canonical" href="https://astraryxidle.github.io/updates/v0.8.8.4/"'));
  assert.ok(page.includes('Build 80804'));
  assert.ok(read('config.js').includes("'v0.8.8.4': '" + apkName + "'"));
  assert.ok(read('sitemap.xml').includes('/updates/v0.8.8.4/'));
  const art = [...page.matchAll(/<img src="(media\/[^"\n]+\.webp)" width="\d+" height="\d+" alt="[^"\n]+"/g)];
  assert.equal(art.length, 4);
  for (const [, file] of art) assert.ok(home.includes('href="updates/v0.8.8.4/' + file + '" data-gallery'));
});

test('the 80805 hotfix shows the corrected mobile HUD and links its exact APK', () => {
  const page = read('updates/v0.8.8.5/index.html');
  const apkName = 'Astraryx-Idle-v0.8.8.5-universal.apk';
  assert.ok(page.includes('https://github.com/AstraryxIdle/astraryx-releases/releases/download/v0.8.8.5/' + apkName));
  assert.ok(page.includes('rel="canonical" href="https://astraryxidle.github.io/updates/v0.8.8.5/"'));
  assert.ok(page.includes('Build 80805'));
  assert.ok(page.includes('Os Mundos 1 a 5 voltaram a tocar as mesmas trilhas da versão 0.8.8.3'));
  assert.match(page, /<img src="media\/hud-mobile\.webp" width="\d+" height="\d+" alt="[^"\n]+"/);
  assert.ok(read('config.js').includes("'v0.8.8.5': '" + apkName + "'"));
  assert.ok(read('sitemap.xml').includes('/updates/v0.8.8.5/'));
});
