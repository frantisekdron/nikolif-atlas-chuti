'use strict';

const $ = selector => document.querySelector(selector);
const theme = document.body.className;
const byId = Object.fromEntries(products.map(p => [p.id, p]));
const recipeById = Object.fromEntries(recipes.map(r => [r.id, r]));
const photo = (file, alt, cls = '', eager = false) => `<img class="${cls}" src="images/${file}" alt="${alt}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
const btn = (label, action, value, cls = '') => `<button type="button" class="${cls}" data-${action}="${value}">${label}</button>`;
const icon = (shape) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg>`;
const bag = icon('<path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>');
const closeIcon = icon('<path d="m6 6 12 12M18 6 6 18"/>');
const limit = 10;
const dialog = $('#detail');
let filter = 'Vše';
let expanded = false;
let activeSheet = null;
let toastTimer;
let cart = {};
try {
  const saved = JSON.parse(localStorage.getItem('nikolif-vyber-v1') || '{}');
  let remaining = limit;
  for (const [id, n] of Object.entries(saved)) {
    if (byId[id] && Number.isInteger(n) && n > 0 && remaining) {
      cart[id] = Math.min(remaining,n);
      remaining -= cart[id];
    }
  }
} catch {}
const count = () => Object.values(cart).reduce((a,b) => a+b,0);
const amount = () => Object.entries(cart).reduce((sum,[id,n]) => sum+n*byId[id].price,0);
function persist() {
  try {localStorage.setItem('nikolif-vyber-v1',JSON.stringify(cart));} catch {}
  $('#cart-n').textContent = count();
}
function notify(message) {
  (dialog.open ? dialog : document.body).append($('#status'));
  $('#status').textContent = message;
  $('#status').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#status').classList.remove('visible'),2700);
}
function changeCart(id, diff) {
  if (!byId[id]) return;
  if (diff > 0 && count() >= limit) {notify('Do jedné zkušební objednávky se vejde 10 kusů.');return;}
  const n = Math.max(0,(cart[id] || 0)+diff);
  if (n) cart[id]=n; else delete cart[id];
  persist();
  if (activeSheet === 'cart') showCart();
  else if (diff > 0) notify(`${byId[id].name} je v košíku.`);
}
const designTitle = {atlas:'Atlas chutí', trznice:'Tržnice', stul:'Po setmění'}[theme];
const samePage = theme + '.html';
const productBtn = (id, label, cls = 'primary') => btn(label, 'product', id, cls);
const sectionNames = {
  atlas: ['Skleničky', 'Receptář'],
  trznice: ['Na pultu', 'Na talíř'],
  stul: ['Večerní lístek', 'Ke stolu']
};
$('#head').innerHTML = `
  <div class="navwrap">
    <a class="brand" href="${samePage}" aria-label="NIKOLIF, úvod">NIKOLIF</a>
    <nav aria-label="Obchod"><a href="#kolekce" data-nav="Vše">Skleničky</a><a href="#kolekce" data-nav="Dárky">Dárky</a><a href="#recepty">Recepty</a></nav>
    <div class="nav-end"><a class="choose-link" href="index.html">Tři návrhy</a><button type="button" class="cart-button" data-cart="" aria-label="Otevřít košík">${bag}<span id="cart-n">${count()}</span></button></div>
  </div>`;

