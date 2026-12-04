/**
 * General definitions of technical terms (not product data). Shown only when
 * the term appears in the visible sheet, labelled "general definition".
 */
export const GLOSSARY: Array<{ term: string; pattern: RegExp; definition: string }> = [
  { term: "Tubeless", pattern: /tubeless/i, definition: "A tyre set-up without an inner tube, sealed with liquid sealant. It lowers the risk of pinch flats." },
  { term: "Cassette", pattern: /cassette/i, definition: "The cluster of rear sprockets. “11/44T” means the smallest has 11 teeth and the largest 44." },
  { term: "1x / single chainring", pattern: /1x12|mono plateau/i, definition: "One chainring at the front and no front derailleur: simpler shifting and less maintenance." },
  { term: "Hydraulic disc brakes", pattern: /disques? hydrauliques?|hydrauliques? .*disques?/i, definition: "Pads clamp a rotor using fluid pressure: strong, consistent braking, also in wet or muddy conditions." },
  { term: "Thru-axle", pattern: /axe traversant/i, definition: "An axle that passes through the hub and frame, stiffer and more secure than a quick release." },
  { term: "Centerlock", pattern: /centerlock/i, definition: "A splined standard for mounting brake rotors, held by a lockring." },
  { term: "Flare", pattern: /flare/i, definition: "How much the lower part of a drop handlebar angles outward, for more control off-road." },
  { term: "Reach & drop", pattern: /\breach\b|\bdrop\b/i, definition: "Reach: how far the handlebar extends forward. Drop: the height difference between its top and lower parts." },
  { term: "Stem", pattern: /potence/i, definition: "The part connecting the handlebar to the fork. Its length changes how stretched your riding position is." },
  { term: "Gravel bike", pattern: /gravel/i, definition: "A drop-handlebar bike with wider tyres, made for mixed surfaces: roads, gravel paths and dirt tracks." },
  { term: "Terry loops", pattern: /bouclette/i, definition: "A looped knit that adds cushioning and absorbs moisture where the foot rubs most." },
  { term: "Elastane", pattern: /[ée]lasthanne/i, definition: "A stretchy synthetic fibre that helps a garment keep its shape." },
  { term: "Polyamide", pattern: /polyamide/i, definition: "A durable synthetic fibre (nylon family) that adds resistance to abrasion." },
  { term: "CO₂e", pattern: /CO₂e|CO2e/i, definition: "Carbon dioxide equivalent: one unit summarising the impact of different greenhouse gases." },
];

export function termsIn(text: string) {
  return GLOSSARY.filter((g) => g.pattern.test(text));
}
