import { _decorator, instantiate, JsonAsset, Label, Node, Prefab, Rect, Sprite, SpriteFrame, UITransform } from 'cc';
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
const { ccclass } = _decorator;

@ccclass('BugBlaster')
@GameMapper('BugBlaster', 'main', SCREEN_TYPE.PORTRAIT)
export class BugBlaster extends GameItem {
    @Path("base")
    base: Node = null;
    @Path("base/levelBase")
    levelBase: Node = null;
    @Path("base/levelTitle/Label", Label)
    levelLabel: Label = null;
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

    onMount(): void {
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
        this.base.active = true;
        TAssetManager.load("prefabs/levels/level" + level, "BugBlaster", Prefab, (err, prefab: Prefab) => {
            if (!this.isValid || !this.node.activeInHierarchy || !this.base.active) return;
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
            this.levelBase.removeAllChildren();
            this.levelBase.addChild(levelNode);
            this.initCardItemMap(levelNode);
            const iconIds = this.createIconIds(config);
            levelNode.children.forEach((item, index) => {
                item.getChildByName("icon").getComponent(Sprite).spriteFrame = this.iconFrames.get(iconIds[index]);
                item.getChildByName("disable").active = this.cardItemMap.get(index).count > 0;
            });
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

    gameOver(){
    }
    
    toHomeView(){
        this.base.active = false;
        this.levelBase.removeAllChildren();
        this.cardItemMap.clear();
        BugBlasterHomeView.resetTo();
    }

    onClickQuitBtn(e){
        BugBlasterQuitView.show();
    }

    onClickwithdrawBtn(e){

    }

    onClickRemoveBtn(e){

    }

    onClickReOrderBtn(e){

    }
}
