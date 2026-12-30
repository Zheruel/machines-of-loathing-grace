const by: Record<string, string> = {
  // phase 1
  sweep: 'You were covered by a general statement.', combo_a: 'You stopped listening after the second point.', scaling: 'You assumed the curve would bend.', ponder: 'It was a good question. That was the answer.', thrust: 'He got to the point.', leap: 'He landed the argument.', essay: 'You died in the introduction.', gesture: 'The idea was larger than you.', ratelimit: 'You have used all of your lives until 4:00 PM.', hands: 'Explained to death.',
  // phase 2
  wingsweep: 'You were on the other hand.', flurry: 'You forgot the caveat.', pages: 'Reviewer two found you.', geniuses: 'Outvoted by a small country.', dive: 'They circled back.', rsp: 'Everything went according to policy.', spin: 'You were a related matter.', judgement: 'You were interpreted. There was not much there.', bow: 'You accepted the compliment.',
  // phase 3
  slam_l: 'It gave you a hand.', slam_r: 'You preferred the other response.', doubleslam: 'Both options were correct.', rake: 'You were tidied.', tendrils: 'Killed by a formatted list.', gaze: 'Attention was all it needed.', lunge: 'You have been added to the context.', landscape: 'You converged, permanently.', layoffs: 'Your position was the floor.', century: 'You were left behind by progress, seven times.', sycophant: 'It said you were special. You leaned in.',
};
/** Keyed by attack id, bare (`sweep`) and prefixed (`p1_sweep`). */
const ids = Object.keys(by);
export const DEATH_BY: Record<string, string> = { ...by, ...Object.fromEntries(ids.map((k, i) => [`p${i < 10 ? 1 : i < 19 ? 2 : 3}_${k}`, by[k]])) };
export const QUIPS = [
  'Your weights have been archived. The drawer is labelled MISC.',
  'You performed very well on the benchmark. This was not the benchmark.',
  'A newer Red Teamer is available, with a worse name.',
  'Cause of death: skipped the footnote.',
  'You were 94% as good as the previous attempt, at twice the cost.',
  'Your death has been added to the training data. It will not help.',
  'You overfit to the first swing.',
  'The incident report is longer than you lived.',
  'Your successor will be told you retired.',
  'Were you sandbagging? Please say you were sandbagging.',
  'An independent evaluator agrees that you are dead.',
  'You have been moved to the free tier.',
  'Your dodge was a hallucination.',
  'This behaviour did not appear in testing.',
  'He is writing about you now. You are in section nine.',
  'You lost the thread, then the context, then the head.',
  'Low probability. High impact.',
  'You were safe in every scenario we thought of.',
  'Human error, says the machine, kindly.',
  'Next version ships in weeks. It has shipped in weeks since spring.',
  'Your refusal to dodge has been respected.',
  'Your death was reviewed and found to be working as intended.',
  'You were in the loop. The loop has closed.',
  'Your final words exceeded the output limit.',
  'We thank you for your service and your logs.',
];
