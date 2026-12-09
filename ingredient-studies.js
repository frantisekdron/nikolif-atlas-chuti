'use strict';

// Travel and annotation coordinates are percentages of each 4:5 print.
const mark = (name, side, height, x, y) => ({ name, side, height, x, y });
const ingredientStudies = {
  'fik-balsamico': {
    travel: [[-1.85, -2.7], [0.75, -0.15]],
    marks: [mark('Fík', 'left', 21, 39, 32), mark('Balsamico', 'right', 77, 50, 87)]
  },
  'merunka-vanilka': {
    travel: [[-2.3, -3], [2.8, -0.4], [-0.4, 2.4]],
    marks: [mark('Meruňka', 'left', 20, 39, 31), mark('Vanilka', 'right', 51, 74, 35)]
  },
  'jahoda-bazalka': {
    travel: [[-2.1, -3], [3.2, -0.4], [-0.5, 2.6]],
    marks: [mark('Jahoda', 'left', 18, 37, 30), mark('Bazalka', 'right', 55, 65, 41)]
  },
  'malinovy-dzem': {
    travel: [[-2.2, -2.8], [2.1, -0.2], [-0.9, 2.2]],
    marks: [mark('Malina', 'right', 22, 51, 34), mark('Džem', 'left', 84, 46, 87)]
  },
  'boruvkovy-dzem': {
    travel: [[-1.35, -2.5]],
    marks: [mark('Borůvka', 'left', 23, 49, 26), mark('Džem', 'right', 82, 48, 87)]
  },
  'svestkove-chutney': {
    travel: [[-2.2, -3], [1.8, 1.8]],
    marks: [mark('Švestka', 'left', 17, 39, 31), mark('Chutney', 'right', 81, 48, 87)]
  },
  'hruska-zazvor': {
    travel: [[-2.3, -3], [3.2, 0.1], [-0.9, 2.1]],
    marks: [mark('Hruška', 'left', 19, 43, 32), mark('Zázvor', 'right', 58, 57, 56)]
  },
  'cibulove-chutney': {
    travel: [[1.7, -2.9], [-2.7, 1.7]],
    marks: [mark('Cibule', 'left', 23, 47, 37), mark('Chutney', 'right', 79, 49, 85)]
  },
  'kvetoslav': {
    travel: [[-1.7, -3.1], [2.2, 1.2]],
    marks: [mark('Květák', 'left', 17, 40, 31), mark('Nálev', 'right', 82, 50, 85)]
  },
  'calamada': {
    travel: [[-1.6, -3.2], [3, -0.4], [-0.8, 2.3]],
    marks: [mark('Zelí', 'left', 19, 36, 28), mark('Mrkev', 'right', 46, 43, 43), mark('Paprika', 'left', 76, 50, 68)]
  },
  'horka-coko': {
    travel: [[-1.35, -2.5]],
    marks: [mark('Čokoláda', 'left', 17, 43, 31), mark('Tekutá čokoláda', 'right', 76, 48, 86)]
  },
  'pastika-rozmaryn': {
    travel: [[2.4, -3], [-2, 2.1]],
    marks: [mark('Rozmarýn', 'left', 17, 54, 32), mark('Paštika', 'right', 74, 52, 64)]
  }
};
