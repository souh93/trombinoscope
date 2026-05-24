const fs = require('fs');

let content = fs.readFileSync('./public/js/data.js', 'utf-8');
let json = content.replace('window.PERSONS_DATA = ', '').replace(/;\s*$/, '');
let persons = JSON.parse(json);

const fixes = [
  { classe: 'CLASSE MULTI-AGES 2', prenomContient: 'Ambre',   img: 'p002_24_TIMMERMAN_CARVALHO_Ambre.jpg',  nomDisplay: 'TIMMERMAN CARVALHO', prenomDisplay: 'Ambre' },
  { classe: 'Tle STD2A',           prenomContient: 'Bertille', img: 'p012_17_LI_GEY_Bertille.jpg',           nomDisplay: 'LIÉGEY',             prenomDisplay: 'Bertille' },
  { classe: 'Tle ST2S-STMG',       prenomContient: 'Jade',     img: 'p015_20_KNIEB_HLER_Jade.jpg',           nomDisplay: 'KNIEBÜHLER',         prenomDisplay: 'Jade' },
  { classe: '1\u00e8re GA',        prenomContient: 'Sofiane',  img: 'p018_07_BELA_DOUNI_Sofiane.jpg',        nomDisplay: 'BELAÏDOUNI',         prenomDisplay: 'Sofiane' },
  { classe: '1\u00e8re GA',        prenomContient: 'Patricia', img: 'p018_23_J_R_ME_Patricia-Eunice.jpg',    nomDisplay: 'JÉRÔME',             prenomDisplay: 'Patricia-Eunice' },
  { classe: '1\u00e8re ST2S-STMG', prenomContient: 'Maelys',   img: 'p024_09_HOUZ_Ma_lys.jpg',               nomDisplay: 'HOUZÉ',              prenomDisplay: 'Maëlys' },
  { classe: '2nde ASSP-MV',        prenomContient: 'Amandine', img: 'p025_01_A_ECH_Amandine.jpg',            nomDisplay: 'AÏECH',              prenomDisplay: 'Amandine' },
  { classe: '2nde ASSP-MV',        prenomContient: 'Naelle',   img: 'p025_07_CARIT_Naelle.jpg',              nomDisplay: 'CARITÉ',             prenomDisplay: 'Naelle' },
  { classe: '2nde ASSP-MV',        prenomContient: 'Irina',    img: 'p025_18_LARIVI_RE_Irina.jpg',           nomDisplay: 'LARIVIÈRE',          prenomDisplay: 'Irina' },
  { classe: '6C',                  prenomContient: 'Nayla',    img: 'p057_31_ZA_DI_Nayla.jpg',               nomDisplay: 'ZAÏDI',              prenomDisplay: 'Nayla' },
  { classe: 'DNMADe2 IS',          prenomContient: 'Maysam',   img: 'p062_05_EL_HA_MADI_Maysam.jpg',         nomDisplay: 'EL HAÏMADI',         prenomDisplay: 'Maysam' },
];

let corriges = 0;
fixes.forEach(fix => {
  const p = persons.find(p =>
    p.classe === fix.classe &&
    (p.prenom || p.prenom_display || '').toLowerCase().includes(fix.prenomContient.toLowerCase())
  );
  if (p) {
    p.img = fix.img;
    p.nom_display = fix.nomDisplay;
    p.prenom_display = fix.prenomDisplay;
    corriges++;
    console.log('OK:', fix.nomDisplay, fix.prenomDisplay);
  } else {
    console.log('NON TROUVE:', fix.classe, fix.prenomContient);
  }
});

fs.writeFileSync('./public/js/data.js', 'window.PERSONS_DATA = ' + JSON.stringify(persons) + ';');
console.log('\nTotal corriges:', corriges, '/', fixes.length);
console.log('data.js mis a jour.');
