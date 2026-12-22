// Your rival. Edit this function, save it, then run node duel.cjs again.
// The game calls it 60 times per simulated second. Positive x means right.
// Distance and speed use metres and seconds. Charge ranges from 0 to 1.
//
// The starter car only corrects its position. Can you make it anticipate
// corners? road(22).bend gives the signed curvature 22 metres ahead.
// The outward acceleration term is proportional to bend * speed * speed.
module.exports = function decide({ car, pad, road, time, remaining }) {
  const target = pad ? pad.x : 0;
  const error = target - car.x;
  const steer = 0.14 * error - 0.015 * car.lat;
  const boost = car.power > 0.32 || remaining < 240;
  return { steer, boost, brake: false };
};
