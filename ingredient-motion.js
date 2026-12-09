'use strict';

const reducedIngredientMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let openStudy = null;

function ingredientPlate(id, placement, image) {
  const { marks } = ingredientStudies[id];
  const description = 'ingredients-' + placement + '-' + id;
  const lines = marks.map(({ side, height, x, y }) => {
    const start = side === 'left' ? 5 : 95;
    const bend = side === 'left' ? Math.min(x - 4, 30) : Math.max(x + 4, 70);
    return '<path d="M' + start + ' ' + height + ' H' + bend + ' L' + x + ' ' + y + '"/><circle cx="' + x + '" cy="' + y + '" r=".85"/>';
  }).join('');
  const labels = marks.map(({ name, side, height }) =>
    '<span class="study-label ' + side + '" style="top:' + height + '%">' + name + '</span>').join('');
  return `<button type="button" class="study" data-study="${id}" aria-label="Prozkoumat suroviny · ${byId[id].name}" aria-pressed="false" aria-describedby="${description}">
    ${image}<span class="study-annotations" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${labels}</span>
    <span class="study-plus" aria-hidden="true"></span></button><span hidden id="${description}">${marks.map(m => m.name).join(', ')}</span>`;
}

// Each strip contains a clean background followed by the photographed cutouts.
// All layers for one flavour arrive in a single request.
const studyTextures = new Map();

function loadStudyTexture(id) {
  if (!studyTextures.has(id)) {
    const image = new Image();
    image.src = 'images/motion/' + id + '.webp';
    const ready = image.decode().then(() => image.src).catch(() => {
      studyTextures.delete(id);
      return null;
    });
    studyTextures.set(id, ready);
  }
  return studyTextures.get(id);
}

async function ingredientMotion(button, open) {
  let layers = button.querySelector('.study-layers');
  if (!open) {
    if (layers) {
      layers.classList.remove('apart');
      setTimeout(() => {
        if (!layers.classList.contains('apart')) layers.remove();
      }, 460);
    }
    return;
  }
  if (reducedIngredientMotion.matches) return;
  if (!layers) {
    const id = button.dataset.study;
    const url = await loadStudyTexture(id);
    if (!url || !button.isConnected || button.getAttribute('aria-pressed') !== 'true' || reducedIngredientMotion.matches) return;
    layers = button.querySelector('.study-layers');
    if (!layers) {
      const travel = ingredientStudies[id].travel;
      layers = document.createElement('span');
      layers.className = 'study-layers';
      layers.setAttribute('aria-hidden', 'true');
      layers.style.setProperty('--texture', 'url("' + url + '")');
      layers.style.setProperty('--strip-width', (travel.length + 1) * 100 + '%');
      [[0, 0], ...travel].forEach(([dx, dy], index) => {
        const piece = document.createElement('span');
        piece.className = 'study-piece';
        piece.style.backgroundPositionX = (index / travel.length * 100) + '%';
        piece.style.setProperty('--dx', dx + '%');
        piece.style.setProperty('--dy', dy + '%');
        layers.append(piece);
      });
      button.insertBefore(layers, button.querySelector('.study-annotations'));
      // Commit the starting position so the first hover also animates.
      layers.getBoundingClientRect();
    }
  }
  layers.classList.add('apart');
}

function setIngredientStudy(button, open) {
  if (!button || (open && button.closest('.magnifying'))) return;
  if (open && openStudy && openStudy !== button) setIngredientStudy(openStudy, false);
  if (open === (button.getAttribute('aria-pressed') === 'true')) return;
  button.setAttribute('aria-pressed', String(open));
  openStudy = open ? button : null;
  button.classList.toggle('unfolded', open);
  ingredientMotion(button, open);
}

function closeIngredientStudy() {
  setIngredientStudy(openStudy, false);
}
document.addEventListener('pointerover', event => {
  const study = event.target.closest('.study');
  if (study && event.pointerType === 'mouse' && !study.contains(event.relatedTarget)) setIngredientStudy(study, true);
});
document.addEventListener('pointerout', event => {
  const study = event.target.closest('.study');
  if (study && event.pointerType === 'mouse' && !study.contains(event.relatedTarget)) setIngredientStudy(study, false);
});
document.addEventListener('pointerdown', event => {
  if (openStudy && !openStudy.contains(event.target)) closeIngredientStudy();
});
document.addEventListener('click', event => {
  const study = event.target.closest('.study');
  if (study) setIngredientStudy(study, study.getAttribute('aria-pressed') !== 'true');
});
document.addEventListener('focusout', event => {
  if (event.target === openStudy) closeIngredientStudy();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && openStudy?.isConnected) {
    event.preventDefault();
    closeIngredientStudy();
  }
});