const fruitPosters = [
  {id:'merunka-vanilka', word:'Meruňka', note:'S vanilkou.', img:'market', background:'#ffecab', ink:'#92311b', alt:'Meruňka, vanilka a zavařenina na červeném talíři'},
  {id:'jahoda-bazalka', word:'Jahoda', note:'S bazalkou.', img:'berry', background:'#f5d1cc', ink:'#762630', alt:'Jahody, bazalka a lžička džemu na růžovém talíři'},
  {id:'boruvkovy-dzem', word:'Borůvka', note:'Na lívance.', img:'blue', background:'#deddf0', ink:'#352a67', alt:'Borůvky a borůvková zavařenina na modrém talíři'}
];
function choosePoster(index) {
  const item=fruitPosters[index], p=byId[item.id], poster=$('.market-poster');
  poster.style.setProperty('--poster-paper',item.background);
  poster.style.setProperty('--poster-ink',item.ink);
  $('#poster-name').textContent=item.word;
  $('.market-flavour').textContent=item.note;
  const image=$('.market-fruit');
  image.src='images/edice-'+item.img+'.webp';
  image.alt=item.alt;
  const buy=$('.market-buy');
  buy.dataset.product=p.id;
  buy.textContent='Ochutnat · '+p.price+' Kč';
  buy.setAttribute('aria-label',p.name+', prohlédnout za '+p.price+' Kč');
  document.querySelectorAll('[data-fruit]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
}
function setupLoupe(file) {
  const surface=$('#specimen-photo'), source=surface.querySelector('img');
  const lens=document.createElement('span'), toggle=document.createElement('button');
  lens.className='lens-view';
  lens.hidden=true;
  lens.setAttribute('aria-hidden','true');
  toggle.type='button';
  toggle.className='lens-switch';
  toggle.setAttribute('aria-label','Zvětšit detail fotografie');
  toggle.setAttribute('aria-pressed','false');
  toggle.title='Zvětšit detail';
  toggle.innerHTML=icon('<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5M7.5 10h5m-2.5-2.5v5"/>');
  surface.append(lens,toggle);
  let u=.47,v=.36;
  function paint() {
    if(lens.hidden||!source.naturalWidth) return;
    const rect=source.getBoundingClientRect();
    const scale=Math.max(rect.width/source.naturalWidth,rect.height/source.naturalHeight);
    const pw=source.naturalWidth*scale,ph=source.naturalHeight*scale;
    const radius=lens.clientWidth/2, z=2.15;
    const x=u*rect.width,y=v*rect.height;
    const cx=Math.max(radius+2,Math.min(rect.width-radius-2,x));
    const cy=Math.max(radius+2,Math.min(rect.height-radius-2,y));
    lens.style.left=cx+'px';lens.style.top=cy+'px';
    lens.style.backgroundSize=pw*z+'px '+ph*z+'px';
    lens.style.backgroundPosition=(radius-(x+(pw-rect.width)/2)*z)+'px '+(radius-(y+(ph-rect.height)/2)*z)+'px';
  }
  function setOpen(open) {
    lens.hidden=!open;
    toggle.setAttribute('aria-pressed',String(open));
    toggle.setAttribute('aria-label',open?'Zavřít lupu':'Zvětšit detail fotografie');
    toggle.title=open?'Zavřít lupu':'Zvětšit detail';
    surface.classList.toggle('magnifying',open);
    lens.style.backgroundImage='url("images/'+file+'")';
    paint();
  }
  function move(e) {
    if(lens.hidden||e.target.closest('button')) return;
    const r=source.getBoundingClientRect();
    u=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
    v=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
    paint();
  }
  toggle.addEventListener('click',()=>setOpen(lens.hidden));
  toggle.addEventListener('keydown',e=>{
    if(lens.hidden) return;
    if(e.key==='Escape'){setOpen(false);return;}
    const direction={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]}[e.key];
    if(!direction) return;
    e.preventDefault();
    u=Math.max(0,Math.min(1,u+direction[0]));v=Math.max(0,Math.min(1,v+direction[1]));paint();
  });
  surface.onpointerdown=e=>{
    if(lens.hidden||e.target.closest('button')) return;
    surface.setPointerCapture(e.pointerId);
    move(e);
  };
  surface.onpointermove=move;
  source.addEventListener('load',paint,{once:true});
}
function changeLight(value) {
  const slider=$('#table-light');
  const number=Number(value);
  $('.supper-plate').style.setProperty('--daylight',String(number/100));
  slider.setAttribute('aria-valuetext',number===0?'Večer':number===100?'Denní světlo':'Přisvětlení '+number+' %');
}

