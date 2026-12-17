export const DURATION = 18.65;

/** Scene boundaries in the new video (original audio − 22.70s). */
export const SCENES = [0, 2.17, 5.05, 7.73, 9.79, 13.34, 15.68, 18.38];

/** Voice-over lines, shifted so that original 00:22.70 → 00:00.00. */
export const CAPTIONS: { a: number; b: number; text: string }[] = [
  { a: 0.0, b: 2.17, text: 'The records, the actual numbers.' },
  { a: 2.3, b: 5.05, text: 'And what I found was stranger than the stories.' },
  { a: 5.18, b: 7.73, text: 'One fortune has historical records behind it.' },
  { a: 7.87, b: 9.79, text: 'Another comes from a magazine list.' },
  { a: 9.91, b: 13.34, text: 'And another comes from a website published in 2012.' },
  { a: 13.52, b: 15.68, text: 'Eleven contenders, one tier list.' },
  { a: 15.8, b: 18.38, text: 'Let’s find out who really had the most money.' },
];

export const fmt = (t: number) => {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
};
