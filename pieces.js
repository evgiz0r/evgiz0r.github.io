// Chess pieces drawn for this page, on a 45 x 45 box. c: 'w' or 'b'.
const PIECE = {
  p: '<circle cx="22.5" cy="14" r="5.6"/><path d="M17 21h11l-2 3c1 6 4 8 6 11H13c2-3 5-5 6-11z"/><path d="M10.500 35h24v4h-24z"/>',
  r: '<path d="M12 8h5v4h3V8h5v4h3V8h5v9H12z"/><path d="M15 17h15l1.500 17h-18z"/><path d="M9.500 34h26v5h-26z"/>',
  b: '<circle cx="22.500" cy="7" r="2.600"/><path d="M22.500 9.500c6 4 8.500 9 8.500 13 0 4-2.500 6-4.500 7.500h-8c-2-1.500-4.500-3.500-4.500-7.500 0-4 2.500-9 8.500-13z"/><path d="M22.500 15v9M18.500 19h8" class="cut"/><path d="M16 30h13l3 5H13z"/><path d="M10 35h25v4H10z"/>',
  n: '<path d="M14 35c0-8 7-10 7-15-3 2-5 5-9 5-2 0-4-2-3-5 2-5 5-9 9-11l1-4 4 3c8 1 12 8 12 17 0 4-1 7-1 10z"/><circle cx="17.500" cy="14.500" r="1.200" class="dot"/><path d="M11 35h25v4H11z"/>',
  q: '<path d="M8 13l6 9 2-13 6.500 12L29 9l2 13 6-9-4 18H12z"/><circle cx="8" cy="11.500" r="2.300"/><circle cx="16" cy="7.500" r="2.300"/><circle cx="29" cy="7.500" r="2.300"/><circle cx="37" cy="11.500" r="2.300"/><path d="M12 31h21l2 4H10z"/><path d="M9 35h27v4H9z"/>',
  k: '<path d="M21 3h3v3h3v3h-3v4h-3V9h-3V6h3z"/><path d="M22.500 13c3 0 4 2 4 4 7-4 13 0 12 6-1 4-5 6-6 9h-20c-1-3-5-5-6-9-1-6 5-10 12-6 0-2 1-4 4-4z"/><path d="M12 32h21l1 3H11z"/><path d="M9.500 35h26v4h-26z"/>'
};
const pieceSvg = (t, c) => `<svg viewBox="0 0 45 45" class="pc ${c}" aria-hidden="true">${PIECE[t]}</svg>`;
