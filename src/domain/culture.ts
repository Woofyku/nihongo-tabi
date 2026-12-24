/** Fêtes et jours fériés. Textes écrits pour le site, à partir de faits connus de tous. */
export const FESTIVAL_IDS = ['shougatsu', 'setsubun', 'hina', 'hanami', 'kodomo', 'aoi', 'tanabata', 'obon', 'tsukimi', 'oomisoka'] as const;
export type FestivalId = (typeof FESTIVAL_IDS)[number];
/** `month` et `day` servent à ranger et à annoncer la prochaine fête ; `when` est ce qui s'affiche. */
export interface Festival { id: FestivalId; jp: string; fr: string; when: string; month: number; day: number; text: string; words: [jp: string, fr: string][] }

export const FESTIVALS: readonly Festival[] = [
  { id: 'shougatsu', jp: 'お正月[しょうがつ]', fr: 'le Nouvel An', when: 'Du 1er au 3 janvier', month: 1, day: 1, text: 'La plus grande fête de l’année, en famille. On va au temple ou au sanctuaire souhaiter santé et bonheur, et les cartes de vœux arrivent toutes le 1er janvier.', words: [['初詣[はつもうで]', 'première visite au sanctuaire'], ['年賀状[ねんがじょう]', 'carte de vœux'], ['あけまして おめでとう ございます', 'bonne année']] },
  { id: 'setsubun', jp: '節分[せつぶん]', fr: 'la veille du printemps', when: 'Vers le 3 février', month: 2, day: 3, text: 'On lance des graines de soja pour chasser les démons de la maison et faire entrer la chance.', words: [['鬼[おに]', 'démon'], ['鬼[おに]は 外[そと]、福[ふく]は 内[うち]', 'dehors les démons, dedans le bonheur']] },
  { id: 'hina', jp: 'ひな祭[まつ]り', fr: 'la fête des poupées', when: '3 mars', month: 3, day: 3, text: 'Les familles qui ont une fille exposent des poupées en kimono et lui souhaitent de grandir heureuse.', words: [['ひな人形[にんぎょう]', 'poupée de la fête']] },
  { id: 'hanami', jp: 'お花見[はなみ]', fr: 'la fête des cerisiers', when: 'Fin mars, début avril', month: 4, day: 1, text: 'On pique-nique entre amis ou entre collègues sous les cerisiers en fleur. Elles ne tiennent qu’une semaine environ.', words: [['桜[さくら]', 'cerisier'], ['お弁当[べんとう]', 'repas à emporter']] },
  { id: 'kodomo', jp: 'こどもの日[ひ]', fr: 'la fête des enfants', when: '5 mai', month: 5, day: 5, text: 'On souhaite force et santé aux enfants. C’était autrefois la fête des garçons. Des carpes en tissu flottent au-dessus des maisons : ce poisson remonte les torrents.', words: [['こいのぼり', 'carpe en tissu']] },
  { id: 'aoi', jp: '葵祭[あおいまつり]', fr: 'la fête d’Aoi, à Kyoto', when: '15 mai', month: 5, day: 15, text: 'Une des trois grandes fêtes de Kyoto. Un cortège en costumes d’il y a mille ans traverse la ville, décoré de feuilles.', words: [['祭[まつ]り', 'fête, festival'], ['行列[ぎょうれつ]', 'cortège, défilé'], ['京都[きょうと]', 'Kyoto']] },
  { id: 'tanabata', jp: '七夕[たなばた]', fr: 'la fête des étoiles', when: '7 juillet', month: 7, day: 7, text: 'Deux amoureux séparés par la Voie lactée, la Tisserande et le Bouvier, ne se retrouvent que cette nuit-là. On écrit un vœu sur un papier et on l’accroche à un bambou.', words: [['短冊[たんざく]', 'papier à vœu'], ['星[ほし]', 'étoile']] },
  { id: 'obon', jp: 'お盆[ぼん]', fr: 'la fête des ancêtres', when: 'Mi-août', month: 8, day: 13, text: 'Les âmes des ancêtres reviennent voir leur famille. On rentre au village natal, on visite les tombes, et des lanternes montrent le chemin.', words: [['お墓[はか]', 'tombe'], ['盆踊[ぼんおど]り', 'danse de la fête']] },
  { id: 'tsukimi', jp: 'お月見[つきみ]', fr: 'la contemplation de la lune', when: 'Mi-septembre à début octobre', month: 9, day: 20, text: 'On admire la plus belle pleine lune de l’année, avec des boulettes de riz et des herbes d’automne.', words: [['月[つき]', 'lune'], ['団子[だんご]', 'boulette de riz']] },
  { id: 'oomisoka', jp: '大[おお]みそか', fr: 'le dernier jour de l’année', when: '31 décembre', month: 12, day: 31, text: 'On finit le grand ménage, on prépare les plats du Nouvel An et on mange de longues nouilles. À minuit, les cloches des temples sonnent 108 fois.', words: [['おせち料理[りょうり]', 'plats du Nouvel An'], ['大掃除[おおそうじ]', 'grand ménage'], ['年越[としこ]しそば', 'nouilles du réveillon']] },
];

