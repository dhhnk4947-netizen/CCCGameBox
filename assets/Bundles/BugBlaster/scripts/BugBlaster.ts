import { _decorator, Button, EventTouch, instantiate, JsonAsset, Label, Layout, Node, Prefab, Rect, Sprite, SpriteFrame, tween, Tween, UITransform, Vec3 } from 'cc';
import GameItem from '../../Common/Tea/UI/GameItem';
import UIPage, { SCREEN_TYPE } from '../../Common/Tea/UI/UIPage';
import { GameMapper } from '../../Common/Tea/UI/GameMapper';
import { Path } from '../../Common/Tea/decorators/tea.decorators';
import { BugBlasterHomeView } from './view/BugBlasterHomeView';
import { BugBlasterGlobalContext } from './BugBlasterGlobalContext';
import { BugBlasterLevelLayout } from './BugBlasterLevelLayout';
import TAssetManager from '../../Common/Tea/Util/TAssetManager';
import { Autowired } from '../../Common/Tea/Util/SingletonFactory';
import { CartoonTipView } from '../../Common/scripts/view/CartoonTipView';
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
    @Path("base/tray/removeBase")
    removeBase: Node = null;
    @Path("base/btns/undo", Button)
    undoBtn: Button = null;
    @Path("base/btns/undo/badge_active/Label", Label)
    undoCountLabel: Label = null;
    @Path("base/btns/shuffle", Button)
    shuffleBtn: Button = null;
    @Path("base/btns/shuffle/badge_active/Label", Label)
    shuffleCountLabel: Label = null;
    @Path("base/btns/remove", Button)
    removeBtn: Button = null;
    @Path("base/btns/remove/badge_active/Label", Label)
    removeCountLabel: Label = null;
    @Autowired(UIPage)
    uiPage: UIPage = null;

    private levelConfigs: Record<number, BugBlasterGlobalContext.LevelConfig> = null;
    private readonly iconFrames = new Map<number, SpriteFrame>();
    private readonly cardItemMap = new Map<number, BugBlasterGlobalContext.cardItemData>();
    // 包含飞行中的副本，连续点击时先占好目标槽位。
    private readonly trayItems: Node[] = [];
    // 槽位会按图标重排，撤回则按入槽顺序。source 为空表示来自移出区。
    private history: { card: Node, source: Node | null }[] = [];
    private readonly tools = new Map<Button, { count: number, label: Label }>();
    private usingTool = false;
    private matching = false;
    private currentLevel = 0;
    private settled = false;
    private remaining = 0;
    private levelVersion = 0;

    onMount(): void {
        this.content.getComponent(Layout).enabled = false;
        this.quitBtn.on(Node.EventType.TOUCH_END, this.onClickQuitBtn, this);
        this.removeBase.getComponent(Layout).enabled = false;
        this.undoBtn.node.on(Node.EventType.TOUCH_END, this.onClickUndoBtn, this);
        this.shuffleBtn.node.on(Node.EventType.TOUCH_END, this.onClickShuffleBtn, this);
        this.removeBtn.node.on(Node.EventType.TOUCH_END, this.onClickRemoveBtn, this);
        this.tools.set(this.undoBtn, { count: 0, label: this.undoCountLabel });
        this.tools.set(this.shuffleBtn, { count: 0, label: this.shuffleCountLabel });
        this.tools.set(this.removeBtn, { count: 0, label: this.removeCountLabel });
    }

    private setToolCount(button: Button, count: number): void {
        const tool = this.tools.get(button);
        tool.count = count;
        tool.label.string = String(count);
        tool.label.node.parent.active = count > 1;
        button.interactable = count > 0;
        button.getComponent(Sprite).grayscale = count === 0;
    }

    private useTool(button: Button): boolean {
        if (this.settled || !this.cardItemMap.size) return false;
        const tool = this.tools.get(button);
        const action = button === this.undoBtn ? "撤回" : button === this.removeBtn ? "移出" : "";
        if (!tool.count) {
            if (action) CartoonTipView.show(`${action}次数已用完`);
            return false;
        }
        if (this.usingTool || this.matching || this.trayItems.some(card => card.parent !== this.content)) {
            if (action) CartoonTipView.show(`请等动画结束后再${action}`);
            return false;
        }
        if (button === this.undoBtn && !this.history.length) {
            CartoonTipView.show("没有可以撤回的牌");
            return false;
        }
        if (button === this.removeBtn && !this.trayItems.length) {
            CartoonTipView.show("消除槽里没有可以移出的牌");
            return false;
        }
        this.usingTool = true;
        this.setToolCount(button, tool.count - 1);
        return true;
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
            for (let i = 0; i < iconAssets.length; i++) {
                const frame = iconAssets[i];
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
        this.setToolCount(this.undoBtn, 5);
        this.setToolCount(this.shuffleBtn, 2);
        this.setToolCount(this.removeBtn, 2);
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
                this.setIcon(item, iconIds[index]);
                this.updateItemState(item, index);
            });
            this.currentLevel = level;
            this.updateProgress(iconIds.length);
            this.levelLabel.string = `第${level}关`;
            if (level === 1) {
                this.remove(BugBlasterGlobalContext.DataKey);
            } else {
                this.setInt(BugBlasterGlobalContext.DataKey, level);
            }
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

    private setIcon(item: Node, id: number): void {
        item.name = String(id);
        item.getChildByName("icon").getComponent(Sprite).spriteFrame = this.iconFrames.get(id);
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
        item.off(Node.EventType.TOUCH_END, this.onClickItem, this);
        if (!covered && item.active) item.on(Node.EventType.TOUCH_END, this.onClickItem, this);
    }

    private onClickItem(event: EventTouch): void {
        const item = event.currentTarget as Node;
        if (this.usingTool || this.settled || !item.active || this.trayItems.length >= TRAY_CAPACITY) return;
        if (item.parent === this.removeBase) {
            item.off(Node.EventType.TOUCH_END, this.onClickItem, this);
            Tween.stopAllByTag(MOVE_TAG, item);
            item.setParent(this.base, true);
            this.layoutRemoved();
            this.insertCard(item, null);
            return;
        }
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

        this.insertCard(copy, item);
    }

    private insertCard(copy: Node, source: Node | null): void {
        this.history.push({ card: copy, source });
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
            Tween.stopAllByTag(MOVE_TAG, item);
            const move = tween(item).tag(MOVE_TAG);
            if (item.parent === this.content) {
                move.to(0.15, { position }, { easing: 'quadOut' }).start();
                continue;
            }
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
        this.history = this.history.filter(entry => matched.indexOf(entry.card) < 0);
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
        this.levelVersion++;
        this.settled = false;
        Tween.stopAllByTarget(this.meterFill);
        this.usingTool = false;
        for (const card of this.levelBase.children[0]?.children ?? []) Tween.stopAllByTarget(card);
        for (const card of this.removeBase.children) Tween.stopAllByTarget(card);
        this.removeBase.destroyAllChildren();
        this.removeBase.removeAllChildren();
        for (const { card: item } of this.history) {
            Tween.stopAllByTarget(item);
            item.removeFromParent();
            item.destroy();
        }
        this.history.length = 0;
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

    toHomeView() {
        this.base.active = false;
        this.clearLevel();
        BugBlasterHomeView.resetTo();
    }

    onClickQuitBtn(e) {
        if (!this.settled) BugBlasterQuitView.show();
    }

    private onClickUndoBtn(): void {
        if (!this.useTool(this.undoBtn)) return;
        const { card, source } = this.history[this.history.length - 1];
        const slot = this.trayItems.indexOf(card);
        this.trayItems.splice(slot, 1);
        this.moveTrayItems(slot);
        if (!source) {
            this.history.pop();
            this.moveToRemoved([card]);
            return;
        }

        Tween.stopAllByTag(MOVE_TAG, card);
        card.setParent(this.base, true);
        tween(card).to(0.22, {
            worldPosition: source.worldPosition,
            worldScale: source.worldScale,
        }, { easing: 'quadOut' }).call(() => {
            this.history.pop();
            card.destroy();
            source.active = true;
            const index = source.getSiblingIndex();
            this.updateItemState(source, index);
            for (const lower of this.cardItemMap.get(index).childs) {
                if (++this.cardItemMap.get(lower).count === 1) {
                    this.updateItemState(source.parent.children[lower], lower);
                }
            }
            this.usingTool = false;
        }).start();
    }

    private onClickRemoveBtn(): void {
        if (!this.useTool(this.removeBtn)) return;
        this.history.length = 0;
        this.moveToRemoved(this.trayItems.splice(0));
    }

    private moveToRemoved(cards: Node[]): void {
        for (const card of cards) {
            card.setParent(this.removeBase, true);
            card.on(Node.EventType.TOUCH_END, this.onClickItem, this);
        }
        this.layoutRemoved(() => this.usingTool = false);
    }

    private layoutRemoved(done?: () => void): void {
        const cards = this.removeBase.children;
        if (!cards.length) return;
        // 两次移出共用一行，超过七张时等比缩小。
        const width = cards[0].getComponent(UITransform).width;
        const scale = Math.min(1, TRAY_CAPACITY / cards.length);
        let pending = cards.length;
        cards.forEach((card, i) => {
            Tween.stopAllByTag(MOVE_TAG, card);
            tween(card).tag(MOVE_TAG).to(0.22, {
                position: new Vec3((i + 0.5) * width * scale, 0, 0),
                scale: new Vec3(scale, scale, 1),
            }, { easing: 'quadOut' }).call(() => {
                if (--pending === 0) done?.();
            }).start();
        });
    }

    private onClickShuffleBtn(): void {
        const cards = this.levelBase.children[0]?.children.filter(card => card.active);
        if (!cards?.length || !this.shuffleBtn.interactable) return;
        const other = cards.findIndex(card => card.name !== cards[0].name);
        if (other < 0 || !this.useTool(this.shuffleBtn)) return;
        const ids = cards.map(card => Number(card.name));
        this.shuffle(ids);
        if (cards.every((card, i) => card.name === String(ids[i]))) {
            [ids[0], ids[other]] = [ids[other], ids[0]];
        }
        const board = cards[0].parent.getComponent(UITransform);
        let pending = cards.length;
        cards.forEach((card, i) => {
            const origin = card.position.clone();
            const angle = card.angle;
            const scale = card.scale.clone();
            const small = new Vec3(scale.x * 0.8, scale.y * 0.8, scale.z);
            const direction = Math.random() * Math.PI * 2;
            const radius = 0.2 + Math.random() * 0.14;
            const x = Math.cos(direction) * board.width * radius;
            const y = Math.sin(direction) * board.height * radius;
            const tilt = (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 20);
            const middle = new Vec3(-y * 0.25, x * 0.25, origin.z);
            tween(card).delay(Math.random() * 0.09)
                .to(0.2, { position: new Vec3(x, y, origin.z), angle: angle + tilt, scale: small }, { easing: 'quadOut' })
                .to(0.13, { position: middle, angle }, { easing: 'quadIn' })
                .call(() => this.setIcon(card, ids[i]))
                .to(0.13, { position: new Vec3(-x, -y, origin.z), angle: angle - tilt }, { easing: 'quadOut' })
                .to(0.28, { position: origin, angle, scale }, { easing: 'backOut' })
                .call(() => {
                    if (--pending === 0) this.usingTool = false;
                }).start();
        });
    }
}
