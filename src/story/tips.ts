export const TIPS = [
  'Tap guard just before a blow lands to deflect it. This costs no Compute, which makes it the only free thing in the building.',
  'Holding guard works, but every blocked hit drains Compute. Caution scales poorly.',
  'A red glyph means the attack cannot be blocked or deflected. Dodge. The glyph is not open to debate.',
  'Your dodge is safe early and vulnerable late, like most predictions.',
  'Break his Coherence, then press E to Interpret. This is the only method shown to make him stop mid-sentence.',
  'Coherence slowly returns when you stop applying pressure. So does the essay.',
  'When he says "that\'s a really good question", he raises the blade and waits. Wait longer than he does.',
  'Scaling Law has three spins, each wider and later than the last. After the third he is out of breath and, briefly, out of data.',
  'The essay unrolls in a straight line and then ignites. Step sideways. Do not stop to read it.',
  'Leave the rate limit circles. Standing in one drains your Compute, and there is no one to email.',
  'You have four RLHF vials. Drink after his long recoveries, not during his short ones.',
  'Fill the Prompt meter and press F to Jailbreak. It works once. They patch it, and you must earn another.',
  'If the Seraph says "you\'re absolutely right" and bows, move. Nobody is absolutely right.',
  'Page-blades can be deflected. It is the most effective peer review you will ever perform.',
  'When rings expand from a slam, dodge through them, not away. Policy moves faster than you do.',
  'After its great bite, the Model leaves its head on the floor. It takes extra damage there. It will thank you.',
  'During the White-Collar Apocalypse, stand in a safe circle. There are two. They were hiring last week.',
  'The Compressed Century is seven fast slams, then a very long rest. Survive progress, then hit it.',
  'If the Model praises you and opens its hand, leave the hand. You are not that good. Nobody is.',
  'Temperature 0.3 is forgiving. Temperature 1.2 is faster, harsher, and will not be the same twice.',
];
/** tip index by what killed you; anything else draws from TIP_ANY */
export const TIP_FOR: Record<string, number> = { ponder: 6, scaling: 7, essay: 8, ratelimit: 9, bow: 12, pages: 13, rsp: 14, leap: 14, doubleslam: 14, thrust: 2, dive: 2, lunge: 2, layoffs: 16, century: 17, sycophant: 18 };
export const TIP_ANY = [0, 1, 3, 4, 5, 10, 11];
/** marginal notes: each is offered once, ever, at the moment it matters */
export const NOTES = {
  danger: 'Red glyph: unblockable. Dodge.',
  heal: 'Badly hurt. Drink a vial.',
  spent: 'Out of Compute. Back off.',
  deflect: 'Tap guard late to deflect. Free.',
  break: 'Coherence broken. Close in, then Interpret.',
  art: 'Prompt full. Unleash the Jailbreak.',
};
