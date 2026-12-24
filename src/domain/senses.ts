import type { FormId } from './conjugation';
import { shuffle, type Choice, type Rng } from './exercises';
import type { SoundForm } from './verbs';

/** Où se place l'action par rapport à maintenant : le petit schéma de chaque idée. */
export type Moment = 'now' | 'lasting' | 'habit' | 'past' | 'once' | 'several' | 'next';
/** `key` : ce qui se surligne dans la phrase, écrit pareil. */
export interface SenseExample { jp: string; key: string; fr: string }
/** Une idée exprimée par la forme. `clue` : ce qui aide à la reconnaître. */
export interface Sense { id: string; name: string; clue: string; form: FormId; moment?: Moment; examples: SenseExample[] }
export interface Sheet { id: string; sign: string; title: string; about: string; intro: string; table?: SoundForm; /** Une seule règle du cours explique toute la fiche : celle qui porte cette forme. */ rule?: FormId; senses: Sense[] }

const x = (marked: string, fr: string): SenseExample => { const [a, key, b] = marked.split('*') as [string, string, string]; return { jp: a + key + b, key, fr }; };

/** Les formes, chacune avec les idées qu'elle permet de dire. Phrases écrites pour le site. */
export const SHEETS: readonly Sheet[] = [
  { id: 'te-imasu', sign: 'て います', title: 'Forme en て います', about: 'En cours, un état, une habitude', intro: 'La même forme pour trois idées. Le verbe et les mots autour disent laquelle.', senses: [
    { id: 'cours', name: 'Action en cours', clue: 'On est en train de le faire. Souvent avec 今[いま], maintenant.', form: 'teimasu', moment: 'now', examples: [
      x('今[いま] 本[ほん]を *読[よ]んで います*。', 'Je suis en train de lire'), x('子[こ]どもが 公園[こうえん]で *遊[あそ]んで います*。', 'Les enfants jouent dans le parc'), x('母[はは]は 今[いま] 電話[でんわ]で *話[はな]して います*。', 'Ma mère est au téléphone'), x('雨[あめ]が *降[ふ]って います*。', 'Il pleut')] },
    { id: 'etat', name: 'État qui dure', clue: 'L’action est finie, son résultat reste. Je me suis marié, donc je suis marié.', form: 'teimasu', moment: 'lasting', examples: [
      x('姉[あね]は *結婚[けっこん]して います*。', 'Ma grande sœur est mariée'), x('窓[まど]が *開[あ]いて います*。', 'La fenêtre est ouverte'), x('赤[あか]い 帽子[ぼうし]を *かぶって います*。', 'Elle porte un chapeau rouge'), x('その 人[ひと]を *知[し]って います*。', 'Je connais cette personne')] },
    { id: 'habitude', name: 'Habitude', clue: 'Ce que l’on fait régulièrement : métier, études, routine. Souvent avec 毎日[まいにち], tous les jours.', form: 'teimasu', moment: 'habit', examples: [
      x('毎朝[まいあさ] *走[はし]って います*。', 'Je cours tous les matins'), x('父[ちち]は 病院[びょういん]で *働[はたら]いて います*。', 'Mon père travaille dans un hôpital'), x('大学[だいがく]で 音楽[おんがく]を *勉強[べんきょう]して います*。', 'J’étudie la musique à l’université'), x('毎週[まいしゅう] プールに *行[い]って います*。', 'Je vais à la piscine toutes les semaines')] }] },
  { id: 'ta', sign: '〜た', title: 'Forme en た', about: 'Le passé, une expérience, un conseil', intro: 'Elle se construit comme la forme en て : て devient た, で devient だ.', table: 'ta', senses: [
    { id: 'passe', name: 'Passé familier', clue: 'Le même sens que ました, entre amis ou en famille.', form: 'ta', moment: 'past', examples: [
      x('昨日[きのう] 映画[えいが]を *見[み]た*。', 'J’ai vu un film hier'), x('もう ごはんを *食[た]べた*。', 'J’ai déjà mangé'), x('先週[せんしゅう] 友[とも]だちに *会[あ]った*。', 'J’ai vu un ami la semaine dernière')] },
    { id: 'experience', name: 'Expérience', clue: '〜た ことが あります : on l’a déjà fait, au moins une fois dans sa vie.', form: 'takoto', moment: 'once', examples: [
      x('日本[にほん]に *行[い]った ことが あります*。', 'Je suis déjà allé·e au Japon'), x('馬[うま]に *乗[の]った ことが あります*。', 'J’ai déjà fait du cheval'), x('この 歌[うた]を *聞[き]いた ことが あります*。', 'J’ai déjà entendu cette chanson')] },
    { id: 'liste', name: 'Entre autres', clue: '〜たり 〜たり します : des exemples de ce que l’on fait, sans ordre et sans tout dire.', form: 'tari', moment: 'several', examples: [
      x('休[やす]みは 本[ほん]を *読[よ]んだり*、寝[ね]たり します。', 'Pendant les vacances, je lis, je dors, entre autres'), x('週末[しゅうまつ]は 買[か]い物[もの]を *したり*、友[とも]だちに 会[あ]ったり します。', 'Le week-end, je fais des courses, je vois des amis'), x('パーティーで *歌[うた]ったり*、踊[おど]ったり しました。', 'À la fête, on a chanté, dansé…')] },
    { id: 'conseil', name: 'Conseiller', clue: '〜た ほうが いいです : il vaut mieux le faire. La forme est au passé, mais le conseil porte sur la suite.', form: 'tahouga', examples: [
      x('薬[くすり]を *飲[の]んだ ほうが いいです*。', 'Il vaut mieux prendre un médicament'), x('早[はや]く *寝[ね]た ほうが いいです*よ。', 'Tu ferais mieux de te coucher tôt'), x('傘[かさ]を *持[も]って 行[い]った ほうが いいです*。', 'Il vaut mieux emporter un parapluie')] }] },
  { id: 'te', sign: '〜て', title: 'Forme en て', about: 'Demander, permettre, interdire, enchaîner', intro: 'Seule, elle enchaîne deux actions. Avec une suite, elle demande, permet ou interdit.', table: 'te', senses: [
    { id: 'puis', name: 'Enchaîner', clue: 'D’abord ceci, puis cela. Le temps est donné par le dernier verbe.', form: 'te', examples: [x('家[いえ]に *帰[かえ]って*、手[て]を 洗[あら]います。', 'Je rentre, puis je me lave les mains'), x('朝[あさ] *起[お]きて*、水[みず]を 飲[の]みました。', 'Je me suis levé·e, puis j’ai bu de l’eau')] },
    { id: 'demander', name: 'Demander', clue: '〜て ください : une demande polie.', form: 'tekudasai', examples: [x('もう 一度[いちど] *言[い]って ください*。', 'Redites-le, s’il vous plaît'), x('ここに 名前[なまえ]を *書[か]いて ください*。', 'Écrivez votre nom ici, s’il vous plaît')] },
    { id: 'permettre', name: 'Permission', clue: '〜ても いいです : c’est permis. Avec か, on demande la permission.', form: 'temoii', examples: [x('この 水[みず]を *飲[の]んでも いいですか*。', 'Je peux boire cette eau ?'), x('もう *帰[かえ]っても いいです*よ。', 'Tu peux rentrer')] },
    { id: 'interdire', name: 'Interdiction', clue: '〜ては いけません : il ne faut pas.', form: 'tewaikemasen', examples: [x('ここで 写真[しゃしん]を *撮[と]っては いけません*。', 'Il est interdit de prendre des photos ici'), x('この 川[かわ]で *泳[およ]いでは いけません*。', 'Il est interdit de nager dans cette rivière')] },
    { id: 'essayer', name: 'Essayer', clue: '〜て みます : le faire pour voir ce que cela donne.', form: 'temimasu', examples: [x('この ケーキを *食[た]べて みます*。', 'Je vais goûter ce gâteau'), x('新[あたら]しい 店[みせ]に *行[い]って みます*。', 'Je vais essayer le nouveau magasin')] }] },
  { id: 'nai', sign: '〜ない', title: 'Forme en ない', about: 'Dire non, demander de ne pas faire, déconseiller', intro: 'La négation familière. C’est aussi la base de plusieurs tournures.', table: 'nai', senses: [
    { id: 'non', name: 'Ne pas faire', clue: 'Le même sens que ません, entre amis ou en famille.', form: 'nai', examples: [x('今日[きょう]は どこにも *行[い]かない*。', 'Je ne vais nulle part aujourd’hui'), x('肉[にく]を *食[た]べない*。', 'Je ne mange pas de viande')] },
    { id: 'pas', name: 'Demander de ne pas faire', clue: '〜ないで ください : une demande polie, plus douce qu’une interdiction.', form: 'naidekudasai', examples: [x('ここに 車[くるま]を *止[と]めないで ください*。', 'Ne garez pas votre voiture ici, s’il vous plaît'), x('名前[なまえ]を *忘[わす]れないで ください*。', 'N’oubliez pas mon nom')] },
    { id: 'passe', name: 'Ne pas avoir fait', clue: 'ない devient なかった, comme un adjectif en い.', form: 'nakatta', examples: [x('昨日[きのう] *寝[ね]なかった*。', 'Je n’ai pas dormi hier'), x('誰[だれ]も *来[こ]なかった*。', 'Personne n’est venu')] },
    { id: 'conseil', name: 'Déconseiller', clue: '〜ない ほうが いいです : il vaut mieux ne pas le faire.', form: 'naihouga', examples: [x('今日[きょう]は お酒[さけ]を *飲[の]まない ほうが いいです*。', 'Il vaut mieux ne pas boire d’alcool aujourd’hui'), x('この 道[みち]は *通[とお]らない ほうが いいです*よ。', 'Il vaut mieux ne pas passer par cette rue')] }] },
  { id: 'dictionnaire', sign: '〜う', title: 'Forme du dictionnaire', about: 'Avant de, savoir faire', intro: 'La forme neutre du verbe, celle des dictionnaires. Entre amis, elle remplace ます.', table: 'dictionary', senses: [
    { id: 'familier', name: 'Présent familier', clue: 'Le même sens que ます, entre amis ou en famille.', form: 'dictionary', examples: [x('明日[あした] 海[うみ]に *行[い]く*。', 'Je vais à la mer demain'), x('毎日[まいにち] コーヒーを *飲[の]む*。', 'Je bois du café tous les jours')] },
    { id: 'avant', name: 'Avant de', clue: '〜まえに : on dit ici ce qui vient après. Avec un nom, il faut の : 食事[しょくじ]の まえに.', form: 'maeni', examples: [x('*寝[ね]る まえに*、歯[は]を 磨[みが]きます。', 'Je me brosse les dents avant de dormir'), x('*出[で]る まえに*、電気[でんき]を 消[け]します。', 'J’éteins la lumière avant de sortir')] },
    { id: 'savoir', name: 'Savoir faire, pouvoir', clue: '〜ことが できます : un talent, ou une possibilité.', form: 'kotoga', examples: [x('馬[うま]に *乗[の]る ことが できます*。', 'Je sais monter à cheval'), x('ここで 切符[きっぷ]を *買[か]う ことが できます*。', 'On peut acheter des billets ici')] }] },
  { id: 'masu', sign: '〜ます', title: 'Base de ます', about: 'Envie, but, en même temps, façon de', intro: 'On enlève ます et on ajoute la suite. C’est la plus simple : la base ne change jamais.', senses: [
    { id: 'envie', name: 'Envie', clue: '〜たいです : ce que l’on a envie de faire, en parlant de soi.', form: 'tai', examples: [x('海[うみ]で *泳[およ]ぎたいです*。', 'J’ai envie de nager dans la mer'), x('少[すこ]し *休[やす]みたいです*。', 'J’aimerais me reposer un peu')] },
    { id: 'but', name: 'Aller pour', clue: '〜に 行[い]きます : on se déplace dans ce but.', form: 'niiku', examples: [x('友[とも]だちに *会[あ]いに 行[い]きます*。', 'Je vais voir un ami'), x('パンを *買[か]いに 行[い]きます*。', 'Je vais acheter du pain')] },
    { id: 'pendant', name: 'En même temps', clue: '〜ながら : deux actions à la fois, par la même personne.', form: 'nagara', examples: [x('音楽[おんがく]を *聞[き]きながら*、歩[ある]きます。', 'Je marche en écoutant de la musique'), x('お茶[ちゃ]を *飲[の]みながら*、話[はな]しましょう。', 'Parlons en buvant un thé')] },
    { id: 'proposer', name: 'Proposer', clue: '〜ましょう : faisons-le ensemble.', form: 'mashou', examples: [x('一緒[いっしょ]に *食[た]べましょう*。', 'Mangeons ensemble'), x('駅[えき]で *会[あ]いましょう*。', 'Retrouvons-nous à la gare')] },
    { id: 'facon', name: 'Façon de faire', clue: '〜かた : on obtient un nom, et l’objet du verbe prend の.', form: 'kata', examples: [x('この 魚[さかな]の *食[た]べかた*を 教[おし]えて ください。', 'Montrez-moi comment manger ce poisson'), x('箸[はし]の *使[つか]いかた*は 難[むずか]しいです。', 'Se servir de baguettes est difficile')] }] },
  { id: 'nom', sign: '〜 本[ほん]', title: 'Verbe devant un nom', about: 'Le livre que j’ai lu, que je lis', intro: 'Là où le français ajoute « que » ou « qui » après le nom, le japonais place le verbe juste avant, sans rien entre les deux. Le verbe est à la forme neutre, jamais en ます.', rule: 'teiru', senses: [
    { id: 'fait', name: 'Déjà fait', clue: 'Forme en た, puis le nom : l’action est finie.', form: 'ta', moment: 'past', examples: [
      x('これは 去年[きょねん] *撮[と]った* 写真[しゃしん]です。', 'C’est une photo que j’ai prise l’année dernière'), x('母[はは]が *作[つく]った* ケーキは おいしいです。', 'Le gâteau que ma mère a fait est bon'), x('昨日[きのう] *会[あ]った* 人[ひと]は 先生[せんせい]です。', 'La personne que j’ai rencontrée hier est professeur')] },
    { id: 'encours', name: 'En train de se faire', clue: 'Forme en て, puis いる et le nom : l’action a lieu en ce moment, ou son résultat dure.', form: 'teiru', moment: 'now', examples: [
      x('あそこで *歌[うた]って いる* 人[ひと]は だれですか。', 'Qui est la personne qui chante là-bas ?'), x('赤[あか]い 帽子[ぼうし]を *かぶって いる* 人[ひと]は 妹[いもうと]です。', 'La personne qui porte un chapeau rouge est ma petite sœur'), x('今[いま] *使[つか]って いる* 辞書[じしょ]は 便利[べんり]です。', 'Le dictionnaire que j’utilise en ce moment est pratique')] },
    { id: 'afaire', name: 'À venir, ou d’habitude', clue: 'Forme du dictionnaire, puis le nom : ce que l’on va faire, ou ce que l’on fait régulièrement.', form: 'dictionary', moment: 'next', examples: [
      x('明日[あした] *会[あ]う* 友[とも]だちは 医者[いしゃ]です。', 'L’ami que je vois demain est médecin'), x('これは パーティーで *着[き]る* 着物[きもの]です。', 'C’est le kimono que je vais porter à la fête'), x('毎朝[まいあさ] *乗[の]る* 電車[でんしゃ]は 八時[はちじ]に 来[き]ます。', 'Le train que je prends tous les matins arrive à huit heures')] }] },
];

/** La phrase est donnée, il faut reconnaître l'idée. */
export function makeSenseQuiz(sheet: Sheet, sense: Sense, example: SenseExample, rng: Rng): Choice {
  const others = shuffle(sheet.senses.filter((s) => s !== sense), rng).slice(0, 3);
  const base = sheet.senses.every((s) => s.form === sense.form);
  return { ask: base ? `Que veut dire ${sheet.sign} ici ?` : 'Quelle idée cette phrase exprime-t-elle ?', prompt: example.jp, options: shuffle([sense, ...others].map((s) => s.name), rng), answer: sense.name, explain: `« ${example.fr} ». ${sense.name} : ${sense.clue}` };
}
