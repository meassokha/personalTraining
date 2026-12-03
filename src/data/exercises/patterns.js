/**
 * Movement-pattern metadata. Supplies shared coaching text for every exercise of a pattern and the
 * "family" used by the substitution engine to judge biomechanical closeness.
 */
const p = (id, name, family, category, o) => [id, { id, name, family, category, ...o }]

const PRESS_BREATH = 'Inhale as you lower the weight, brace, then exhale as you press.'
const PULL_BREATH = 'Exhale as you pull, inhale as you return under control.'
const LEG_BREATH = 'Inhale and brace before lowering, exhale as you drive back up past the hardest point.'
const ISO_BREATH = 'Exhale during the lifting phase, inhale while lowering.'
const HOLD_BREATH = 'Breathe slowly and continuously. Never hold your breath for the whole set.'

export const PATTERNS = Object.fromEntries([
  p('horizontalPush', 'Horizontal press', 'push', 'Chest', {
    breathing: PRESS_BREATH,
    range: 'Lower until the elbows are about level with or slightly below the torso, then press to nearly straight arms.',
    posture: 'Shoulder blades pulled back and down, slight natural arch, feet or knees planted, wrists stacked over elbows.',
    safety: ['Keep elbows about 30–60° from the torso rather than flared to 90°.', 'Stop 1–2 reps before failure when training alone.'],
  }),
  p('inclinePush', 'Incline press', 'push', 'Chest', {
    breathing: PRESS_BREATH,
    range: 'Lower to upper-chest level with forearms vertical, then press up to nearly straight arms.',
    posture: 'Bench at 15–30°, shoulder blades set against the pad, ribs down.',
    safety: ['A steep incline shifts load to the shoulders; keep it moderate.', 'Use a load you can bring into position safely.'],
  }),
  p('verticalPush', 'Vertical press', 'overhead', 'Shoulders', {
    breathing: PRESS_BREATH,
    range: 'Start with hands near shoulder height and press until the arms are nearly straight overhead.',
    posture: 'Ribs down, glutes and abs braced, avoid leaning back through the lower back.',
    safety: ['Press only through a pain-free shoulder range.', 'Do not slam into locked elbows.'],
  }),
  p('chestFly', 'Chest fly', 'push', 'Chest', {
    breathing: 'Inhale as the arms open, exhale as you bring them together.',
    range: 'Open until you feel a comfortable chest stretch, no deeper, then return to the start.',
    posture: 'Soft, fixed bend in the elbows; shoulder blades back.',
    safety: ['Go light: this is not a heavy lift.', 'Do not drop the elbows far below the torso.'],
  }),
  p('horizontalPull', 'Horizontal row', 'pull', 'Back', {
    breathing: PULL_BREATH,
    range: 'Reach to a full arm extension, then pull until the elbows pass the torso.',
    posture: 'Neutral spine, chest proud, initiate by drawing the shoulder blade back.',
    safety: ['Do not jerk the weight with the lower back.', 'Reduce load if your torso position collapses.'],
  }),
  p('verticalPull', 'Vertical pull', 'pull', 'Back', {
    breathing: PULL_BREATH,
    range: 'Start with arms overhead and pull until the elbows are near your sides.',
    posture: 'Chest lifted, shoulders away from ears, avoid swinging.',
    safety: ['Pull in front of the head, never behind the neck.', 'Control the return to protect the shoulders.'],
  }),
  p('pullover', 'Pullover / arm extension', 'pull', 'Back', {
    breathing: 'Inhale as the arms travel overhead, exhale as you pull them back.',
    range: 'Move only as far overhead as you can without the lower back arching.',
    posture: 'Ribs down, elbows softly bent and fixed.',
    safety: ['Stop short of any shoulder pinching.'],
  }),
  p('rearDelt', 'Rear delt raise', 'pull', 'Shoulders', {
    breathing: ISO_BREATH,
    range: 'Move the arms out until level with the torso, then return slowly.',
    posture: 'Long neck, soft elbows, move from the shoulder.',
    safety: ['Use light loads; momentum defeats the exercise.'],
  }),
  p('lateralRaise', 'Lateral raise', 'overhead', 'Shoulders', {
    breathing: ISO_BREATH,
    range: 'Raise to about shoulder height, then lower under control.',
    posture: 'Tall torso, slight forward lean, elbows lead the hands.',
    safety: ['Do not raise above shoulder height if it pinches.', 'Keep the load light and strict.'],
  }),
  p('frontRaise', 'Front raise', 'overhead', 'Shoulders', {
    breathing: ISO_BREATH,
    range: 'Raise from the thighs to shoulder height.',
    posture: 'Ribs down, no swinging from the hips.',
    safety: ['Use a light load.'],
  }),
  p('shrug', 'Shrug', 'pull', 'Back', {
    breathing: ISO_BREATH,
    range: 'Lift the shoulders straight up, pause, lower fully.',
    posture: 'Arms long, chin tucked slightly.',
    safety: ['Do not roll the shoulders in circles.'],
  }),
  p('elbowFlexion', 'Curl', 'arms-pull', 'Arms', {
    breathing: ISO_BREATH,
    range: 'From nearly straight arms to a full curl.',
    posture: 'Elbows close to the ribs, torso still.',
    safety: ['Avoid swinging; lighten the load instead.'],
  }),
  p('elbowExtension', 'Triceps extension', 'arms-push', 'Arms', {
    breathing: ISO_BREATH,
    range: 'From a deep comfortable elbow bend to nearly straight.',
    posture: 'Upper arms still; only the elbows move.',
    safety: ['Back off if you feel elbow pain.'],
  }),
  p('wrist', 'Wrist / grip', 'grip', 'Arms', {
    breathing: ISO_BREATH,
    range: 'Move the wrists through a comfortable full range.',
    posture: 'Forearms supported and still.',
    safety: ['Use light loads for the wrists.'],
  }),
  p('squat', 'Squat', 'knee', 'Legs', {
    breathing: LEG_BREATH,
    range: 'Descend as deep as you can while keeping heels down and the back neutral.',
    posture: 'Whole foot planted, knees tracking over toes, chest up.',
    safety: ['Never let the knees cave inward.', 'Reduce depth if the lower back rounds.'],
  }),
  p('lunge', 'Single-leg squat / lunge', 'knee', 'Legs', {
    breathing: LEG_BREATH,
    range: 'Lower until the front thigh approaches parallel.',
    posture: 'Hips square, front foot flat, torso tall with a slight forward lean.',
    safety: ['Hold a support if balance limits you.', 'Move slowly until the pattern is solid.'],
  }),
  p('hinge', 'Hip hinge', 'hip', 'Legs', {
    breathing: 'Inhale and brace at the top, hold the brace as you lower, exhale as you drive the hips forward.',
    range: 'Push the hips back until you feel the hamstrings stretch with a flat back.',
    posture: 'Neutral spine from head to hips, weight close to the legs, soft knees.',
    safety: ['Stop the descent before your back rounds.', 'Increase load gradually; technique first.'],
  }),
  p('hipExtension', 'Hip thrust / bridge', 'hip', 'Legs', {
    breathing: 'Exhale as you lift the hips, inhale as you lower.',
    range: 'Lift until hips and torso form a straight line.',
    posture: 'Chin tucked, ribs down, drive through the heels.',
    safety: ['Squeeze the glutes rather than over-arching the back.'],
  }),
  p('backExtension', 'Back extension', 'hip', 'Back', {
    breathing: ISO_BREATH,
    range: 'Move to a straight body line, not beyond.',
    posture: 'Neck in line with the spine.',
    safety: ['Keep the motion slow and small.'],
  }),
  p('kneeExtension', 'Knee extension', 'knee', 'Legs', {
    breathing: ISO_BREATH,
    range: 'From bent knees to nearly straight.',
    posture: 'Back against the pad, knee joint aligned with the machine pivot.',
    safety: ['Control the top; do not kick into lockout.'],
  }),
  p('kneeFlexion', 'Knee flexion (leg curl)', 'hip', 'Legs', {
    breathing: ISO_BREATH,
    range: 'From nearly straight knees to a full comfortable bend.',
    posture: 'Hips stay down and still.',
    safety: ['Ease into the first set to protect the hamstrings.'],
  }),
  p('calfRaise', 'Calf raise', 'calf', 'Legs', {
    breathing: ISO_BREATH,
    range: 'Full stretch at the bottom, full rise onto the balls of the feet.',
    posture: 'Pressure through the big toe, ankles do not roll out.',
    safety: ['Pause at the bottom instead of bouncing.'],
  }),
  p('hipAbduction', 'Hip abduction', 'hip', 'Legs', {
    breathing: ISO_BREATH,
    range: 'Lift only as far as the pelvis stays still.',
    posture: 'Hips stacked or level, toes pointing forward.',
    safety: ['Small, controlled reps beat big swinging ones.'],
  }),
  p('coreStability', 'Core stability', 'core', 'Core', {
    breathing: HOLD_BREATH,
    range: 'Hold or move only as far as you can keep the lower back still.',
    posture: 'Ribs down, pelvis slightly tucked, glutes tight.',
    safety: ['End the set when your form breaks.'],
  }),
  p('coreFlexion', 'Trunk flexion', 'core', 'Core', {
    breathing: 'Exhale fully as you curl, inhale as you return.',
    range: 'Curl the ribs toward the pelvis, then lower slowly.',
    posture: 'Neck relaxed; do not pull on the head.',
    safety: ['Skip loaded flexion if it bothers your back.'],
  }),
  p('coreRotation', 'Rotation / anti-rotation', 'core', 'Core', {
    breathing: HOLD_BREATH,
    range: 'Move within a range you fully control.',
    posture: 'Hips steady, rotate from the upper trunk.',
    safety: ['No fast jerking twists.'],
  }),
  p('carry', 'Loaded carry', 'carry', 'Full body', {
    breathing: HOLD_BREATH,
    range: 'Walk with short controlled steps for the target time.',
    posture: 'Tall, shoulders level, abs braced.',
    safety: ['Set the weights down with a squat, not a rounded back.'],
  }),
])
