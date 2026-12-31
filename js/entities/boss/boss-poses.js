// Kalman asennot ja animaatiot. Nivelet liukuvat pehmeästi kohti valittua asentoa.
// Käden kierto x: 0 = alhaalla, 1.5 = suoraan eteen, 3 = ylös. Vartalon miinus-x on kumarrus eteen.

const STAND = {
  hipY: 3.2,
  torso: [-0.28, 0, 0],
  head: [0.2, 0, 0],
  jaw: 0.12,
  armLeft: [0.35, 0, -0.16],
  elbowLeft: 0.5,
  armRight: [0.2, 0, 0.16],
  elbowRight: 0.3,
  thighs: [0.12, 0.12],
  shins: [-0.24, -0.24],
};

const POSES = {
  stand: STAND,
  // Istuu valtaistuimella pää painuksissa
  frozen: {
    hipY: 3.5,
    torso: [-0.22, 0, 0.05],
    head: [-0.45, 0.1, 0.12],
    jaw: 0,
    armLeft: [0.95, 0, -0.32],
    elbowLeft: 0.5,
    armRight: [0.8, 0, 0.34],
    elbowRight: 0.35,
    thighs: [1.45, 1.45],
    shins: [-1.4, -1.4],
  },
  awake: { torso: [-0.05, 0, 0], head: [0.15, 0, 0], jaw: 0.1, from: 'frozen' },
  roar: {
    torso: [0.2, 0, 0],
    head: [0.12, 0, 0],
    jaw: 0.85,
    armLeft: [0.5, 0, -1.15],
    elbowLeft: 0.7,
    armRight: [0.45, 0, 1.05],
    elbowRight: 0.6,
  },
  raise: {
    hipY: 3.3,
    torso: [0.32, 0, 0],
    head: [0.1, 0, 0],
    jaw: 0.5,
    armLeft: [2.75, 0, -0.2],
    elbowLeft: 0.35,
    armRight: [2.8, 0, 0.15],
    elbowRight: 0.25,
  },
  // Nuija on juuttunut jäähän, ja sydän on paljaana
  stuck: {
    hipY: 2.35,
    torso: [-0.62, 0, 0],
    head: [0.75, 0, 0],
    jaw: 0.45,
    armLeft: [1.05, 0, -0.25],
    elbowLeft: 0.15,
    armRight: [1.0, 0, 0.12],
    elbowRight: 0.05,
    thighs: [0.95, 0.35],
    shins: [-1.25, -1.0],
  },
  windup: {
    torso: [0.1, -0.55, 0],
    head: [0, 0.4, 0],
    jaw: 0.3,
    armRight: [2.5, 0, 0.5],
    elbowRight: 0.9,
    armLeft: [1.2, 0, -0.3],
    elbowLeft: 0.3,
  },
  release: {
    torso: [-0.5, 0.5, 0],
    head: [0.4, -0.3, 0],
    jaw: 0.5,
    armRight: [0.9, 0, 0],
    elbowRight: 0.1,
    armLeft: [0.1, 0, -0.5],
    elbowLeft: 0.6,
  },
  kneel: {
    hipY: 1.75,
    torso: [-0.55, 0, 0.1],
    head: [-0.35, 0, 0.15],
    jaw: 0.3,
    armLeft: [0.5, 0, -0.1],
    elbowLeft: 0.2,
    armRight: [0.45, 0, 0.1],
    elbowRight: 0.1,
    thighs: [1.35, 0.1],
    shins: [-1.35, -1.5],
  },
};

const resolve = (name) => {
  const pose = POSES[name];
  return { ...STAND, ...(pose.from ? POSES[pose.from] : {}), ...pose };
};
const READY = Object.fromEntries(Object.keys(POSES).map((name) => [name, resolve(name)]));

const glide = (from, to, share) => from + (to - from) * share;

function turnJoint(joint, [x, y, z], share) {
  joint.rotation.x = glide(joint.rotation.x, x, share);
  joint.rotation.y = glide(joint.rotation.y, y, share);
  joint.rotation.z = glide(joint.rotation.z, z, share);
}

// speed: kuinka nopeasti asento vaihtuu. stride: kävelyn vaihe tai null.
export function poseBoss(model, name, { dt, time, speed = 6, stride = null }) {
  const pose = READY[name];
  const { joints } = model;
  const share = 1 - Math.exp(-speed * dt);
  const breath = Math.sin(time * 1.7) * 0.03;
  const step = stride === null ? 0 : Math.sin(stride);
  const lift = stride === null ? 0 : Math.abs(Math.cos(stride)) * 0.16;

  joints.hips.position.y = glide(joints.hips.position.y, pose.hipY + lift, share);
  const [lean, twist, tilt] = pose.torso;
  turnJoint(joints.torso, [lean + breath, twist + step * 0.1, tilt + step * 0.05], share);
  const [nod, look, roll] = pose.head;
  turnJoint(joints.head, [nod - breath, look, roll + Math.sin(time * 0.9) * 0.05], share);
  turnJoint(joints.jaw, [-pose.jaw, 0, 0], share);

  const swing = step * 0.32;
  const [leftX, leftY, leftZ] = pose.armLeft;
  const [rightX, rightY, rightZ] = pose.armRight;
  turnJoint(joints.armLeft, [leftX - swing, leftY, leftZ], share);
  turnJoint(joints.armRight, [rightX + swing, rightY, rightZ], share);
  turnJoint(joints.elbowLeft, [pose.elbowLeft, 0, 0], share);
  turnJoint(joints.elbowRight, [pose.elbowRight, 0, 0], share);

  turnJoint(joints.thighLeft, [pose.thighs[0] + step * 0.5, 0, -0.06], share);
  turnJoint(joints.thighRight, [pose.thighs[1] - step * 0.5, 0, 0.06], share);
  turnJoint(joints.shinLeft, [pose.shins[0] - Math.max(0, -step) * 0.6, 0, 0], share);
  turnJoint(joints.shinRight, [pose.shins[1] - Math.max(0, step) * 0.6, 0, 0], share);
}

// Sydän sykkii, ja silmät muuttuvat punaisiksi, kun Kalma raivostuu
export function glowBoss(model, { time, isExposed, isRaging, isAsleep }) {
  const beat = Math.max(0, Math.sin(time * (isRaging ? 9 : 5))) ** 3;
  // Haavoittuva sydän työntyy kylkiluiden välistä esiin ja hehkuu kirkkaana
  const size = (isExposed ? 1.45 : 1) + beat * 0.18;
  const { heartMesh, heart, light } = model;
  heartMesh.scale.set(0.8 * size, 0.88 * size, 0.7 * size);
  heartMesh.position.z += ((isExposed ? -1.05 : -0.62) - heartMesh.position.z) * 0.15;
  heart.color.set(isExposed ? 0xffb03a : 0xf02c42).multiplyScalar(isAsleep ? 0.25 : 1);
  light.intensity = isAsleep ? 0 : (isExposed ? 30 : 9) + beat * 14;
  if (isAsleep) model.eyes.color.set(0x0c1a26);
  else model.eyes.color.set(isRaging ? 0xff5a3a : 0x7ff0ff);
}
