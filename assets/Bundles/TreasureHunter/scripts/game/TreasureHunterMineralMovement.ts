import { Collider2D, Contact2DType, IPhysics2DContact, Node, sp, tween, Tween, TweenSystem, Vec3 } from 'cc';

const mineralEvents: { [key: string]: (node: Node) => void } = {
    "TH10014": snail,
    "TH10015": snail,
    "TH10016": goblin,
    "TH10017": bat,
};

// 复用生物时，冷冻点的坐标不能改变原移动路径和冰块偏移。
const creatureDefaults = new WeakMap<Node, { position: Vec3; iceOffset: Vec3 }>();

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

    let defaults = creatureDefaults.get(mineral);
    if (!defaults) {
        defaults = {
            position: mineral.position.clone(),
            iceOffset: ice.position.clone().subtract(mineral.position),
        };
        creatureDefaults.set(mineral, defaults);
    }
    Tween.stopAllByTarget(mineral);
    const spine = mineral.getComponent(sp.Skeleton);
    if (node.name === "TH10016") {
        spine.setCompleteListener(null);
        mineral.getComponent(Collider2D).off(Contact2DType.BEGIN_CONTACT);
    }

    spine.paused = frozen;
    if (frozen) {
        const point = node.getChildByName("point");
        spine.clearTracks();
        mineral.setPosition(point.position);
        mineral.setScale(Math.abs(mineral.scale.x), mineral.scale.y, mineral.scale.z);
        ice.setPosition(point.position.clone().add(defaults.iceOffset));
        ice.active = true;
        return;
    }
    ice.active = false;

    // 只有蜗牛和地精需要固定高度，蝙蝠直接使用两个端点的局部坐标。
    const startPoint = node.getChildByName("startPoint");
    if (move === snail || move === goblin) {
        const endPoint = node.getChildByName("endPoint");
        const { y, z } = defaults.position;
        startPoint.setPosition(startPoint.position.x, y, z);
        endPoint.setPosition(endPoint.position.x, y, z);
    }
    mineral.setPosition(startPoint.position);

    move(node);
}

function playGoblinAttack(attacker: sp.Skeleton, victim: Node, onComplete: () => void) {
    const vanish = victim.parent.getChildByName("vanish")?.getComponent(sp.Skeleton);
    attacker.setAnimation(0, "attack", false);
    attacker.setCompleteListener(() => {
        attacker.setCompleteListener(null);
        if (!vanish) {
            onComplete();
            return;
        }
        vanish.node.setPosition(victim.position);
        vanish.node.active = true;
        vanish.setAnimation(0, "center_collapse", false);
        vanish.setCompleteListener(() => {
            vanish.setCompleteListener(null);
            vanish.node.active = false;
            onComplete();
        });
    });
}

const goblinSpeed = 80;
function goblin(node: Node) {
    const spineNode = node.getChildByName("mineral");
    const spine = spineNode.getComponent(sp.Skeleton);
    const onBeginContact = (selfCollider: Collider2D, otherCollider: Collider2D, contact: IPhysics2DContact | null) => {
        // 双方都会收到碰撞回调，忽略本帧已经处理过的地精。
        if (!selfCollider.enabled || !node.activeInHierarchy) return;
        if (otherCollider.tag === 0) {
            selfCollider.enabled = false;
            return;
        }
        if (otherCollider.tag !== 1 || !otherCollider.enabled || !otherCollider.node.activeInHierarchy) return;

        selfCollider.enabled = false;
        otherCollider.enabled = false;
        Tween.stopAllByTarget(otherCollider.node);
        const target = otherCollider.node.parent;
        const otherGoblin = target.name === "TH10016" && otherCollider.node.getComponent(sp.Skeleton);
        if (otherGoblin) {
            Tween.stopAllByTarget(spineNode);
            // 双方同时攻击，等两边的破坏特效都结束后再一起隐藏。
            let remaining = 2;
            const finishDuel = () => {
                if (--remaining > 0) return;
                node.active = false;
                target.active = false;
            };
            playGoblinAttack(spine, otherCollider.node, finishDuel);
            playGoblinAttack(otherGoblin, spineNode, finishDuel);
            return;
        }
        TweenSystem.instance.ActionManager.pauseTarget(spineNode);
        playGoblinAttack(spine, otherCollider.node, () => {
            target.active = false;
            spine.setAnimation(0, "move", true);
            TweenSystem.instance.ActionManager.resumeTarget(spineNode);
            selfCollider.enabled = true;
        });
    };
    const start = node.getChildByName("startPoint").position;
    const end = node.getChildByName("endPoint").position;
    const direction = start.x > end.x ? -1 : 1;
    spineNode.setScale(direction * Math.abs(spineNode.scale.x), spineNode.scale.y, spineNode.scale.z);
    spine.setAnimation(0, "move", true);
    const spineCollider = spineNode.getComponent(Collider2D);
    spineCollider.on(Contact2DType.BEGIN_CONTACT, onBeginContact, this);
    const duration = Vec3.distance(start, end) / goblinSpeed;
    tween(spineNode)
        .to(duration, { position: end })
        .call(() => {
            spineCollider.off(Contact2DType.BEGIN_CONTACT, onBeginContact, this);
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
    let from = node.getChildByName("startPoint").position;
    let to = node.getChildByName("endPoint").position;

    const spineNode = node.getChildByName("mineral");
    const spine = spineNode.getComponent(sp.Skeleton);
    spine.setAnimation(0, "flap", true);

    const distance = Vec3.distance(from, to);
    if (distance === 0) {
        return;
    }

    const position = new Vec3();
    const amplitude = Math.min(batSwayAmplitude, distance / 4);
    tween(spineNode)
        .to(distance / batSpeed, {}, {
            onUpdate: (target: Node, ratio: number) => {
                // 每段结束时精确落在端点，再交换方向，避免跨帧跳过折返点。
                if (ratio === 1) {
                    target.setPosition(to);
                    [from, to] = [to, from];
                    return;
                }
                Vec3.lerp(position, from, to, ratio);
                position.x += amplitude * Math.sin(2 * Math.PI * ratio);
                target.setPosition(position);
            },
        })
        .repeatForever()
        .start();
}
