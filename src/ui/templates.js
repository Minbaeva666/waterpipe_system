// // src/ui/templates.js
export function createProfileView({ img, label }) {
  const root = document.createElement('div');
  root.className = 'profil-view'; 

  const pic = document.createElement('img');
  pic.className = 'profil-img';
  pic.alt = label || '';
  pic.decoding = 'async';
  pic.loading = 'lazy';
  pic.src = img;

  const text = document.createElement('span');
  text.className = 'profil-label';
  text.textContent = label || '';

  root.append(pic, text);
  return root;
}


