import { _decorator, EventTouch, instantiate, JsonAsset, Label, Layout, Node, Prefab, Rect, Sprite, SpriteFrame, tween, Tween, UITransform, Vec3 } from 'cc';
import GameItem from '../../Common/Tea/UI/GameItem';
import UIPage, { SCREEN_TYPE } from '../../Common/Tea/UI/UIPage';
import { GameMapper } from '../../Common/Tea/UI/GameMapper';
import { Path } from '../../Common/Tea/decorators/tea.decorators';
import { BugBlasterHomeView } from './view/BugBlasterHomeView';
import { BugBlasterGlobalContext } from './BugBlasterGlobalContext';
import { BugBlasterLevelLayout } from './BugBlasterLevelLayout';
import TAssetManager from '../../Common/Tea/Util/TAssetManager';
import { Autowired } from '../../Common/Tea/Util/SingletonFactory';
import { BugBlasterQuitView } from './view/BugBlasterQuitView';
import { BugBlasterSettlementView } from './view/BugBlasterSettlementView';
const { ccclass } = _decorator;
const TRAY_CAPACITY = 7;
const MOVE_TAG = 1;

@ccclass('BugBlaster')
@GameMapper('BugBlaster', 'main', SCREEN_TYPE.PORTRAIT)
export class BugBlaster extends GameItem {
    @Path("base")
    base: Node = null;
    @Path("base/levelBase")
    levelBase: Node = null;
    @Path("base/levelTitle/Label", Label)
    levelLabel: Label = null;
    @Path("base/tray/content")
    content: Node = null;
    @Path("base/meter/fill", Sprite)
    meterFill: Sprite = null;
    @Path("base/meter/Label", Label)
    meterLabel: Label = null;
    @Path("base/backBtn")
    quitBtn: Node = null;
    @Path("")
    withdrawBtn: Node = null;
    @Path("")
    removeBtn: Node = null;
    @Path("")
    reOrderBtn: Node = null;
    @Autowired(UIPage)
    uiPage: UIPage = null;

    private levelConfigs: Record<number, BugBlasterGlobalContext.LevelConfig> = null;
    private readonly iconFrames = new Map<number, SpriteFrame>();
    private readonly cardItemMap = new Map<number, BugBlasterGlobalContext.cardItemData>();
    // 包含飞行中的副本，连续点击时先占好目标槽位。
    private readonly trayItems: Node[] = [];
    private matching = false;
    private currentLevel = 0;
    private settled = false;
    private remaining = 0;
    private levelVersion = 0;

    onMount(): void {
        this.content.getComponent(Layout).enabled = false;
        this.quitBtn.on(Node.EventType.TOUCH_END, this.onClickQuitBtn, this);
        // this.withdrawBtn.on(Node.EventType.TOUCH_END, this.onClickwithdrawBtn, this);
        // this.removeBtn.on(Node.EventType.TOUCH_END, this.onClickRemoveBtn, this);
        // this.reOrderBtn.on(Node.EventType.TOUCH_END, this.onClickReOrderBtn, this);
    }

    onShow(): void {
        this.on(BugBlasterGlobalContext.EventMsg.START_GAME, this.initGame, this);
        this.on(BugBlasterGlobalContext.EventMsg.STOP_GAME, this.toHomeView, this);
    }

    onHide(): void {
        this.clearLevel();
        this.off(BugBlasterGlobalContext.EventMsg.START_GAME, this.initGame);
        this.off(BugBlasterGlobalContext.EventMsg.STOP_GAME, this.toHomeView);
    }

    onInit(...params: any[]): void {
        this.base.active = false;
        let configAsset: JsonAsset;
        let iconAssets: SpriteFrame[];
        let failed = false;
        const onLoaded = (err?: Error | string) => {
            if (failed || !this.isValid || !this.node.activeInHierarchy) return;
            if (err) {
                failed = true;
                ERROR(err);
                this.close();
                return;
            }
            if (!configAsset || !iconAssets) return;
            this.levelConfigs = configAsset.json;
            for (const frame of iconAssets) {
                // icon001 对应编号 1，目录加载顺序不固定。
                this.iconFrames.set(Number(frame.name.slice(4)), frame);
            }
            BugBlasterHomeView.resetTo();
        };
        TAssetManager.load("config/LevelConfig", "BugBlaster", JsonAsset, (err, asset: JsonAsset) => {
            if (err || !asset?.json) return onLoaded(err ?? "BugBlaster 关卡配置加载失败");
            configAsset = asset;
            onLoaded();
        });
        TAssetManager.loadDir("textures/insectIcons", "BugBlaster", SpriteFrame, (err, frames: SpriteFrame[]) => {
            if (err || !frames?.length) return onLoaded(err ?? "BugBlaster 图标加载失败");
            iconAssets = frames;
            onLoaded();
        });
    }

