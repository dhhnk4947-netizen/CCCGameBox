import { startMineralMovement } from './game/TreasureHunterMineralMovement';
import { _decorator, BoxCollider2D, Collider2D, Contact2DType, EventKeyboard, input, Input, IPhysics2DContact, instantiate, KeyCode, Label, Node, RigidBody2D, sp, sys, tween, Tween, UIOpacity, UITransform, Vec3 } from 'cc';
import GameItem from '../../Common/Tea/UI/GameItem';
import { Path } from '../../Common/Tea/decorators/tea.decorators';
import { GameMapper } from '../../Common/Tea/UI/GameMapper';
import { SCREEN_TYPE } from '../../Common/Tea/UI/UIPage';
import { Autowired } from '../../Common/Tea/Util/SingletonFactory';
import { TreasureHunterHookController } from './game/TreasureHunterHookController';
import { TreasureHunterGlobalContext, TreasureHunterStorageData } from './TreasureHunterGlobalContext';
import { TreasureHunterSettlementView } from './view/TreasureHunterSettlementView';
import { TreasureHunterHomeView } from './view/TreasureHunterHomeView';
const { ccclass, property } = _decorator;

const LEVEL_TIMER = 60;

@ccclass('TreasureHunter')
@GameMapper('TreasureHunter', 'main', SCREEN_TYPE.LANDSCAPE)
export class TreasureHunter extends GameItem {
    @Path("base")
    base: Node = null;
    @Path("base/quitBtn")
    quitBtn: Node = null;
    @Path("base/gamePanel/level")
    levelBase: Node = null;
    @Path("base/gamePanel/player/rope")
    rope: Node = null;
    @Path("base/gamePanel/player/rope", UITransform)
    ropeTrans: UITransform = null;
    @Path("base/gamePanel/boundary")
    boundary: Node = null;
    @Path("base/gamePanel/player/rope/claw")
    claw: Node = null;
    @Path("base/gamePanel/player/rope/claw", Collider2D)
    clawCollider: Collider2D = null;
    @Path("base/gamePanel/player/rope/claw", sp.Skeleton)
    clawSkeleton: sp.Skeleton = null;
    @Path("base/gamePanel/player/rope/bomb", sp.Skeleton)
    bombSkeleton: sp.Skeleton = null;
    @Path("base/gamePanel/player/miner", sp.Skeleton)
    miner: sp.Skeleton = null;
    @Path("base/gamePanel/player/rope/mineral")
    mineralBase: Node = null;
    @Path("base/gamePanel/infoPanel/target_score/label", Label)
    targetScoreLabel: Label = null;
    @Path("base/gamePanel/infoPanel/score/label", Label)
    scoreLabel: Label = null;
    @Path("base/gamePanel/infoPanel/time/label", Label)
    timeLabel: Label = null;
    @Path("base/gamePanel/infoPanel/label", Label)
    levelLabel: Label = null;
    @Path("base/gamePanel/player/Label", Label)
    showScoreLabel: Label = null;
    @Path("base/gamePanel/player/Label", UIOpacity)
    showScoreLabelUIOpacity: UIOpacity = null;
    @Path("base/gamePanel/player/bomb/icon")
    bomb: Node = null;
    @Path("base/gamePanel/player/bomb/Label", Label)
    bombLabel: Label = null;

    
    @Autowired(TreasureHunterGlobalContext)
    gameContext: TreasureHunterGlobalContext = null;

    private levelLoadId = 0;
    private hook: TreasureHunterHookController;
    private readonly barrelCleanups = new Set<() => void>();

    _time: number = 0;
    _isPlaying: boolean = false;
    _winScore: number = 0;

    get time() {
        return this._time;
    }
    set time(val: number) {
        this._time = val;
        this.timeLabel.string = `${Math.ceil(this._time)}s`
    }
    onMount(): void {
        this.hook = new TreasureHunterHookController(this, {
            resolveMineral: (key, node) => this.gameContext.getMsineralConfig(key, node),
            getCargo: key => this.gameContext.getMineral(key),
            getPullMultiplier: weight => this.gameContext.getPullMultiplier(weight),
            tryUseBomb: () => {
                if (!this.gameContext.tryUseBomb()) return false;
                this.refreshBombCount();
                return true;
            },
            explode: node => this.barrelEvent(node),
            delivered: item => {
                const reward = this.gameContext.collectMineral(item);
                this.scoreLabel.string = String(this.gameContext.getScore());
                this.refreshBombCount();
                this.showMineralLabel(reward);
            },
        });

        this.quitBtn.on(Node.EventType.TOUCH_END, this.onClickQuitBtn, this);
        this.boundary.on(Node.EventType.TOUCH_END, this.onTouchBoundary, this);
        this.clawCollider.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
    }

    onInit(...params: any[]): void {
        this.gameContext.initMineralConfig();
        this.gameContext.initShopConfig();
        this.base.active = false;
        TreasureHunterHomeView.resetTo();
    }

    initGame(config?: TreasureHunterStorageData) {
        this.base.active = true;
        // 继续游戏和商店下一关会传入存档，首页新游戏和失败重试从头开始。
        if (config) {
            this.gameContext.restoreProgress(config);
        } else {
            this.gameContext.resetProgress();
        }
        this.levelLabel.string = `第${this.gameContext.getLevelNumber()}关`;
        this.scoreLabel.string = String(this.gameContext.getScore());
        this.refreshBombCount();
        this.showScoreLabel.string = "";
        this.loadLevelConfig();
    }

    private refreshBombCount() {
        this.bombLabel.string = `x${this.gameContext.getBombCount()}`;
    }

    onShow(): void {
        this.on(TreasureHunterGlobalContext.EventMsg.RESTART_GAME, this.initGame, this);
        if (sys.isBrowser) input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    }

