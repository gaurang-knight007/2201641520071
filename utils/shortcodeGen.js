const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
function genRandom(length = 6) {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

function isValidCustomShortcode(s) {
  if (typeof s !== 'string') return false;
  if (s.length < 4 || s.length > 20) return false;
  return /^[A-Za-z0-9\-_]+$/.test(s);
}

module.exports = { genRandom, isValidCustomShortcode };
