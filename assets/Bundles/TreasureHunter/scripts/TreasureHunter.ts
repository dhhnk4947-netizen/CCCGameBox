import { _decorator, BoxCollider2D, Collider2D, Contact2DType, IPhysics2DContact, Label, Node, RigidBody2D, sp, tween, Tween, UITransform } from 'cc';
import GameItem from '../../Common/Tea/UI/GameItem';
import { Path } from '../../Common/Tea/decorators/tea.decorators';
import { GameMapper } from '../../Common/Tea/UI/GameMapper';
import { SCREEN_TYPE } from '../../Common/Tea/UI/UIPage';
import { Autowired } from '../../Common/Tea/Util/SingletonFactory';
import { TreasureHunterMineralItem } from './game/TreasureHunterMineralItem';
import { TreasureHunterGlobalContext } from './TreasureHunterGlobalContext';
import { TreasureHunterConfig } from './game/TreasureHunterConfig';
import { TreasureHunterLevel } from './game/TreasureHunterLevel';
const { ccclass, property } = _decorator;

enum RopeStatus {
    DEFAULT,
    AVAILABLE,
    DOWN,
    UP,
    MINERAL,
    AWAIT
}

const minRopeSize = 60;
const speed = 300;

@ccclass('TreasureHunter')
@GameMapper('TreasureHunter', 'main', SCREEN_TYPE.LANDSCAPE)
export class TreasureHunter extends GameItem {
    @Path("quitBtn")
    quitBtn: Node = null;
    @Path("gamePanel/level")
    levelBase: Node = null;
    @Path("gamePanel/player/rope")
    rope: Node = null;
    @Path("gamePanel/player/rope", UITransform)
    ropeTrans: UITransform = null;
    @Path("gamePanel/boundary")
    boundary: Node = null;
    @Path("gamePanel/player/rope/claw")
    claw: Node = null;
    @Path("gamePanel/player/rope/mineral")
    mineral: Node = null;
    @Path("gamePanel/player/rope/claw", Collider2D)
    clawCollider: Collider2D = null;
    @Path("gamePanel/player/rope/claw", sp.Skeleton)
    clawSkeleton: sp.Skeleton = null;
    @Path("gamePanel/player/miner", sp.Skeleton)
    miner: sp.Skeleton = null;
    @Path("gamePanel/player/rope/mineral")
    mineralBase: Node = null;
    @Path("gamePanel/infoPanel/target_score/label", Label)
    targetScoreLabel: Label = null;
    @Path("gamePanel/infoPanel/score/label", Label)
    scoreLabel: Label = null;
    @Path("gamePanel/infoPanel/time/label", Label)
    timeLabel: Label = null;
    @Path("gamePanel/infoPanel/label", Label)
    levelLabel: Label = null;

    @Autowired(TreasureHunterConfig)
    treasureHunterConfig: TreasureHunterConfig = null;

    speedMult: number = 1;
    touchTime: number = 0;
    _ropeStateEvents: { [key: number]: () => void } = {};

    _ropeState: RopeStatus = RopeStatus.DEFAULT;

    _mineralItem: TreasureHunterMineralItem = null;
    _mineralKey: string = "";
    _level: number = 0;
    _score: number = 0;

    _awaitTimer: number = 0;
    _time: number = 0;

    _isPlaying: boolean = false;
    get time() {
        return this._time;
    }
    set time(val: number) {
        this._time = val;
        this.timeLabel.string = `${Math.ceil(this._time)}s`
    }
    get level() {
        return this._level;
    }
    set level(val: number) {
        this._level = val;
        this.levelLabel.string = `第${this._level}关`;
    }
    get score() {
        return this._score;
    }
    set score(val: number) {
        this._score = val;
        this.scoreLabel.string = `${this._score}`;
    }

    get ropeState() {
        return this._ropeState;
    }
    set ropeState(val: RopeStatus) {
        this._ropeState = val;
        this._ropeStateEvents[val].call(this);
    }