    onHide(): void {
        if (sys.isBrowser) input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        this.levelLoadId++;
        this._isPlaying = false;
        this.hook.stop();
        this.clearBarrelEffects();
        this.gameContext.clearMineralConfig();
        this.off(TreasureHunterGlobalContext.EventMsg.RESTART_GAME, this.initGame);
    }

    onBeginContact(selfCollider: Collider2D, otherCollider: Collider2D, contact: IPhysics2DContact | null) {
        if (this._isPlaying && otherCollider.node.activeInHierarchy) this.hook.contact(otherCollider);
    }

    onTouchBoundary(e) {
        if (this._isPlaying) this.hook.touch();
    }

    private onKeyDown(event: EventKeyboard) {
        if (!this._isPlaying) return;
        if (event.keyCode === KeyCode.ARROW_DOWN || event.keyCode === KeyCode.KEY_S) {
            this.hook.launch();
        } else if (event.keyCode === KeyCode.ARROW_UP || event.keyCode === KeyCode.KEY_W) {
            this.hook.useBomb();
        }
    }

    onBarrelBeginContact(selfCollider: Collider2D, otherCollider: Collider2D, contact: IPhysics2DContact | null) {
        const target = otherCollider.node;
        if (!this._isPlaying || !target.activeInHierarchy) return;
        if (otherCollider.tag === 3) {
            // 先隐藏桶身，避免同一帧被多个爆炸范围重复引爆。
            target.active = false;
            this.barrelEvent(target.parent.getChildByName('spine'));
        } else if (otherCollider.tag === 1) {
            target.parent.active = false;
        }
    }

    private clearBarrelEffects() {
        for (const cleanup of this.barrelCleanups) cleanup();
    }

    barrelEvent(spineNode: Node) {
        const rigidBody = spineNode.getComponent(RigidBody2D);
        const collider = spineNode.getComponent(BoxCollider2D);
        const spine = spineNode.getComponent(sp.Skeleton);
        const cleanup = () => {
            if (!this.barrelCleanups.delete(cleanup)) return;
            this.unschedule(cleanup);
            spine.setCompleteListener(null);
            collider.off(Contact2DType.BEGIN_CONTACT, this.onBarrelBeginContact, this);
            collider.enabled = false;
            rigidBody.enabled = false;
            spineNode.active = false;
        };
        this.barrelCleanups.add(cleanup);
        rigidBody.enabled = false;
        collider.enabled = false;
        spineNode.active = true;
        spine.setAnimation(0, "explode", false);
        spine.setCompleteListener(() => {
            if (!this.barrelCleanups.has(cleanup)) return;
            spine.setCompleteListener(null);
            collider.on(Contact2DType.BEGIN_CONTACT, this.onBarrelBeginContact, this);
            rigidBody.enabled = true;
            collider.enabled = true;
            this.scheduleOnce(cleanup);
        });
    }

    onClickQuitBtn(e) {
        this.endLevel();
    }

    protected update(dt: number): void {
        if (!this._isPlaying) return;
        if (this.time <= dt) {
            this.endLevel();
            return;
        }
        this.time -= dt;
        this.hook.update(dt);
    }

    private endLevel() {
        if (!this._isPlaying) return;
        this.base.active = false;
        this._isPlaying = false;
        this.time = 0;
        this.hook.stop();
        this.clearBarrelEffects();
        const isWin = this.gameContext.getScore() >= this._winScore;
        this.gameContext.finishLevel(isWin);
        this.refreshBombCount();
        TreasureHunterSettlementView.show(isWin);
    }

    initLevel(levelNode: Node) {
        this.clearBarrelEffects();
        for (const mineral of levelNode.children) {
            const active = this.gameContext.isMineralEnabled(mineral.name);
            if (active) startMineralMovement(mineral, this.gameContext.isCreatureFrozen(mineral.name));
            mineral.active = active;
        }
        this.gameContext.initStoneBonuses(levelNode);
    }
    
    private loadLevelConfig() {
        const loadId = ++this.levelLoadId;
        this._isPlaying = false;
        this.hook.reset();
        this.levelBase.destroyAllChildren();
        this.time = LEVEL_TIMER;
        this._winScore = this.gameContext.getWinScore(this.gameContext.getLevelNumber());
        this.targetScoreLabel.string = `${this._winScore}`;
        this.gameContext.loadLevelPrefab(prefab => {
            if (loadId !== this.levelLoadId || !this.isValid) return;
            if (!prefab) {
                TreasureHunterHomeView.resetTo();
                return;
            }
            const levelNode = instantiate(prefab);
            this.levelBase.addChild(levelNode);
            this.initLevel(levelNode);
            this._isPlaying = true;
        });
    }

    showMineralLabel(val: string | number) {
        this.showScoreLabel.string = `${val}`;
        this.showScoreLabelUIOpacity.opacity = 0;
        Tween.stopAllByTarget(this.showScoreLabelUIOpacity);
        Tween.stopAllByTarget(this.showScoreLabel.node);
        tween(this.showScoreLabelUIOpacity)
            .to(0.3, { opacity: 255 })
            .delay(0.5)
            .to(0.3, { opacity: 0 })
            .start();
        tween(this.showScoreLabel.node)
            .set({ position: new Vec3(this.showScoreLabel.node.position.x, 238, this.showScoreLabel.node.position.z) })
            .to(0.3, { position: new Vec3(this.showScoreLabel.node.position.x, 270, this.showScoreLabel.node.position.z) })
            .delay(0.5)
            .to(0.3, { position: new Vec3(this.showScoreLabel.node.position.x, 290, this.showScoreLabel.node.position.z) })
            .start();
    }
}
