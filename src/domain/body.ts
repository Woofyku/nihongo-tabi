/** Parties du corps que le personnage en 3D sait montrer. */
export const PARTS = [
  'atama', 'kami', 'mayu', 'me', 'hana', 'mimi', 'kuchi', 'ha', 'hige', 'kubi', 'kata', 'mune', 'onaka', 'senaka', 'ude', 'hiji', 'te', 'yubi', 'momo', 'hiza', 'ashi',
] as const;
export type Part = (typeof PARTS)[number];
