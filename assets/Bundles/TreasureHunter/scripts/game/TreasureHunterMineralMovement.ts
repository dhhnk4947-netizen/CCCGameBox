import { Collider2D, Contact2DType, IPhysics2DContact, Node, sp, tween, Tween, TweenSystem, UITransform, Vec3, view } from 'cc';

const mineralEvents: { [key: string]: (node: Node) => void } = {
    "TH10014": snail,
    "TH10015": snail,
    "TH10016": goblin,
    "TH10017": bat,
};

// 冰块和生物是同级节点，首次移动前记下预制体中的相对位置。
const iceOffsets = new WeakMap<Node, Vec3>();

export function startMineralMovement(node: Node, frozen = false) {
    const mineral = node.getChildByName("mineral");
    if (mineral) mineral.active = true;

    const vanish = node.getChildByName("vanish");
    if (vanish?.active) {
        vanish.getComponent(sp.Skeleton)?.setCompleteListener(null);
        vanish.active = false;
    }

    const ice = node.getChildByName("TH10013");
    // 生物本体和冰块只启用其中一个碰撞体，爆炸范围由炸药桶单独控制。
    for (const collider of node.getComponentsInChildren(Collider2D)) {
        if (collider.tag === 1 || collider.tag === 3) {
            collider.enabled = collider.node === ice ? frozen : !frozen;
        }
    }
    const move = mineralEvents[node.name];
    if (!move) return;

    let iceOffset = iceOffsets.get(ice);
    if (!iceOffset) {
        iceOffset = ice.position.clone().subtract(mineral.position);
        iceOffsets.set(ice, iceOffset);
    }
    Tween.stopAllByTarget(mineral);
    const spine = mineral.getComponent(sp.Skeleton);
    const startPoint = node.getChildByName("startPoint");
    if (node.name === "TH10016") {
        spine.setCompleteListener(null);
        mineral.getComponent(Collider2D).off(Contact2DType.BEGIN_CONTACT);
        if (frozen) mineral.setPosition(startPoint.position);
    } else {
        // 蝙蝠沿纵轴往返，蜗牛沿横轴往返。
        const endPoint = node.getChildByName("endPoint");
        const axis = node.name === "TH10017" ? "y" : "x";
        const startPos = (axis === "y" ? node : mineral).position.clone();
        const endPos = startPos.clone();
        startPos[axis] = startPoint.position[axis];
        endPos[axis] = endPoint.position[axis];
        startPoint.setPosition(startPos);
        endPoint.setPosition(endPos);
        mineral.setPosition(startPos);
    }

    spine.paused = frozen;
    if (frozen) {
        spine.clearTracks();
        mineral.setScale(Math.abs(mineral.scale.x), mineral.scale.y, mineral.scale.z);
        ice.setPosition(mineral.position.clone().add(iceOffset));
        ice.active = true;
        return;
    }
    ice.active = false;
    move(node);
}