    initGame(level: number): void {
        this.uiPage.CloseAllUI();
        this.clearLevel();
        const version = this.levelVersion;
        this.base.active = true;
        TAssetManager.load("prefabs/levels/level" + level, "BugBlaster", Prefab, (err, prefab: Prefab) => {
            if (!this.isValid || version !== this.levelVersion || !this.node.activeInHierarchy) return;
            const config = this.levelConfigs?.[level];
            if (err || !prefab || !config) {
                ERROR(err ?? `BugBlaster 第${level}关缺少预制体或配置`);
                this.toHomeView();
                return;
            }
            const missingId = config.iconIds.find(id => !this.iconFrames.has(id));
            if (missingId !== undefined) {
                ERROR(`BugBlaster 第${level}关缺少图标 ${missingId}`);
                this.toHomeView();
                return;
            }
            const levelNode = instantiate(prefab);
            levelNode.getComponent(BugBlasterLevelLayout).init(level, config);
            this.levelBase.addChild(levelNode);
            this.initCardItemMap(levelNode);
            const iconIds = this.createIconIds(config);
            levelNode.children.forEach((item, index) => {
                item.name = String(iconIds[index]);
                item.getChildByName("icon").getComponent(Sprite).spriteFrame = this.iconFrames.get(iconIds[index]);
                this.updateItemState(item, index);
            });
            this.currentLevel = level;
            this.updateProgress(iconIds.length);
            this.levelLabel.string = `第${level}关`;
            this.setInt(BugBlasterGlobalContext.DataKey, level);
        });
    }

    private createIconIds(config: BugBlasterGlobalContext.LevelConfig): number[] {
        const groups = config.iconIds.slice();
        this.shuffle(groups);
        const reserved = groups.splice(0, config.difficulty);
        const ids: number[] = [];
        for (const id of groups) ids.push(id, id, id);
        this.shuffle(ids);
        // 索引越大越靠上，保留的组放在末尾，每组三张连续。
        for (const id of reserved) ids.push(id, id, id);
        return ids;
    }

    private shuffle(ids: number[]): void {
        for (let i = ids.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [ids[i], ids[j]] = [ids[j], ids[i]];
        }
    }

    private initCardItemMap(levelNode: Node): void {
        this.cardItemMap.clear();
        const bounds = levelNode.children.map(item => item.getComponent(UITransform).getBoundingBox());
        const overlap = new Rect();
        const epsilon = 0.001;
        bounds.forEach((rect, index) => {
            const childs: number[] = [];
            for (let lower = 0; lower < index; lower++) {
                Rect.intersection(overlap, rect, bounds[lower]);
                if (overlap.width <= epsilon || overlap.height <= epsilon) continue;
                this.cardItemMap.get(lower).count++;
                childs.push(lower);
            }
            this.cardItemMap.set(index, { count: 0, childs });
        });
    }

    private updateItemState(item: Node, index: number): void {
        const covered = this.cardItemMap.get(index).count > 0;
        item.getChildByName("disable").active = covered;
        if (!covered) item.on(Node.EventType.TOUCH_END, this.onClickItem, this);
    }

    private onClickItem(event: EventTouch): void {
        const item = event.currentTarget as Node;
        if (this.settled || !item.active || this.trayItems.length >= TRAY_CAPACITY) return;
        const data = this.cardItemMap.get(item.getSiblingIndex());
        if (!data || data.count > 0) return;

        item.off(Node.EventType.TOUCH_END, this.onClickItem, this);
        const copy = instantiate(item);
        this.base.addChild(copy);
        copy.setWorldPosition(item.worldPosition);
        copy.setWorldScale(item.worldScale);
        // 原牌保留在关卡节点中，确保遮挡关系的索引不变。
        item.active = false;
        for (const index of data.childs) {
            const lower = this.cardItemMap.get(index);
            if (--lower.count === 0) this.updateItemState(item.parent.children[index], index);
        }

        let slot = this.trayItems.length;
        for (let i = slot - 1; i >= 0; i--) {
            if (this.trayItems[i].name === copy.name) {
                slot = i + 1;
                break;
            }
        }
        this.trayItems.splice(slot, 0, copy);
        this.moveTrayItems(slot);
    }

