import { _decorator, BoxCollider2D, Collider2D, Contact2DType, IPhysics2DContact, Label, Node, RigidBody2D, sp, tween, Tween, TweenSystem, UIOpacity, UITransform, Vec3 } from 'cc';
import GameItem from '../../Common/Tea/UI/GameItem';
import { Path } from '../../Common/Tea/decorators/tea.decorators';
import { GameMapper } from '../../Common/Tea/UI/GameMapper';
import { SCREEN_TYPE } from '../../Common/Tea/UI/UIPage';
import { Autowired } from '../../Common/Tea/Util/SingletonFactory';
import { TreasureHunterMineralItem } from './game/TreasureHunterMineralItem';
import { TreasureHunterGlobalContext } from './TreasureHunterGlobalContext';
import { TreasureHunterConfig } from './game/TreasureHunterConfig';
import { TreasureHunterLevelItem } from './game/TreasureHunterLevelItem';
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
const mineralEvents: { [key: string]: (node: Node) => void } = {
    "TH10014": snail,
    "TH10015": snail,
    "TH10016": goblin,
    "TH10017": bat,

};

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
    @Path("gamePanel/player/Label", Label)
    showScoreLabel: Label = null;
    @Path("gamePanel/player/Label", UIOpacity)
    showScoreLabelUIOpacity: UIOpacity = null;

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

    _levelItemConfig: TreasureHunterLevelItem = null;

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
                this.clawCollider.enabled = false;
            },
            [RopeStatus.AVAILABLE]: () => {
                this.clawSkeleton.timeScale = 1;
                this.speedMult = 1;
                this.clawCollider.enabled = false;
            },
            [RopeStatus.UP]: () => {
                this.speedMult = 1;
                this.clawSkeleton.timeScale = 0.5;
                this.clawSkeleton.setAnimation(0, "hold_closed", false);
                this.miner.setAnimation(0, "turn_rope", true);
                this.clawCollider.enabled = false;
            },
            [RopeStatus.DOWN]: () => {
                this.speedMult = 1;
                this.clawSkeleton.timeScale = 1;
                this.clawSkeleton.setAnimation(0, "open", false);
                this.clawCollider.enabled = true;
            },
            [RopeStatus.MINERAL]: () => {
                this.miner.setAnimation(0, "turn_rope", true);
                this.clawCollider.enabled = false;
            },
            [RopeStatus.AWAIT]: () => {
                this.clawSkeleton.timeScale = 0.5;
                this.clawSkeleton.setAnimation(0, "hold_closed", false);
                this.clawCollider.enabled = false;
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
        this.showScoreLabel.string = "";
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
                    if (this._mineralItem) {
                        this.score += this._mineralItem.value;
                        this.showMineralLabel(this._mineralItem.value);
                    }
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

    initLevel(levelNode: Node) {
        for (const mineral of levelNode.children) {
            mineralEvents[mineral.name]?.(mineral);
        }
    }
    loadLevelConfig() {
        this._isPlaying = true;
        const levelConfig = this.treasureHunterConfig.getLevelConfig(this._level);
        this.time = levelConfig.time;
        this.targetScoreLabel.string = `${levelConfig.target_score}`;
        const x = ~~(Math.random() * levelConfig.configs.length);
        const levelNode = this.treasureHunterConfig.getLevel(levelConfig.configs[x])
        this.levelBase.removeAllChildren();
        this.levelBase.addChild(levelNode);
        this._levelItemConfig = levelConfig;
        this.initLevel(levelNode);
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
                    otherCollider.node.active = false;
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
                const progress = 1 - Math.abs(2 * ratio - 1);
                Vec3.lerp(position, startPos, endPos, progress);
                position.x += amplitude * Math.sin(4 * Math.PI * ratio);
                target.setPosition(position);
            },
        })
        .repeatForever()
        .start();
}