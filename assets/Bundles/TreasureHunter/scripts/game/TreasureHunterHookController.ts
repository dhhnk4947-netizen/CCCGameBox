import { Collider2D, instantiate, Node, sp, tween, Tween, UITransform, Vec3 } from 'cc';
import { TreasureHunterMineralItem } from './TreasureHunterMineralItem';

/** 由游戏入口提供的场景节点，矿物展示节点随爪尖移动。 */
interface HookNodes {
    rope: Node;
    ropeTrans: UITransform;
    claw: Node;
    mineralBase: Node;
    clawCollider: Collider2D;
    clawSkeleton: sp.Skeleton;
    /** 矿工旁的炸弹图标，投掷时复制。 */
    bomb: Node;
    bombSkeleton: sp.Skeleton;
    miner: sp.Skeleton;
}

/** 由入口解析矿物配置、提供展示节点，并处理爆炸与交付计分。 */
interface HookActions {
    resolveMineral(key: string): TreasureHunterMineralItem;
    getCargo(key: string): Node;
    explode(node: Node): void;
    delivered(item: TreasureHunterMineralItem): void;
}

enum HookState { Stopped, Preparing, Swinging, Extending, Waiting, Discarding, Retracting }

const minimumLength = 60;
const ropeSpeed = 300;
const bombFlightDuration = 0.3;
const bombOffsetBelowClaw = 30;

/** 管理一次出钩，从待发摆动到载物回到顶部。 */
export class TreasureHunterHookController {
    private readonly rope: Node;
    private readonly ropeTrans: UITransform;
    private readonly claw: Node;
    private readonly mineralBase: Node;
    private readonly clawCollider: Collider2D;
    private readonly clawSkeleton: sp.Skeleton;
    private readonly bomb: Node;
    private readonly bombSkeleton: sp.Skeleton;
    private readonly miner: sp.Skeleton;

    private state = HookState.Stopped;
    private delay = 0;
    private speedMultiplier = 1;
    private item: TreasureHunterMineralItem = null;
    private key = '';
    private lastTap = 0;
    private flyingBomb: Node = null;

    constructor(nodes: HookNodes, private readonly actions: HookActions) {
        this.rope = nodes.rope;
        this.ropeTrans = nodes.ropeTrans;
        this.claw = nodes.claw;
        this.mineralBase = nodes.mineralBase;
        this.clawCollider = nodes.clawCollider;
        this.clawSkeleton = nodes.clawSkeleton;
        this.bomb = nodes.bomb;
        this.bombSkeleton = nodes.bombSkeleton;
        this.miner = nodes.miner;
    }

    /** 停用碰撞并清空载物；关卡中断时不会触发交付。 */
    stop() {
        this.state = HookState.Stopped;
        if (this.flyingBomb) {
            Tween.stopAllByTarget(this.flyingBomb);
            this.flyingBomb.destroy();
            this.flyingBomb = null;
        }
        this.bombSkeleton.setCompleteListener(null);
        this.bombSkeleton.node.active = false;
        Tween.stopAllByTarget(this.rope);
        this.clawCollider.enabled = false;
        this.mineralBase.removeAllChildren();
        this.item = null;
        this.key = '';
        this.lastTap = 0;
    }

    /** 将绳长与朝向复位，开始摆动，短暂延迟后允许出钩。 */
    reset() {
        this.stop();
        this.setLength(minimumLength);
        this.speedMultiplier = 1;
        this.clawSkeleton.timeScale = 1;
        this.miner.setAnimation(0, 'idle', false);
        this.rope.angle = -75;
        const swing = tween(this.rope).to(2.8, { angle: 75 }).to(2.8, { angle: -75 });
        tween(this.rope).repeatForever(swing).start();
        this.delay = 0.1;
        this.state = HookState.Preparing;
    }

    /** 摆动时点击发射；勾住物品后，300 毫秒内连续点击两次即可丢弃。 */
    touch() {
        if (this.state === HookState.Swinging) {
            Tween.stopAllByTarget(this.rope);
            this.state = HookState.Extending;
            this.clawSkeleton.setAnimation(0, 'open', false);
            this.clawCollider.enabled = true;
        } else if (this.item && (this.state === HookState.Waiting || this.state === HookState.Retracting)) {
            const now = Date.now();
            if (this.lastTap && now - this.lastTap <= 300) {
                this.discardCargo();
            } else {
                this.lastTap = now;
            }
        }
    }

