'use strict';

const $ = selector => document.querySelector(selector);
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
const samePage = document.body.dataset.home;
const designTitle = 'Atlas chutí';
const productBtn = (id,label,cls='primary') => btn(label,'product',id,cls);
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
    if (open) closeIngredientStudy();
    lens.hidden=!open;
    toggle.setAttribute('aria-pressed',String(open));
    toggle.setAttribute('aria-label',open?'Zavřít lupu':'Zvětšit detail fotografie');
    toggle.title=open?'Zavřít lupu':'Zvětšit detail';
    surface.classList.toggle('magnifying',open);
    surface.querySelector('.study').tabIndex = open ? -1 : 0;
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
function setBookPicture(id) {
  const image = $('#book-photo img');
  if (!image || image.dataset.id===id) return;
  const r = recipeById[id];
  image.src='images/'+r.art;
  image.alt='Prostorová kompozice pro '+r.name;
  image.dataset.id=id;
  $('#book-photo figcaption').textContent=r.name;
}
function openSheet(id, content, wide=false) {
  closeIngredientStudy();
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

const flavours = products.filter(p => !p.includes.length);
const plates = {
  'fik-balsamico': ['edice-fig.webp','Dvě poloviny fíku a kapka balsamica','Medová dužina a kapka kyselosti. K vyzrálému sýru.'],
  'merunka-vanilka': ['atlas-merunka-vanilka.webp','Rozpůlená meruňka s vanilkovým luskem','Zralá meruňka a jemná vanilka. Na teplý croissant.'],
  'jahoda-bazalka': ['atlas-jahoda-bazalka.webp','Jahody a čerstvé lístky bazalky','Jahodová dužina a zelený tón bazalky. Na toast i na lžičku.'],
  'malinovy-dzem': ['atlas-malinovy-dzem.webp','Maliny a kapka malinové zavařeniny','Výrazná malina do bílého jogurtu.'],
  'boruvkovy-dzem': ['atlas-boruvkovy-dzem.webp','Borůvky v řezu s tmavou kapkou zavařeniny','Sametová borůvka k lívancům.'],
  'svestkove-chutney': ['atlas-svestkove-chutney.webp','Švestka s odkrytou dužinou a peckou','Sladká švestka s pikantním dozvukem. K vyzrálému sýru.'],
  'hruska-zazvor': ['atlas-hruska-zazvor.webp','Řez hruškou a čerstvý zázvor','Jemná hruška se zázvorovým tónem. Ke křupavému toastu s brie.'],
  'cibulove-chutney': ['atlas-cibulove-chutney.webp','Červená cibule v řezu a cibulové chutney','Plná cibulová chuť ke grilovanému sýru.'],
  'kvetoslav': ['atlas-kvetoslav.webp','Růžičky květáku a kapka nálevu','Křupavý nakládaný květák. Ke svačině i na společný stůl.'],
  'calamada': ['atlas-calamada.webp','Kompozice nakládané zeleniny s paprikou, mrkví a zelím','Barevná nakládaná zelenina do sendviče.'],
  'horka-coko': ['atlas-horka-coko.webp','Úlomky hořké čokolády a tekutá čokoláda','Tmavá čokoláda na toast i do dezertu.'],
  'pastika-rozmaryn': ['atlas-pastika-rozmaryn.webp','Paštika se snítkou rozmarýnu','Jemná paštika s rozmarýnem. K čerstvému pečivu.']
};
let spreadIndex = 0;

function pairedPhotos(p, placement) {
  const members=p.includes.length ? p.includes : [p.id];
  const art=members.map(id=>photo(plates[id][0],plates[id][1],'',placement==='hero')).join('');
  const original=photo(p.photo,'Původní fotografie balení '+p.name,'',placement==='hero');
  const isSet = members.length > 1;
  const isCard = placement === 'card';
  const ingredient = isSet ? art : ingredientPlate(p.id, placement, art);
  const pack = isCard ? productBtn(p.id, original, 'pack-link') : original;
  const caption = isSet
    ? '<span class="diptych-caption">Příchutě v sadě</span>'
    : `<button type="button" class="diptych-caption study-caption" aria-expanded="false" aria-controls="ingredients-${placement}-${p.id}-notes">Prozkoumat suroviny</button>`;
  const jar=p.includes.length?'Původní balení':'Původní sklenička';
  const captions=placement!=='card';
  return `<span class="diptych" data-pair="${p.id}">
    <span class="diptych-side"><span class="plate-image${isSet?' trio':''}" ${placement==='hero'?'id="specimen-photo"':''}>${isSet && isCard ? productBtn(p.id, ingredient, 'trio-link') : ingredient}</span>${captions?caption:''}</span>
    <span class="diptych-side"><span class="plate-image original">${pack}</span>${captions?`<span class="diptych-caption">${jar}</span>`:''}</span>
  </span>`;
}

function showSpread(index) {
  closeIngredientStudy();
  spreadIndex=(index+flavours.length)%flavours.length;
  const p=flavours[spreadIndex];
  if (!reducedIngredientMotion.matches) loadStudyTexture(p.id);
  const parts=p.name.split(' & ');
  const title=parts.length===2 ? `${parts[0]} <em>&amp; ${parts[1]}.</em>` : `<em>${p.name}.</em>`;
  $('#spread-description').innerHTML=`<h1>${title}</h1><p class="intro">${plates[p.id][2]}</p>${productBtn(p.id,'Objevit skleničku','quiet-action')}`;
  $('#spread-pair').innerHTML=pairedPhotos(p,'hero');
  $('#spread-count').value=(spreadIndex+1)+' / '+flavours.length;
  $('#spread-count').setAttribute('aria-label','Příchuť '+(spreadIndex+1)+' z '+flavours.length+', '+p.name);
  setupLoupe(plates[p.id][0]);
}

function atlasCard(p) {
  return `<article class="atlas-card">
    <div class="card-pair">${pairedPhotos(p,'card')}</div>
    <div class="product-meta"><div><button class="product-name" data-product="${p.id}">${p.name}</button><small>${p.size} · ${p.price} Kč</small></div>
    <button type="button" class="quick" data-add="${p.id}" aria-label="Přidat ${p.name} do košíku">+</button></div>
  </article>`;
}
function renderCatalog() {
  closeIngredientStudy();
  const selected=products.filter(p=>filter==='Vše'||p.kind===filter);
  const filters=['Vše','Sladké','Slané','Dárky'].map(k=>`<button data-filter="${k}" aria-pressed="${filter===k}">${k}</button>`).join('');
  $('#kolekce').innerHTML=`<div class="section-top"><h2 id="catalog-title">Skleničky</h2><div class="filters" role="group" aria-label="Kategorie">${filters}</div></div>
    <div class="atlas-grid">${selected.map(atlasCard).join('')}</div>`;
}
function chooseCategory(value, scroll=false){
  filter=value;renderCatalog();
  if(scroll) $('#kolekce').scrollIntoView();
}
function renderRecipes() {
  $('#recepty').innerHTML=`<div class="recipe-book"><div><h2 id="recipe-title">Receptář</h2><div class="recipe-contents">${recipes.map(r=>`<button class="recipe-card" data-recipe="${r.id}"><span>${r.name}</span><small>${r.minutes} min</small></button>`).join('')}</div></div><figure id="book-photo"><img loading="lazy" alt=""><figcaption></figcaption></figure></div>`;
  setBookPicture(recipes[0].id);
}
function showProduct(id) {
  const p=byId[id];
  if (!p) return;
  const set=p.includes.length>0;
  const notes=set
    ? `<details open><summary>V krabičce</summary><div class="pair-links">${p.includes.map(s=>productBtn(s,byId[s].name,'text-link')).join('')}</div></details>`
    : `<details><summary>K čemu se hodí</summary><ul>${p.pairs.map(s=>'<li>'+s+'</li>').join('')}</ul></details>`;
  const r=recipes.find(r=>r.product===id);
  const gallery=p.extra.length?`<details><summary>Inspirace k ${set?'dárku':'podávání'}</summary><div class="serving-photos">${p.extra.map(f=>photo(f,p.name+' — inspirace z předlohy')).join('')}</div></details>`:'';
  openSheet('product',`<div class="flavour-sheet">
    <p class="edition">${p.kind} · ${p.size}</p><h2 id="dialog-title">${p.name}</h2>
    ${pairedPhotos(p,'detail')}
    <div class="flavour-notes"><div><p class="tasting-note">${set?p.flavor+'.':plates[p.id][2]}</p>
    <div class="buy-line"><b>${p.price} Kč</b>${btn('Přidat do košíku','add',id,'primary')}</div>${btn('Zobrazit košík','cart','','subtle')}</div>
    <div>${notes}${r?btn('Recept · '+r.name,'recipe',r.id,'related-recipe'):''}${gallery}
    <details><summary>Údaje o výrobku</summary><p>Cena, gramáž a balení jsou návrhy. Obrazová kompozice představuje příchuť. Úplné složení, alergeny, uchování a trvanlivost čekají na potvrzení výrobce.</p></details></div></div>
    </div>`,true);
}
function closeSheet(){ if(dialog.open) dialog.close(); }
document.addEventListener('click',e=>{
  const target=e.target.closest('button,a[data-nav]');
  if(!target) return;
  const d=target.dataset;
  if('nav' in d) {chooseCategory(d.nav);return;}
  if('turn' in d) showSpread(spreadIndex+Number(d.turn));
  else if('product' in d) showProduct(d.product);
  else if('recipeview' in d) showRecipe(...d.recipeview.split(':'));
  else if('recipe' in d) showRecipe(d.recipe);
  else if('add' in d) changeCart(d.add,1);
  else if('minus' in d) changeCart(d.minus,-1);
  else if('filter' in d) {chooseCategory(d.filter);document.querySelector(`[data-filter="${d.filter}"]`).focus({preventScroll:true});}
  else if('jump' in d) {closeSheet();chooseCategory(d.jump,true);}
  else if('cart' in d) showCart();
  else if('close' in d) closeSheet();
  else if('checkout' in d) showCheckout();
  else if('finish' in d && count()) {cart={};persist();openSheet('done',`<div class="sheet"><p class="kicker">Zkušební nákup</p><h2 id="dialog-title">Výběr dokončen.</h2><p>Zkouška proběhla bez platby a bez odeslání zásilky.</p>${btn('Zpět ke skleničkám','jump','Vše','primary')}</div>`);}
  else if('info' in d) showInfo(d.info);
});
function previewRecipe(e) {
  const button=e.target.closest('.recipe-contents [data-recipe]');
  if(button) setBookPicture(button.dataset.recipe);
}
document.addEventListener('pointerover',previewRecipe);
document.addEventListener('focusin',previewRecipe);
dialog.addEventListener('close',()=>{document.body.append($('#status'));activeSheet=null;document.body.classList.remove('modal-open');dialog.querySelectorAll('video').forEach(v=>v.pause());});
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) closeSheet();}});
$('#foot').innerHTML=`<div class="foot-main"><div><a class="brand" href="${samePage}">NIKOLIF</a><p>Atlas chutí</p></div><nav aria-label="Další informace">${btn('O NIKOLIF','info','about')}${btn('Krátké filmy','info','reels')}</nav></div><div class="fineprint">Ukázková kolekce a ceny · testovací nákup · ilustrativní snímky</div>`;
$('#cart-n').textContent=count();
showSpread(0);
renderCatalog();
renderRecipes();