    onMount(): void {
        this._ropeStateEvents = {
            [RopeStatus.DEFAULT]: () => {
                this._mineralItem = null;
                this.clawSkeleton.timeScale = 1;
                this.speedMult = 1;
                this.miner.setAnimation(0, "idle", false);
                this.initRope();
            },
            [RopeStatus.AVAILABLE]: () => {
                this.clawSkeleton.timeScale = 1;
                this.speedMult = 1;
            },
            [RopeStatus.UP]: () => {
                this.speedMult = 1;
                this.clawSkeleton.timeScale = 0.5;
                this.clawSkeleton.setAnimation(0, "hold_closed", false);
                this.miner.setAnimation(0, "turn_rope", true);
            },
            [RopeStatus.DOWN]: () => {
                this.speedMult = 1;
                this.clawSkeleton.timeScale = 1;
                this.clawSkeleton.setAnimation(0, "open", false);
            },
            [RopeStatus.MINERAL]: () => {
                this.miner.setAnimation(0, "turn_rope", true);
            },
            [RopeStatus.AWAIT]: () => {
                this.clawSkeleton.timeScale = 0.5;
                this.clawSkeleton.setAnimation(0, "hold_closed", false);
            },
        }

        this.quitBtn.on(Node.EventType.TOUCH_END, this.onClickQuitBtn, this);
        this.boundary.on(Node.EventType.TOUCH_END, this.onTouchBoundary, this);
        this.clawCollider.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
    }

    initRope() {
        Tween.stopAllByTarget(this.rope);
        this.ropeTrans.height = minRopeSize;
        this.claw.y = -minRopeSize;
        this.mineral.y = -minRopeSize - 20;
        let t1 = tween(this.rope)
            .to(2.8, { angle: 75 })
            .to(2.8, { angle: -75 })
        tween(this.rope)
            .set({ angle: -75 })
            .repeatForever(t1)
            .start();
        this.scheduleOnce(() => {
            this.ropeState = RopeStatus.AVAILABLE;
        }, 0.1)
    }

    onInit(...params: any[]): void {
        this.score = 0;
        this.mineralBase.removeAllChildren();
        this.treasureHunterConfig.initConfig();
        this.ropeState = RopeStatus.DEFAULT;
        this.level = 1;
        this.scheduleOnce(() => {
            this.loadLevelConfig();
        }, 0.4)
    }

    onShow(): void {
        this.on(TreasureHunterGlobalContext.EventMsg.RESTART_GAME, this.loadLevelConfig, this);
    }

    onHide(): void {
        this.treasureHunterConfig.clearMineralConfig();
        this.off(TreasureHunterGlobalContext.EventMsg.RESTART_GAME, this.loadLevelConfig);
    }

    onBeginContact(selfCollider: Collider2D, otherCollider: Collider2D, contact: IPhysics2DContact | null) {
        if (!this._isPlaying) return;

        if (otherCollider.tag == 1) {
            const key = otherCollider.node.parent.name;
            this.checkMsineral(otherCollider, key);
            return
        }
        if (otherCollider.tag == 3) {
            const key = "TH10012";
            const spineNode = otherCollider.node.parent.getChildByName("spine");
            otherCollider.node.active = false;
            this.barrelEvent(spineNode);
            this.checkMsineral(otherCollider, key);
            return
        }
        if (otherCollider.tag == 20) {
            this.speedMult = 3;
            this.ropeState = RopeStatus.UP;
            return;
        }
    }

    onTouchBoundary(e) {
        switch (this.ropeState) {
            case RopeStatus.AVAILABLE:
                Tween.stopAllByTarget(this.rope);
                this.ropeState = RopeStatus.DOWN;
                break;
            case RopeStatus.UP:
                Tween.stopAllByTarget(this.rope);
                const currTime = Date.now();
                if (this.touchTime - currTime <= 300) {
                    console.log("触发炸弹💣💣💣");
                    break;
                }
                this.touchTime = currTime;
                break;
        }
    }