    /** 仅在伸绳时响应碰撞。边界（20）触发快速回收，矿物（1）和炸药桶（3）进入抓取等待。 */
    contact(other: Collider2D) {
        if (this.state !== HookState.Extending) return;
        if (other.tag === 20) {
            this.closeClaw();
            this.retractEmpty();
            return;
        }
        if (other.tag !== 1 && other.tag !== 3) return;
        const root = other.node.parent;
        const key = other.tag === 3 ? 'TH10012' : root.name;
        const item = this.actions.resolveMineral(key);
        if (!item) return;

        this.state = HookState.Waiting;
        this.closeClaw();
        this.key = key;
        this.item = item;
        this.delay = item.awaitTime || 0;
        this.speedMultiplier = item.weight > 0 ? 1 / item.weight : 1;
        other.node.active = false;
        if (other.tag === 3) this.actions.explode(root.getChildByName('spine'));
    }

    /** 按帧推进伸绳、抓取等待和收绳，载物到顶后交付一次。 */
    update(dt: number) {
        const length = this.ropeTrans.height;
        switch (this.state) {
            case HookState.Preparing:
                this.delay -= dt;
                if (this.delay <= 0) this.state = HookState.Swinging;
                break;
            case HookState.Extending:
                this.setLength(length + dt * ropeSpeed);
                break;
            case HookState.Waiting:
                this.delay -= dt;
                if (this.delay <= 0) {
                    this.attachCargo();
                    this.retract();
                }
                break;
            case HookState.Retracting:
                const nextLength = Math.max(minimumLength, length - dt * ropeSpeed * this.speedMultiplier);
                this.setLength(nextLength);
                if (nextLength === minimumLength) {
                    const delivered = this.item;
                    this.reset();
                    if (delivered) this.actions.delivered(delivered);
                }
                break;
        }
    }

    private attachCargo() {
        const cargo = this.actions.getCargo(this.key);
        if (cargo) this.mineralBase.addChild(cargo);
    }

    /** 双击后锁定绳长，让炸弹图标的副本飞到爪尖下方的特效位置。 */
    private discardCargo() {
        // 抓取等待阶段尚未挂上展示节点，先让物品显示在钩上。
        if (this.state === HookState.Waiting) this.attachCargo();
        this.state = HookState.Discarding;
        this.lastTap = 0;
        const projectile = instantiate(this.bomb);
        this.bomb.parent.addChild(projectile);
        this.flyingBomb = projectile;
        // 爪子与特效同属绳节点，沿局部负 Y 偏移可使落点跟随出钩角度。
        const tip = this.claw.position;
        this.bombSkeleton.node.setPosition(tip.x, tip.y - bombOffsetBelowClaw, tip.z);
        const destination = this.bomb.parent.inverseTransformPoint(new Vec3(), this.bombSkeleton.node.worldPosition);
        tween(projectile)
            .to(bombFlightDuration, { position: destination })
            .call(() => {
                if (this.flyingBomb !== projectile) return;
                this.flyingBomb = null;
                projectile.destroy();
                this.playDiscardEffect();
            })
            .start();
    }

    /** 炸弹抵达后原地播放撕裂动画，播完才移除载物并开始空钩回收。 */
    private playDiscardEffect() {
        this.bombSkeleton.node.active = true;
        this.bombSkeleton.setAnimation(0, 'paper_tear', false);
        this.bombSkeleton.setCompleteListener(() => {
            if (this.state !== HookState.Discarding) return;
            this.bombSkeleton.setCompleteListener(null);
            this.bombSkeleton.node.active = false;
            this.mineralBase.removeAllChildren();
            this.item = null;
            this.key = '';
            this.retractEmpty();
        });
    }

    /** 触边和丢弃物品后使用相同的空钩回收速度。 */
    private retractEmpty() {
        this.speedMultiplier = 3;
        this.retract();
    }

    private setLength(length: number) {
        this.ropeTrans.height = length;
        this.claw.y = -length;
        this.mineralBase.y = -length - 20;
    }

    private closeClaw() {
        this.clawCollider.enabled = false;
        this.clawSkeleton.timeScale = 0.5;
        this.clawSkeleton.setAnimation(0, 'hold_closed', false);
    }

    private retract() {
        this.state = HookState.Retracting;
        this.miner.setAnimation(0, 'turn_rope', true);
    }
}
