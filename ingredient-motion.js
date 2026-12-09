'use strict';

const reducedIngredientMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let openStudy = null;
let studyPinned = false;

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
    ${image}<span class="study-annotations" id="${description}-notes" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${labels}</span>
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

function studyFor(target) {
  const control = target?.closest?.('.study, .study-caption');
  if (!control) return null;
  return control.matches('.study') ? control : control.closest('.diptych-side').querySelector('.study');
}

function reflectStudy(study, open, pinned) {
  const caption = study.closest('.diptych-side').querySelector('.study-caption');
  if (caption) {
    caption.setAttribute('aria-expanded', String(open));
    caption.textContent = pinned ? 'Skrýt popisky' : open ? 'Ponechat popisky' : 'Prozkoumat suroviny';
  }
  if (open === study.classList.contains('unfolded')) return;
  study.setAttribute('aria-pressed', String(open));
  study.classList.toggle('unfolded', open);
  ingredientMotion(study, open);
}

function closeIngredientStudy() {
  if (openStudy) reflectStudy(openStudy, false, false);
  openStudy = null;
  studyPinned = false;
}

function showIngredientStudy(study, pin) {
  if (openStudy !== study) closeIngredientStudy();
  openStudy = study;
  studyPinned = pin;
  reflectStudy(study, true, pin);
}

document.addEventListener('pointerover', event => {
  const study = event.target.closest('.study');
  if (study && event.pointerType === 'mouse' && !studyPinned && !study.closest('.magnifying') && !study.contains(event.relatedTarget)) {
    showIngredientStudy(study, false);
  }
});
document.addEventListener('pointerout', event => {
  if (event.pointerType === 'mouse' && !studyPinned && openStudy && studyFor(event.target) === openStudy && studyFor(event.relatedTarget) !== openStudy) {
    closeIngredientStudy();
  }
});
document.addEventListener('pointerdown', event => {
  if (openStudy && studyFor(event.target) !== openStudy) closeIngredientStudy();
});
document.addEventListener('click', event => {
  const study = studyFor(event.target);
  if (!study) return;
  if (openStudy === study && studyPinned) {
    closeIngredientStudy();
    return;
  }
  const loupe = study.closest('.magnifying')?.querySelector('.lens-switch');
  if (loupe) loupe.click();
  showIngredientStudy(study, true);
});
document.addEventListener('focusout', event => {
  if (openStudy && studyFor(event.target) === openStudy && studyFor(event.relatedTarget) !== openStudy) closeIngredientStudy();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && openStudy?.isConnected) {
    event.preventDefault();
    closeIngredientStudy();
  }
});
