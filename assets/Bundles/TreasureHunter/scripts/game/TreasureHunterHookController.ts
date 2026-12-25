import { Collider2D, instantiate, Node, sp, tween, Tween, UITransform, Vec3 } from 'cc';
import type { TreasureHunterMineralItem } from '../TreasureHunterGlobalContext';

interface HookNodes {
    rope: Node;
    ropeTrans: UITransform;
    claw: Node;
    mineralBase: Node;
    clawCollider: Collider2D;
    clawSkeleton: sp.Skeleton;
    bomb: Node;
    bombSkeleton: sp.Skeleton;
    miner: sp.Skeleton;
}

interface HookActions {
    resolveMineral(key: string, node: Node): TreasureHunterMineralItem;
    getCargo(key: string): Node;
    getPullMultiplier(weight: number): number;
    tryUseBomb(): boolean;
    explode(node: Node): void;
    delivered(item: TreasureHunterMineralItem): void;
}

enum HookState { Stopped, Preparing, Swinging, Extending, Waiting, Discarding, Retracting }

const minimumLength = 60;
const ropeSpeed = 300;
const bombFlightDuration = 0.3;
const bombOffsetBelowClaw = 30;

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

    reset() {
        this.stop();
        this.setLength(minimumLength);
        this.speedMultiplier = 1;
        this.clawSkeleton.clearTracks();
        this.clawSkeleton.timeScale = 1;
        this.clawSkeleton.setAnimation(0, 'hold_closed', false);
        this.miner.setAnimation(0, 'idle', false);
        this.rope.angle = -75;
        const swing = tween(this.rope).to(2.8, { angle: 75 }).to(2.8, { angle: -75 });
        tween(this.rope).repeatForever(swing).start();
        this.delay = 0.1;
        this.state = HookState.Preparing;
    }

    touch() {
        if (!this.canUseBomb) {
            this.launch();
            return;
        }
        const now = Date.now();
        if (this.lastTap && now - this.lastTap <= 300) {
            this.useBomb();
        } else {
            this.lastTap = now;
        }
    }

    launch() {
        if (this.state !== HookState.Swinging) return;
        Tween.stopAllByTarget(this.rope);
        this.state = HookState.Extending;
        this.clawSkeleton.setAnimation(0, 'open', false);
        this.clawCollider.enabled = true;
    }

    private get canUseBomb() {
        return !!this.item && (this.state === HookState.Waiting || this.state === HookState.Retracting);
    }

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
        const item = this.actions.resolveMineral(key, root);
        if (!item) return;

        this.state = HookState.Waiting;
        this.closeClaw();
        this.key = key;
        this.item = item;
        this.delay = item.awaitTime || 0;
        this.speedMultiplier = this.actions.getPullMultiplier(item.weight);
        if (other.tag === 3) {
            // 爆炸特效与桶身共用父节点。
            other.node.active = false;
            this.actions.explode(root.getChildByName('spine'));
        } else {
            root.active = false;
        }
    }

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

    useBomb() {
        if (!this.canUseBomb || !this.actions.tryUseBomb()) return;
        if (this.state === HookState.Waiting) this.attachCargo();
        this.state = HookState.Discarding;
        this.lastTap = 0;
        const projectile = instantiate(this.bomb);
        this.bomb.parent.addChild(projectile);
        this.flyingBomb = projectile;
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