/** Un jour férié : date fixe, énième lundi du mois, ou équinoxe calculé. */
type Rule = { day: number } | { monday: number } | { equinox: 'spring' | 'autumn' };
export interface Holiday { jp: string; fr: string; month: number; rule: Rule; about: string }
export const HOLIDAYS: readonly Holiday[] = [
  { jp: '元日[がんじつ]', fr: 'Jour de l’An', month: 1, rule: { day: 1 }, about: 'le premier jour de l’année' },
  { jp: '成人[せいじん]の 日[ひ]', fr: 'Jour des nouveaux adultes', month: 1, rule: { monday: 2 }, about: 'les jeunes adultes fêtent leur majorité, souvent en kimono' },
  { jp: '建国記念[けんこくきねん]の 日[ひ]', fr: 'Fondation du pays', month: 2, rule: { day: 11 }, about: 'la naissance légendaire du Japon' },
  { jp: '天皇誕生日[てんのうたんじょうび]', fr: 'Anniversaire de l’Empereur', month: 2, rule: { day: 23 }, about: 'il change avec chaque empereur' },
  { jp: '春分[しゅんぶん]の 日[ひ]', fr: 'Équinoxe de printemps', month: 3, rule: { equinox: 'spring' }, about: 'le jour et la nuit sont égaux' },
  { jp: '昭和[しょうわ]の 日[ひ]', fr: 'Jour de Shôwa', month: 4, rule: { day: 29 }, about: 'l’anniversaire de l’empereur Shôwa, mort en 1989' },
  { jp: '憲法記念日[けんぽうきねんび]', fr: 'Jour de la Constitution', month: 5, rule: { day: 3 }, about: 'la Constitution de 1947' },
  { jp: 'みどりの 日[ひ]', fr: 'Jour de la nature', month: 5, rule: { day: 4 }, about: 'みどり veut dire « vert »' },
  { jp: 'こどもの 日[ひ]', fr: 'Jour des enfants', month: 5, rule: { day: 5 }, about: 'le jour des carpes en tissu' },
  { jp: '海[うみ]の 日[ひ]', fr: 'Jour de la mer', month: 7, rule: { monday: 3 }, about: 'on remercie la mer' },
  { jp: '山[やま]の 日[ひ]', fr: 'Jour de la montagne', month: 8, rule: { day: 11 }, about: 'férié depuis 2016' },
  { jp: '敬老[けいろう]の 日[ひ]', fr: 'Jour des personnes âgées', month: 9, rule: { monday: 3 }, about: 'on fête ses grands-parents' },
  { jp: '秋分[しゅうぶん]の 日[ひ]', fr: 'Équinoxe d’automne', month: 9, rule: { equinox: 'autumn' }, about: 'on visite les tombes' },
  { jp: 'スポーツの 日[ひ]', fr: 'Jour du sport', month: 10, rule: { monday: 2 }, about: 'appelé 体育[たいいく]の 日[ひ] jusqu’en 2019' },
  { jp: '文化[ぶんか]の 日[ひ]', fr: 'Jour de la culture', month: 11, rule: { day: 3 }, about: 'expositions et remises de prix' },
  { jp: '勤労感謝[きんろうかんしゃ]の 日[ひ]', fr: 'Jour de reconnaissance du travail', month: 11, rule: { day: 23 }, about: 'on remercie ceux qui travaillent' },
];