const goblinSpeed = 80;
function goblin(node: Node) {
    let attacking = false;
    let onBeginContact = (selfCollider: Collider2D, otherCollider: Collider2D, contact: IPhysics2DContact | null) => {
        if (otherCollider.tag == 0) {
            selfCollider.enabled = false;
            return
        }
        if (otherCollider.tag == 1 && !attacking && otherCollider.enabled && otherCollider.node.activeInHierarchy) {
            attacking = true;
            selfCollider.enabled = false;
            otherCollider.enabled = false;
            TweenSystem.instance.ActionManager.pauseTarget(selfCollider.node);
            const selfSpine = selfCollider.node.getComponent(sp.Skeleton);
            Tween.stopAllByTarget(otherCollider.node);
            const target = otherCollider.node.parent;
            const vanish = target.getChildByName("vanish")?.getComponent(sp.Skeleton);
            const finishAttack = () => {
                target.active = false;
                attacking = false;
                selfSpine.setAnimation(0, "move", true);
                TweenSystem.instance.ActionManager.resumeTarget(selfCollider.node);
                selfCollider.enabled = true;
            };
            selfSpine.setAnimation(0, "attack", false);
            selfSpine.setCompleteListener(() => {
                selfSpine.setCompleteListener(null);
                if (!vanish) {
                    finishAttack();
                    return;
                }
                vanish.node.setPosition(otherCollider.node.position);
                vanish.node.active = true;
                vanish.setAnimation(0, "center_collapse", false);
                vanish.setCompleteListener(() => {
                    vanish.setCompleteListener(null);
                    vanish.node.active = false;
                    finishAttack();
                });
            });
            return
        }
    }
    const spineNode = node.getChildByName("mineral");
    const spine = spineNode.getComponent(sp.Skeleton);
    // startPoint 定位移动高度，endPoint 只通过缩放方向控制从哪一侧入场。
    const direction = node.getChildByName("endPoint").scale.x < 0 ? -1 : 1;
    const edge = node.getChildByName("startPoint").worldPosition.clone();
    edge.x = view.getVisibleOrigin().x;
    const left = node.inverseTransformPoint(new Vec3(), edge);
    edge.x += view.getVisibleSize().width;
    const right = node.inverseTransformPoint(new Vec3(), edge);
    const start = direction > 0 ? left : right;
    const end = direction > 0 ? right : left;

    // 按地精的锚点和实际宽度留出距离，保证完整进出屏幕。
    const transform = spineNode.getComponent(UITransform);
    const scaleX = Math.abs(spineNode.scale.x);
    const width = transform.width * scaleX;
    start.x -= direction * width * (1 - transform.anchorX);
    end.x += direction * width * transform.anchorX;
    spineNode.setPosition(start);
    spineNode.setScale(direction * scaleX, spineNode.scale.y, spineNode.scale.z);
    spine.setAnimation(0, "move", true);
    const spineCollider = spineNode.getComponent(Collider2D);
    spineCollider.on(Contact2DType.BEGIN_CONTACT, onBeginContact, this);
    const duration = Vec3.distance(start, end) / goblinSpeed;
    tween(spineNode)
        .to(duration, { position: end })
        .call(() => {
            Tween.stopAllByTarget(spineNode);
            node.active = false;
        })
        .start();
}

const snailSpeed = 120; // 本地坐标单位/秒

/** 两种蜗牛共用水平往返路径，到达端点时翻转朝向。 */
function snail(node: Node) {
    const spineNode = node.getChildByName("mineral");
    const spine = spineNode.getComponent(sp.Skeleton);
    const startPoint = node.getChildByName("startPoint");
    const endPoint = node.getChildByName("endPoint");
    spine.setAnimation(0, "move", true);
    let scale = new Vec3(
        startPoint.x > endPoint.x ? -Math.abs(spineNode.scale.x) : Math.abs(spineNode.scale.x),
        Math.abs(spineNode.scale.y),
        Math.abs(spineNode.scale.z)
    );
    const duration = Vec3.distance(startPoint.position, endPoint.position) / snailSpeed;
    if (duration === 0) {
        return;
    }
    tween(spineNode)
        .set({ scale: new Vec3(scale.x, scale.y, scale.z) })
        .to(duration, { position: endPoint.position })
        .set({ scale: new Vec3(-scale.x, scale.y, scale.z) })
        .to(duration, { position: startPoint.position })
        .union()
        .repeatForever()
        .start();
}

const batSpeed = 100;
const batSwayAmplitude = 20;

function bat(node: Node) {
    const startPoint = node.getChildByName("startPoint");
    const endPoint = node.getChildByName("endPoint");
    const startPos = startPoint.position;
    const endPos = endPoint.position;

    const spineNode = node.getChildByName("mineral");
    const spine = spineNode.getComponent(sp.Skeleton);
    spine.setAnimation(0, "flap", true);

    const distance = Vec3.distance(startPoint.position, endPoint.position);
    if (distance === 0) {
        return;
    }

    const position = new Vec3();
    const amplitude = Math.min(batSwayAmplitude, distance / 4);
    tween(spineNode)
        .to(2 * distance / batSpeed, {}, {
            onUpdate: (target: Node, ratio: number) => {
                // 一个周期内进度从 0 升至 1 再降回 0，横向摆动完成两个周期。
                const progress = 1 - Math.abs(2 * ratio - 1);
                Vec3.lerp(position, startPos, endPos, progress);
                position.x += amplitude * Math.sin(4 * Math.PI * ratio);
                target.setPosition(position);
            },
        })
        .repeatForever()
        .start();
}
