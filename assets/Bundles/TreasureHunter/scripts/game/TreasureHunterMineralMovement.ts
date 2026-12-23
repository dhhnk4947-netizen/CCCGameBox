import { Collider2D, Contact2DType, IPhysics2DContact, Node, sp, tween, Tween, TweenSystem, Vec3 } from 'cc';

const mineralEvents: { [key: string]: (node: Node) => void } = {
    "TH10014": snail,
    "TH10015": snail,
    "TH10016": goblin,
    "TH10017": bat,
};

export function startMineralMovement(node: Node) {
    const collider = node.getChildByName("mineral")?.getComponent(Collider2D);
    if (collider?.tag === 1 && !collider.enabled) {
        // 关卡复用矿物节点，上一局的消失动画可能还没结束。
        const vanish = node.getChildByName("vanish");
        if (vanish) {
            vanish.getComponent(sp.Skeleton)?.setCompleteListener(null);
            vanish.active = false;
        }
        collider.enabled = true;
    }
    mineralEvents[node.name]?.(node);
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
            const vanishSpineNode = otherCollider.node.parent.getChildByName("vanish");
            vanishSpineNode.setPosition(otherCollider.node.position);
            const vanishSpine = vanishSpineNode.getComponent(sp.Skeleton);
            selfSpine.setAnimation(0, "attack", false);
            selfSpine.setCompleteListener(() => {
                selfSpine.setCompleteListener(null);
                vanishSpineNode.active = true;
                vanishSpine.setAnimation(0, "center_collapse", false);
                vanishSpine.setCompleteListener(() => {
                    vanishSpine.setCompleteListener(null);
                    otherCollider.node.parent.active = false;
                    vanishSpineNode.active = false;
                    attacking = false;
                    selfSpine.setAnimation(0, "move", true);
                    TweenSystem.instance.ActionManager.resumeTarget(selfCollider.node);
                    requestAnimationFrame(() => {
                        selfCollider.enabled = true;
                    })
                });
            });
            return
        }
    }
    const spineNode = node.getChildByName("mineral");
    const spine = spineNode.getComponent(sp.Skeleton);
    const startPoint = node.getChildByName("startPoint");
    const endPoint = node.getChildByName("endPoint");
    const startPos = spineNode.position.clone();
    startPos.x = startPoint.position.x;
    const endPos = spineNode.position.clone();
    endPos.x = endPoint.position.x;
    startPoint.setPosition(startPos);
    endPoint.setPosition(endPos);
    spine.setCompleteListener(null);
    spine.setAnimation(0, "move", true);
    let scale = new Vec3(
        startPoint.x > endPoint.x ? -Math.abs(spineNode.scale.x) : Math.abs(spineNode.scale.x),
        Math.abs(spineNode.scale.y),
        Math.abs(spineNode.scale.z)
    );
    const spineCollider = spineNode.getComponent(Collider2D);
    spineCollider.off(Contact2DType.BEGIN_CONTACT);
    spineCollider.on(Contact2DType.BEGIN_CONTACT, onBeginContact, this);
    Tween.stopAllByTarget(spineNode);
    spineNode.setPosition(startPoint.position);
    const duration = Vec3.distance(startPoint.position, endPoint.position) / goblinSpeed;
    if (duration === 0) {
        return;
    }
    tween(spineNode)
        .set({ scale: new Vec3(scale.x, scale.y, scale.z) })
        .to(duration, { position: endPoint.position })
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
    const startPos = spineNode.position.clone();
    startPos.x = startPoint.position.x;
    const endPos = spineNode.position.clone();
    endPos.x = endPoint.position.x;
    startPoint.setPosition(startPos);
    endPoint.setPosition(endPos);
    spine.setAnimation(0, "move", true);
    let scale = new Vec3(
        startPoint.x > endPoint.x ? -Math.abs(spineNode.scale.x) : Math.abs(spineNode.scale.x),
        Math.abs(spineNode.scale.y),
        Math.abs(spineNode.scale.z)
    );
    Tween.stopAllByTarget(spineNode);
    spineNode.setPosition(startPoint.position);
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
    const startPos = node.position.clone();
    startPos.y = startPoint.position.y;
    const endPos = node.position.clone();
    endPos.y = endPoint.position.y;
    startPoint.setPosition(startPos);
    endPoint.setPosition(endPos);

    const spineNode = node.getChildByName("mineral");
    const spine = spineNode.getComponent(sp.Skeleton);
    spine.setAnimation(0, "flap", true);
    Tween.stopAllByTarget(spineNode);
    spineNode.setPosition(startPoint.position);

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