    private moveTrayItems(start: number): void {
        const tray = this.content.getComponent(UITransform);
        const spacing = this.content.getComponent(Layout).spacingX;
        for (let i = start; i < this.trayItems.length; i++) {
            const item = this.trayItems[i];
            const width = item.getComponent(UITransform).width;
            const position = new Vec3(width / 2 + i * (width + spacing), 0, 0);
            // 只替换位移动画，避免打断正在进行的摆动和缩小。
            Tween.stopAllByTag(MOVE_TAG, item);
            const move = tween(item).tag(MOVE_TAG);
            if (item.parent === this.content) {
                move.to(0.15, { position }, { easing: 'quadOut' }).start();
                continue;
            }
            // 飞行时在牌面上方渲染，落入托盘后再切换父节点。
            move.to(0.22, {
                worldPosition: tray.convertToWorldSpaceAR(position),
                worldScale: this.content.worldScale,
            }, { easing: 'quadOut' }).call(() => {
                item.setParent(this.content, true);
                const before = this.trayItems.slice(0, i).filter(card => card.parent === this.content);
                item.setSiblingIndex(before.length);
                this.checkMatch();
            }).start();
        }
    }

    private checkMatch(): void {
        if (this.settled || this.matching) return;
        const start = this.trayItems.findIndex((item, i, cards) =>
            i + 2 < cards.length && cards.slice(i, i + 3).every(card =>
                card.name === item.name && card.parent === this.content
            )
        );
        if (start < 0) {
            // 飞行中的牌已占槽，等全部落地且没有三消时再判满。
            if (this.remaining === 0) {
                this.gameOver(true);
            } else if (this.trayItems.length === TRAY_CAPACITY &&
                this.trayItems.every(card => card.parent === this.content)) {
                this.gameOver(false);
            }
            return;
        }

        this.matching = true;
        const matched = this.trayItems.slice(start, start + 3);
        const shrinkTime = 0.16;
        let pending = matched.length;
        for (const card of matched) {
            const swing = tween(card)
                .to(0.06, { angle: 10 })
                .to(0.1, { angle: -10 })
                .to(0.05, { angle: 0 });
            if (card === matched[0]) {
                swing.call(() => this.updateProgress(this.remaining - matched.length, shrinkTime));
            }
            swing.to(shrinkTime, { scale: Vec3.ZERO }, { easing: 'quadIn' })
                .call(() => {
                    if (--pending === 0) this.removeMatch(matched);
                })
                .start();
        }
    }

    private removeMatch(matched: Node[]): void {
        // 摆动期间仍可插牌，按当前槽位补位。
        const start = this.trayItems.indexOf(matched[0]);
        this.trayItems.splice(start, matched.length);
        for (const card of matched) {
            card.removeFromParent();
            card.destroy();
        }
        this.moveTrayItems(start);
        this.matching = false;
        this.checkMatch();
    }

    private updateProgress(remaining: number, duration = 0): void {
        this.remaining = remaining;
        this.meterLabel.string = `剩余${remaining}张牌`;
        const fillRange = remaining / this.cardItemMap.size;
        if (duration) tween(this.meterFill).to(duration, { fillRange }).start();
        else this.meterFill.fillRange = fillRange;
    }

    private clearLevel(): void {
        // 退出后重新选关时，忽略上一关尚未返回的加载回调。
        this.levelVersion++;
        this.settled = false;
        Tween.stopAllByTarget(this.meterFill);
        for (const item of this.trayItems) {
            Tween.stopAllByTarget(item);
            item.removeFromParent();
            item.destroy();
        }
        this.trayItems.length = 0;
        this.matching = false;
        this.levelBase.destroyAllChildren();
        this.levelBase.removeAllChildren();
        this.cardItemMap.clear();
    }

    private gameOver(isWin: boolean): void {
        this.settled = true;
        if (!isWin) this.remove(BugBlasterGlobalContext.DataKey);
        BugBlasterQuitView.hide();
        const hasNext = !!this.levelConfigs[this.currentLevel + 1];
        BugBlasterSettlementView.show(this.currentLevel, isWin, this.cardItemMap.size, this.remaining, hasNext);
    }
    
    toHomeView(){
        this.base.active = false;
        this.clearLevel();
        BugBlasterHomeView.resetTo();
    }

    onClickQuitBtn(e){
        if (!this.settled) BugBlasterQuitView.show();
    }

    onClickwithdrawBtn(e){

    }

    onClickRemoveBtn(e){

    }

    onClickReOrderBtn(e){

    }
}