function renderHero() {
  if (theme === 'atlas') {
    $('#hero').innerHTML = `
      <div class="atlas-hero">
        <div class="atlas-copy">
          <p class="edition">Atlas chutí</p>
          <h1>Fík <em>&amp;<br> balsamico.</em></h1>
          <p class="intro">Medová dužina a kapka kyselosti.<br> K vyzrálému sýru.</p>
          ${productBtn('fik-balsamico','Objevit skleničku','quiet-action')}
        </div>
        <figure class="specimen">
          <div id="specimen-photo"></div>
          <figcaption class="plate-caption"><div class="image-tabs" role="group" aria-label="Pohled na fík">${btn('Suroviny','specimen','art')}${btn('Sklenička','specimen','original')}</div><span>180 g · 169 Kč</span></figcaption>
        </figure>
      </div>`;
    showSpecimen('art');
  } else if (theme === 'trznice') {
    $('#hero').innerHTML = `
      <div class="market-poster">
        <h1 id="poster-name">Meruňka</h1>
        ${photo('edice-market.webp','Meruňka s vanilkou na červeném talíři','market-fruit',true)}
        <div class="market-caption"><span class="market-flavour">S vanilkou.</span>
          <div class="fruit-picker" role="group" aria-label="Ovoce na plakátu">${fruitPosters.map((p,i)=>btn(p.word,'fruit',i)).join('')}</div>
          ${productBtn('merunka-vanilka','Ochutnat · 139 Kč','market-buy')}
        </div>
      </div>`;
    choosePoster(0);
  } else {
    $('#hero').innerHTML = `
      <div class="supper-hero">
        <div class="supper-type"><p class="edition">U stolu s NIKOLIF</p><h1>Po <em>setmění.</em></h1><a class="quiet-action" href="#kolekce">Večerní lístek</a></div>
        <figure class="supper-plate">
          ${photo('edice-table.webp','Sýr, čerstvé fíky a fíkové chutney na cínovém talíři.','supper-scene',true)}
          <img class="supper-scene daylight" src="images/edice-day.webp" alt="" aria-hidden="true" loading="lazy">
          <button class="hotspot hot-fig" data-product="fik-balsamico" aria-label="Prohlédnout Fík a balsamico"><i>+</i><span>Fík &amp; balsamico</span></button>
          <button class="hotspot hot-board" data-recipe="syrove-prkenko" aria-label="Otevřít recept Sýrový večer"><i>+</i><span>Sýrový večer</span></button>
        </figure>
        <div class="table-controls"><label for="table-light">Světlo u stolu</label><div class="light-range"><span>Večer</span><input id="table-light" type="range" min="0" max="100" step="1" value="0" aria-valuetext="Večer"><span>Den</span></div></div>
      </div>`;
  }
}
function showSpecimen(view) {
  const original = view === 'original';
  $('#specimen-photo').innerHTML = photo(
    original ? byId['fik-balsamico'].photo : 'edice-fig.webp',
    original ? 'Původní snímek skleničky Fík & balsamico' : 'Dvě poloviny fíku a kapka balsamica',
    '', true
  );
  $('#specimen-photo').classList.remove('magnifying');
  setupLoupe(original ? byId['fik-balsamico'].photo : 'edice-fig.webp');
  document.querySelectorAll('[data-specimen]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.specimen===view)));
}

const orders = {
  atlas:['fik-balsamico','hruska-zazvor','jahoda-bazalka'],
  trznice:['merunka-vanilka','jahoda-bazalka','malinovy-dzem','boruvkovy-dzem'],
  stul:['fik-balsamico','cibulove-chutney','hruska-zazvor','svestkove-chutney']
};
function card(p) {
  const pic = photo(p.photo, p.name);
  const add = `<button class="quick" data-add="${p.id}" aria-label="Přidat ${p.name} do košíku">+</button>`;
  if (theme==='stul') return `
    <article class="menu-row">
      <button data-product="${p.id}" class="menu-product"><strong>${p.name}</strong><small>${p.size}</small></button>
      <span class="price">${p.price} Kč</span>${add}
    </article>`;
  return `
    <article class="product-card">
      <button class="product-cover" data-product="${p.id}" aria-label="Detail ${p.name}">${pic}</button>
      <div class="product-meta"><div><button class="product-name" data-product="${p.id}">${p.name}</button><small>${p.size} <span>·</span> ${p.price} Kč</small></div>${add}</div>
    </article>`;
}
const menuImages = {
  'fik-balsamico': ['nikolif-season-cheese-v3-yCq-o2Kc.webp','Fíková sklenička s vyzrálým sýrem'],
  'cibulove-chutney': ['nikolif-season-ham-v3-SgCz9KsK.webp','Cibulové chutney na prkénku s uzeninami'],
  'hruska-zazvor': ['nikolif-pear-autumn-v6-Uc0bz9x9.webp','Sklenička hrušky se zázvorem'],
  'kvetoslav': ['nikolif-christmas-quinoa-MGDqcD0I.webp','Nakládaný květák s quinoou']
};
function setMenuPicture(id) {
  const image = $('#menu-plate img');
  if (!image || image.dataset.id === id) return;
  const p = byId[id];
  const [file, alt] = menuImages[id] || [p.photo, p.name];
  image.src = 'images/' + file;
  image.alt = alt;
  image.dataset.id = id;
  $('#menu-plate figcaption').textContent = p.name;
}
function renderCatalog() {
  const lead = orders[theme];
  let items = [...lead.map(id=>byId[id]), ...products.filter(p=>!lead.includes(p.id))];
  if (filter!=='Vše') items=items.filter(p=>p.kind===filter);
  const shown=expanded ? items : items.slice(0,lead.length);
  const grids=`<div class="product-grid">${shown.map(card).join('')}</div>`;
  const filters=['Vše','Sladké','Slané','Dárky'].map(k=>`<button aria-pressed="${k===filter}" data-filter="${k}">${k}</button>`).join('');
  const more=items.length>lead.length && filter==='Vše' ? btn(expanded ? 'Zobrazit méně' : 'Všech '+items.length+' položek','expand','','more') : '';
  $('#kolekce').innerHTML = `
    <div class="section-top"><h2 id="catalog-title">${sectionNames[theme][0]}</h2><div class="filters" role="group" aria-label="Kategorie skleniček">${filters}</div></div>
    ${theme==='stul'?`<div class="menu-layout"><div>${grids}${more}</div><figure id="menu-plate"><img alt="" loading="lazy"><figcaption></figcaption></figure></div>` : grids+more}`;
  if(theme==='stul') setMenuPicture(shown[0].id);
}
function recipeLink(r, picture) {
  return `<button class="recipe-card" data-recipe="${r.id}">${photo(picture,r.name)}<span><small>${r.minutes} min</small><strong>${r.name}</strong></span></button>`;
}
function renderRecipes() {
  const headline=`<h2 id="recipe-title">${sectionNames[theme][1]}</h2>`;
  if(theme==='atlas'){
    $('#recepty').innerHTML=`<div class="recipe-book"><div>${headline}<div class="recipe-contents">${recipes.map(r=>`<button class="recipe-card" data-recipe="${r.id}"><span>${r.name}</span><small>${r.minutes} min</small></button>`).join('')}</div></div><figure id="book-photo"><img loading="lazy" alt=""><figcaption></figcaption></figure></div>`;
    setBookPicture(recipes[0].id);
  } else {
    const cards=recipes.map(r=>recipeLink(r,theme==='stul'?r.photo.replace('.png','.webp'):r.art)).join('');
    $('#recepty').innerHTML=`<div class="section-top">${headline}</div><div class="recipe-grid">${cards}</div>`;
  }
}
function setBookPicture(id) {
  const image = $('#book-photo img');
  if (!image || image.dataset.id===id) return;
  const r = recipeById[id];
  image.src='images/'+r.art;
  image.alt='Prostorová kompozice pro '+r.name;
  image.dataset.id=id;
  $('#book-photo figcaption').textContent=r.name;
}
function previewItem(e){
  const row=e.target.closest('.menu-row');
  if (row) setMenuPicture(row.querySelector('[data-product]').dataset.product);
  const recipe=e.target.closest('.recipe-contents [data-recipe]');
  if (recipe) setBookPicture(recipe.dataset.recipe);
}
document.addEventListener('pointerover',previewItem);
document.addEventListener('focusin',previewItem);

function openSheet(id, content, wide=false) {
  const already=dialog.open;
  const previous = already && activeSheet===id ? Object.entries(document.activeElement?.dataset || {})[0] : null;
  activeSheet=id;
  $('#dialog-inner').innerHTML=`<button type="button" class="modal-x" aria-label="Zavřít" data-close="">${closeIcon}</button>${content}`;
  dialog.classList.toggle('wide',wide);
  if (!already) dialog.showModal();
  if (!previous) dialog.scrollTop=0;
  const focusTarget = previous && [...dialog.querySelectorAll('button')].find(b => b.dataset[previous[0]] === previous[1]);
  (focusTarget || $('.modal-x')).focus({preventScroll:true});
  document.body.classList.add('modal-open');
}
function detailPicture(src,alt) {return `<div class="detail-picture">${photo(src,alt,'',true)}</div>`;}
function showProduct(id, view = '0') {
  const p=byId[id];
  if (!p) return;
  const shots=[{file:p.photo,label:p.kind==='Dárky'?'Balení':'Sklenička',alt:p.name+' — původní snímek balení'}];
  const illustration={'fik-balsamico':'atelier-fig.webp','merunka-vanilka':'atelier-apricot.webp'}[id];
  if (illustration) shots.push({file:illustration,label:'Suroviny',alt:'Kompozice surovin pro '+p.name});
  p.extra.forEach((f,i)=>shots.push({file:f,label:p.extra.length>1?'Servírování '+(i+1):'Servírování',alt:p.name+' — inspirace z předlohy'}));
  const shot=shots[Number(view)]||shots[0];
  const fromRecipe=recipes.find(r=>r.product===id);
  const buttons=shots.map((s,i)=>`<button data-shot="${id}:${i}" aria-pressed="${shot===s}">${s.label}</button>`).join('');
  const notes=p.includes.length
    ? `<details open><summary>V krabičce</summary><div class="pair-links">${p.includes.map(s=>productBtn(s,byId[s].name,'text-link')).join('')}</div></details>`
    : `<details><summary>K čemu se hodí</summary><ul>${p.pairs.map(s=>'<li>'+s+'</li>').join('')}</ul></details>`;
  openSheet('product',`
    <div class="detail-layout product-detail">
      <div class="detail-gallery">${detailPicture(shot.file,shot.alt)}${shots.length>1?`<div class="photo-picks" role="group" aria-label="Fotografie produktu">${buttons}</div>`:''}</div>
      <div class="detail-copy">
        <p class="edition">${p.kind} · ${p.size}</p><h2 id="dialog-title">${p.name}</h2>
        <p class="tasting-note">${p.copy.split('. ')[0].replace(/[.]$/,'')}.</p>
        <div class="buy-line"><b>${p.price} Kč</b>${btn('Přidat do košíku','add',id,'primary')}</div>
        ${btn('Zobrazit košík','cart','','subtle')}${notes}
        ${fromRecipe?btn('Recept · '+fromRecipe.name,'recipe',fromRecipe.id,'related-recipe'):''}
        <details><summary>Údaje o výrobku</summary><p>Cena, gramáž a balení jsou návrhy. Úplné složení, alergeny, uchování a trvanlivost čekají na potvrzení výrobce.</p></details>
      </div>
    </div>`,true);
}
function showRecipe(id, view='art') {
  const r=recipeById[id];
  if (!r) return;
  const original=view==='photo';
  const picture=original?r.photo.replace('.png','.webp'):r.art;
  const product=byId[r.product];
  openSheet('recipe',`
    <div class="detail-layout recipe-detail">
      <div class="detail-gallery">${detailPicture(picture,(original?'Původní snímek k receptu ':'Kompozice surovin pro ')+r.name)}
        <div class="photo-picks" role="group" aria-label="Pohled na recept"><button data-recipeview="${id}:art" aria-pressed="${!original}">Suroviny</button><button data-recipeview="${id}:photo" aria-pressed="${original}">Původní snímek</button></div>
      </div>
      <div class="detail-copy">
        <p class="edition">${r.minutes} minut · ${r.serves} porce</p><h2 id="dialog-title">${r.name}</h2>
        <h3>Suroviny</h3><ul class="ingredient-list">${r.ingredients.map(s=>'<li>'+s+'</li>').join('')}</ul>
        <details class="method"><summary>Postup přípravy</summary><ol>${r.steps.map(s=>'<li>'+s+'</li>').join('')}</ol></details>
        <details><summary>Alergeny receptu</summary><p>${r.allergens.replace(';',',')}</p></details>
        ${productBtn(r.product,product.name+' · '+product.price+' Kč','recipe-product')}
      </div>
    </div>`,true);
}

function showCart(){
  const entries = Object.entries(cart);
  openSheet('cart',`<div class="sheet"><p class="kicker">Zkušební nákup</p><h2 id="dialog-title">Vaše skleničky</h2>${entries.length?`<div class="cart-lines">${entries.map(([id,n])=>{const p=byId[id];return `<div class="cart-row">${photo(p.photo,p.name)}<div><strong>${p.name}</strong><small>${p.size} · ${p.price} Kč / ks</small><div class="stepper"><button data-minus="${id}" aria-label="Odebrat kus ${p.name}">−</button><span>${n}</span><button data-add="${id}" aria-label="Přidat kus ${p.name}">+</button></div></div><b>${n*p.price} Kč</b></div>`;}).join('')}</div><div class="totals"><span>Z-BOX · testovací doručení</span><b>155 Kč</b><strong>Celkem</strong><strong>${amount()+155} Kč</strong></div>${btn('Vyzkoušet dokončení','checkout','','primary')}`:`<p>Košík je zatím prázdný.</p>${btn('Vybrat skleničku','jump','Vše','primary')}`}</div>`);
}
function showCheckout(){
  if(!count()){showCart();return;}
  openSheet('checkout',`<div class="sheet"><p class="kicker">Zkušební nákup</p><h2 id="dialog-title">Dokončit výběr</h2><p>${count()} ks · testovací Z-BOX · doprava 155 Kč</p><div class="price-line"><span>Celkem</span><b>${amount()+155} Kč</b></div><p>Toto je simulace. Žádné peníze se nestrhnou a zásilka nevznikne.</p>${btn('Dokončit zkoušku','finish','','primary')} ${btn('Zpět do košíku','cart','','subtle')}</div>`);
}
function showInfo(id) {
  if (id==='reels') {
    const list=[['Večer po svém','board','7y1FIu0q','HUKCUvAm'],['Dárek s nápadem','gift','43x2ZsAk','aTDOXzUj'],['Rukopis dobré chuti','craft','e71CxfuP','yFyTPoA_']];
    openSheet('reels',`<div class="sheet"><p class="kicker">Z původní kolekce NIKOLIF</p><h2 id="dialog-title">Krátké filmy</h2><div class="films">${list.map(([name,tag,poster,file])=>`<figure><video controls playsinline preload="none" aria-label="${name}" poster="images/nikolif-campaign-${tag}-v2-${poster}.jpg" src="images/nikolif-reel-${tag}-v2-${file}.mp4"></video><figcaption>${name}</figcaption></figure>`).join('')}</div></div>`,true);
  } else {
    openSheet('about',`<div class="sheet"><p class="kicker">MňamTěrády</p><h2 id="dialog-title">O NIKOLIF</h2>${photo('nikolif-3d-hero-web-je9MC2n-.webp','Původní návrhy kolekce NIKOLIF','about-photo')}<p>Jméno NIKOLIF spojuje Nikolu a její dceru. Nikola začala vařit pro rodinu a známé. Svoje džemy, chutney a nakládané dobroty pojmenovala MňamTěrády.</p><a class="text-link" href="https://www.instagram.com/nikolif_/" target="_blank" rel="noopener">@nikolif_ na Instagramu</a></div>`);
  }
}
function chooseCategory(value, scroll=false){
  filter=value;expanded=value!=='Vše';renderCatalog();
  if(scroll) $('#kolekce').scrollIntoView();
}
function closeSheet(){ if(dialog.open) dialog.close(); }
document.addEventListener('click',e=>{
  const target=e.target.closest('button,a[data-nav]');
  if(!target) return;
  const d=target.dataset;
  if('nav' in d){chooseCategory(d.nav);return;}
  if('product' in d) showProduct(d.product);
  else if('fruit' in d) choosePoster(Number(d.fruit));
  else if('shot' in d) showProduct(...d.shot.split(':'));
  else if('specimen' in d) showSpecimen(d.specimen);
  else if('recipeview' in d) showRecipe(...d.recipeview.split(':'));
  else if('recipe' in d) showRecipe(d.recipe);
  else if('add' in d) changeCart(d.add,1);
  else if('minus' in d) changeCart(d.minus,-1);
  else if('filter' in d) {chooseCategory(d.filter);document.querySelector(`[data-filter="${d.filter}"]`).focus({preventScroll:true});}
  else if('jump' in d) {closeSheet();chooseCategory(d.jump,true);}
  else if('expand' in d) {
    const firstNew=document.querySelectorAll('.product-grid article').length;
    expanded=!expanded;
    renderCatalog();
    const focusTarget=expanded ? document.querySelectorAll('.product-grid article')[firstNew]?.querySelector('button') : $('#kolekce [data-expand]');
    focusTarget?.focus({preventScroll:expanded});
  }
  else if('cart' in d) showCart();
  else if('close' in d) closeSheet();
  else if('checkout' in d) showCheckout();
  else if('finish' in d && count()) {cart={};persist();openSheet('done',`<div class="sheet"><p class="kicker">Zkušební nákup</p><h2 id="dialog-title">Výběr dokončen.</h2><p>Zkouška proběhla bez platby a bez odeslání zásilky.</p>${btn('Zpět ke skleničkám','jump','Vše','primary')}</div>`);}
  else if('info' in d) showInfo(d.info);
});
dialog.addEventListener('close',()=>{document.body.append($('#status'));activeSheet=null;document.body.classList.remove('modal-open');dialog.querySelectorAll('video').forEach(v=>v.pause());});
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) closeSheet();}});
$('#foot').innerHTML=`<div class="foot-main"><div><a class="brand" href="${samePage}">NIKOLIF</a><p>${designTitle}</p></div><nav aria-label="Další informace">${btn('O NIKOLIF','info','about')}${btn('Krátké filmy','info','reels')}<a href="index.html">Všechny návrhy</a></nav></div><div class="fineprint">Ukázková kolekce a ceny · testovací nákup · ilustrativní snímky</div>`;
renderHero();renderCatalog();renderRecipes();
$('#table-light')?.addEventListener('input',e=>changeLight(e.target.value));