    onBarrelBeginContact(selfCollider: Collider2D, otherCollider: Collider2D, contact: IPhysics2DContact | null) {
        if (otherCollider.tag == 1) {
            otherCollider.node.active = false;
        }
    }

    registerBarrelContact(collider: Collider2D) {
        collider.on(Contact2DType.BEGIN_CONTACT, this.onBarrelBeginContact, this);
        this.scheduleOnce(() => {
            collider.off(Contact2DType.BEGIN_CONTACT);
        })
    }

    barrelEvent(spineNode: Node) {
        spineNode.active = true;
        const rigidBody = spineNode.getComponent(RigidBody2D);
        const collider = spineNode.getComponent(BoxCollider2D);
        rigidBody.enabled = false;
        collider.enabled = false;
        const spine = spineNode.getComponent(sp.Skeleton);
        spine.setAnimation(0, "explode", false);
        spine.setCompleteListener(() => {
            rigidBody.enabled = true;
            collider.enabled = true;
            this.registerBarrelContact(collider);
        });

    }

    checkMsineral(otherCollider: Collider2D, key: string) {
        this.speedMult = 1;
        otherCollider.node.active = false;
        const config = this.treasureHunterConfig.getMsineralConfig(key);
        this.speedMult = 1.0 / config.weight;
        this._mineralItem = config;
        this._mineralKey = key;
        this._awaitTimer = this._mineralItem.awaitTime || 0;
        this.ropeState = RopeStatus.AWAIT;
    }

    onClickQuitBtn(e) {
        stopGame();
    }

    refreshRopeSize(dt: number) {
        this.ropeTrans.height += dt * speed * this.speedMult;
        this.claw.y = -this.ropeTrans.height;
        this.mineral.y = -this.ropeTrans.height - 20;
    }

    protected update(dt: number): void {
        if (!this._isPlaying || this.time <= 0) {
            return;
        }

        if (this.time <= 0) {
            this._isPlaying = false;
        }

        this.time -= dt;
        switch (this.ropeState) {
            case RopeStatus.DOWN:
                this.refreshRopeSize(dt);
                break;
            case RopeStatus.UP:
                if (this.ropeTrans.height <= minRopeSize) {
                    this.ropeState = RopeStatus.DEFAULT;
                    break;
                }
                this.refreshRopeSize(-dt);
                break;
            case RopeStatus.MINERAL:
                if (this.ropeTrans.height <= minRopeSize) {
                    this.mineralBase.removeAllChildren();
                    this._mineralItem && (this.score += this._mineralItem.value);
                    this.ropeState = RopeStatus.DEFAULT;
                    break;
                }
                this.refreshRopeSize(-dt);
                break;
            case RopeStatus.AWAIT:
                if (this._awaitTimer > 0) {
                    this._awaitTimer -= dt;
                } else {
                    this.ropeState = RopeStatus.MINERAL;
                    const nod = this.treasureHunterConfig.getMineral(this._mineralKey);
                    this.mineralBase.addChild(nod);
                }
                break;
        }
    }

    loadLevelConfig() {
        this._isPlaying = true;
        const levelConfig = this.treasureHunterConfig.getLevelConfig(this._level);
        this.time = levelConfig.time;
        this.targetScoreLabel.string = `${levelConfig.target_score}`;
        const x = ~~(Math.random() * levelConfig.configs.length);
        const levelNode = this.treasureHunterConfig.getLevel(levelConfig.configs[x])
        let treasureHunterLevel: TreasureHunterLevel = levelNode.getComponent(TreasureHunterLevel);
        if (!treasureHunterLevel) {
            treasureHunterLevel = levelNode.addComponent(TreasureHunterLevel);
        }
        this.levelBase.removeAllChildren();
        this.levelBase.addChild(levelNode);
        treasureHunterLevel.init(levelConfig);
    }
}