/** Le jour du mois où tombe ce jour férié. L'équinoxe suit la formule usuelle, juste jusqu'en 2099. */
export function holidayDay({ month, rule }: Holiday, year: number): number {
  if ('day' in rule) return rule.day;
  if ('equinox' in rule) return Math.floor((rule.equinox === 'spring' ? 20.8431 : 23.2488) + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
  const first = new Date(year, month - 1, 1).getDay();
  return 1 + ((8 - first) % 7) + 7 * (rule.monday - 1);
}
/** Jours chômés d'un mois : un férié du dimanche libère le premier jour ouvré qui suit, et un jour pris entre deux fériés l'est aussi. */
export function holidaysIn(year: number, month: number): Map<number, Holiday | 'remplacement' | 'pont'> {
  const found = new Map<number, Holiday | 'remplacement' | 'pont'>(HOLIDAYS.filter((x) => x.month === month).map((x) => [holidayDay(x, year), x]));
  for (const d of [...found.keys()].sort((a, b) => a - b)) if (new Date(year, month - 1, d).getDay() === 0) { let next = d + 1; while (found.has(next)) next++; found.set(next, 'remplacement'); }
  for (const d of [...found.keys()]) if (found.has(d + 2) && !found.has(d + 1) && new Date(year, month - 1, d + 1).getDay() !== 0) found.set(d + 1, 'pont');
  return found;
}

/** La prochaine fête, aujourd'hui compris, et dans combien de jours. */
export function nextFestival(now: Date): { festival: Festival; days: number } {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return FESTIVALS.map((festival) => {
    const at = (y: number): number => Math.round((Date.UTC(y, festival.month - 1, festival.day) - today) / 864e5);
    const days = at(now.getFullYear());
    return { festival, days: days < 0 ? at(now.getFullYear() + 1) : days };
  }).sort((a, b) => a.days - b.days)[0]!;
}

/** Usages de tous les jours, et ce que l'on dit alors. */
export const MANNERS: readonly { id: string; name: string; text: string; words: [jp: string, fr: string][] }[] = [
  { id: 'table', name: 'À table', text: 'On joint les mains avant et après le repas. On ne plante pas ses baguettes dans le riz : ce geste est réservé aux morts.', words: [['いただきます', 'avant de manger'], ['ごちそうさまでした', 'à la fin du repas'], ['箸[はし]', 'baguettes']] },
  { id: 'restaurant', name: 'Au restaurant', text: 'On vous accueille à voix haute, puis on demande combien vous êtes. L’eau et la serviette humide sont offertes, et l’on ne laisse pas de pourboire.', words: [['いらっしゃいませ', 'bienvenue'], ['何名様[なんめいさま]ですか', 'vous êtes combien ? (très poli)'], ['おしぼり', 'serviette humide']] },
  { id: 'maison', name: 'Entrer dans une maison', text: 'On enlève ses chaussures dans l’entrée, avant de monter sur le plancher, et on les tourne vers la porte.', words: [['おじゃまします', 'en entrant chez quelqu’un'], ['玄関[げんかん]', 'entrée'], ['靴[くつ]を 脱[ぬ]ぎます', 'enlever ses chaussures']] },
  { id: 'retour', name: 'Partir et rentrer', text: 'Chaque départ et chaque retour a sa formule, et quelqu’un y répond toujours.', words: [['いってきます', 'je m’en vais'], ['いってらっしゃい', 'bonne journée'], ['ただいま', 'je suis rentré·e'], ['おかえりなさい', 'bon retour']] },
  { id: 'train', name: 'Dans le train', text: 'On ne téléphone pas, on parle bas et l’on fait la queue sur le quai, là où les portes s’ouvriront.', words: [['マナーモード', 'mode silencieux'], ['優先席[ゆうせんせき]', 'place prioritaire']] },
  { id: 'cadeau', name: 'Offrir un cadeau', text: 'On le tend à deux mains. Il est poli de refuser une ou deux fois, et de ne pas l’ouvrir tout de suite. Au retour d’un voyage, on rapporte des douceurs à ses collègues.', words: [['お土産[みやげ]', 'cadeau de voyage'], ['どうぞ', 'tenez, je vous en prie']] },
];
