import { Collider2D, instantiate, JsonAsset, Node, Prefab, RigidBody2D, sp } from 'cc';
import LocallyData from '../../Common/Tea/data/LocallyData';
import { Autowired, Singleton } from '../../Common/Tea/Util/SingletonFactory';
import TAssetManager from '../../Common/Tea/Util/TAssetManager';

export enum TreasureHunterPropId {
    Strength = "20000",
    Rope = "20001",
    Bomb = "20002",
    Clover = "20003",
    GemGuide = "20004",
    StoneCollectionBook = "20005",
    FreezingAgent = "20006",
    MysteryBox = "20007",
    FossilCertificate = "20008",
    SnailManual = "20009",
}

type MineralReward = number | TreasureHunterPropId.Strength | TreasureHunterPropId.Bomb;

export interface TreasureHunterShopConfig {
    itemPool: [id: number, weight: number, minPrice: number, maxPrice: number][],
    countPool: [count: number, weight: number][],
}

export interface TreasureHunterMineralItem {
    weight: number,
    value: number,
    isCreature?: boolean,
    awaitTime?: number,
    checkCb?: (mineralItem: TreasureHunterMineralItem) => TreasureHunterMineralItem,
    succCb?: (mineralItem: TreasureHunterMineralItem) => MineralReward,
}

export interface TreasureHunterStorageData {
    currLevel: number,
    maxLevel: number,
    currScore: number,
    maxScore: number,
    props: { [key: string]: number }
}

@Singleton()
export class TreasureHunterGlobalContext {
    static readonly EventMsg = { RESTART_GAME: "TREASURE_HUNTER_INIT" } as const;

    static readonly config: { [key: string]: TreasureHunterMineralItem } = {
        "TH10001": { weight: 10, value: 500 },
        "TH10002": { weight: 5, value: 250 },
        "TH10003": { weight: 2, value: 100 },
        "TH10004": { weight: 1, value: 50 },
        "TH10005": { weight: 6, value: 20 },
        "TH10006": { weight: 3, value: 11 },
        "TH10007": { weight: 0, value: 0 },
        "TH10008": { weight: 0.5, value: 600 },
        "TH10009": { weight: 2, value: 20 },
        "TH10010": { weight: 1, value: 7 },
        "TH10011": { weight: 0, value: 0 },
        "TH10012": { weight: 0.5, value: 1, awaitTime: 0.3 },
        "TH10013": { weight: 0, value: 0 },
        "TH10014": { weight: 1, value: 2, isCreature: true },   // 蜗牛
        "TH10015": { weight: 1, value: 602, isCreature: true }, // 钻石蜗牛
        "TH10016": { weight: 1, value: 100, isCreature: true }, // 地精
        "TH10017": { weight: 1.5, value: 2, isCreature: true }, // 蝙蝠
    };

    // 常规关卡结束后循环使用 loopLevel 下的目录，实际关卡和目标分数继续递增。
    static readonly MAX_PREFAB_LEVEL = 10;
    static readonly LOOP_PREFAB_LEVEL_COUNT = 10;

    static readonly DataKey = "TreasureHunterData";

    private static readonly propsConfig = {
        [TreasureHunterPropId.Rope]: { name: "套钩绳索", desc: "提升抓钩收回速度" },
        [TreasureHunterPropId.Bomb]: { name: "炸弹", desc: "销毁抓钩上的矿物" },
        [TreasureHunterPropId.Clover]: { name: "四叶草", desc: "据说这是幸运的象征" },
        [TreasureHunterPropId.GemGuide]: { name: "宝石图鉴", desc: "增加宝石的价值" },
        [TreasureHunterPropId.StoneCollectionBook]: { name: "石头收藏书", desc: "存在一块价值为100倍石头" },
        [TreasureHunterPropId.FreezingAgent]: { name: "生物冷冻剂", desc: "冰冻所有生物，每只价值增加100" },
        [TreasureHunterPropId.MysteryBox]: { name: "神秘盲盒", desc: "确实很神秘" },
        [TreasureHunterPropId.FossilCertificate]: { name: "化石鉴定证书", desc: "骨头有20%概率获得15-30倍价值" },
        [TreasureHunterPropId.SnailManual]: { name: "蜗牛驯化手册", desc: "场景中只会存在钻石蜗牛" },
    };

    static createProgress(saved: Partial<TreasureHunterStorageData> = {}): TreasureHunterStorageData {
        const currLevel = saved.currLevel ?? 1;
        const currScore = saved.currScore ?? 0;
        return {
            currLevel,
            currScore,
            maxLevel: Math.max(currLevel, saved.maxLevel ?? 0),
            maxScore: Math.max(currScore, saved.maxScore ?? 0),
            props: { ...saved.props },
        };
    }

    @Autowired(LocallyData)
    private storage: LocallyData;

    private progress = TreasureHunterGlobalContext.createProgress();
    shopConfig: { [key: number]: TreasureHunterShopConfig } = {};

    initShopConfig() {
        TAssetManager.load("config/ShopConfig", "TreasureHunter", JsonAsset, (err, assert: JsonAsset) => {
            if (err) {
                ERROR(err);
                return;
            }
            this.shopConfig = assert.json;
        })
    }

    // 临时测试开关，设为 false 恢复按关卡生成商品。
    private readonly useTestShop = false;

    private getTestShopConfig(): TreasureHunterShopConfig {
        const ids = Object.keys(TreasureHunterGlobalContext.propsConfig);
        return {
            itemPool: ids.map(id => [Number(id), 1, 1, 1]),
            countPool: [[ids.length, 1]],
        };
    }

    // 商店与预制体共用同一轮关卡编号，实际进度不回退。
    private getLevelConfigNumber() {
        const level = this.getLevelNumber();
        const { MAX_PREFAB_LEVEL, LOOP_PREFAB_LEVEL_COUNT } = TreasureHunterGlobalContext;
        if (level <= MAX_PREFAB_LEVEL) return level;
        const firstLoopLevel = MAX_PREFAB_LEVEL + 1;
        return firstLoopLevel + (level - firstLoopLevel) % LOOP_PREFAB_LEVEL_COUNT;
    }

    getCurrentShopConfig(): TreasureHunterShopConfig | undefined {
        if (this.useTestShop) return this.getTestShopConfig();
        const config = this.shopConfig[this.getLevelConfigNumber()];
        if (!config) return;
        return {
            ...config,
            itemPool: config.itemPool.filter(([id]) => String(id) !== TreasureHunterPropId.Strength),
        };
    }

    restoreProgress(saved: TreasureHunterStorageData) {
        this.progress = TreasureHunterGlobalContext.createProgress(saved);
    }

    resetProgress() {
        this.storage.remove(TreasureHunterGlobalContext.DataKey);
        this.progress = TreasureHunterGlobalContext.createProgress();
    }

    finishLevel(isWin: boolean) {
        this.bonusStones.clear();
        if (!isWin) {
            this.resetProgress();
            return;
        }

        this.addLevel();
        const bombs = this.getBombCount();
        this.updateProps(bombs > 0 ? { [TreasureHunterPropId.Bomb]: bombs } : {});
        this.saveProgress();
    }

    saveProgress() {
        this.storage.setObj(TreasureHunterGlobalContext.DataKey, this.progress);
    }

    getScore() {
        return this.progress.currScore;
    }

    setScore(value: number) {
        if (!Number.isFinite(value)) throw new RangeError("分数必须是有限数值");
        this.progress.currScore = Math.max(0, value);
        this.progress.maxScore = Math.max(this.progress.maxScore, this.progress.currScore);
    }

    addScore(value: number) {
        this.setScore(this.getScore() + value);
    }

    removeScore(value = this.getScore()) {
        this.setScore(this.getScore() - Math.abs(value));
    }

    getLevelNumber() {
        return this.progress.currLevel;
    }

    setLevelNumber(level: number) {
        if (!Number.isSafeInteger(level)) throw new RangeError("关卡必须是整数");
        this.progress.currLevel = Math.max(1, level);
        this.progress.maxLevel = Math.max(this.progress.maxLevel, this.progress.currLevel);
    }

    addLevel(count = 1) {
        this.setLevelNumber(this.getLevelNumber() + count);
    }

    removeLevel(count = this.getLevelNumber()) {
        this.setLevelNumber(this.getLevelNumber() - Math.abs(count));
    }

    updatePropsBykey(key: string, val: number) {
        this.progress.props[key] = val;
    }

    updateProps(props: TreasureHunterStorageData['props']) {
        this.progress.props = props;
    }

    addPropsBykey(key: string, val: number) {
        this.progress.props[key] = this.getPropsBykey(key) + val;
    }

    getPropsBykey(key: string) {
        return this.progress.props[key] || 0;
    }

    getPropsConfigByKey(key: string) {
        return TreasureHunterGlobalContext.propsConfig[key];
    }

    getBombCount() {
        return Math.max(0, this.getPropsBykey(TreasureHunterPropId.Bomb));
    }

    tryUseBomb() {
        const count = this.getBombCount();
        if (count < 1) return false;
        this.updatePropsBykey(TreasureHunterPropId.Bomb, count - 1);
        return true;
    }

    getPullMultiplier(weight = 1) {
        if (this.getPropsBykey(TreasureHunterPropId.Strength) > 0) return 4;
        const ropeMultiplier = this.getPropsBykey(TreasureHunterPropId.Rope) > 0 ? 2 : 1;
        return ropeMultiplier / (weight > 0 ? weight : 1);
    }

    isMineralEnabled(key: string) {
        return key !== "TH10014" || this.getPropsBykey(TreasureHunterPropId.SnailManual) <= 0;
    }

    isCreatureFrozen(key: string) {
        return TreasureHunterGlobalContext.config[key]?.isCreature === true
            && this.getPropsBykey(TreasureHunterPropId.FreezingAgent) > 0;
    }

    private readonly bonusStones = new Set<Node>();

    initStoneBonuses(levelNode: Node) {
        this.bonusStones.clear();
        const books = this.getPropsBykey(TreasureHunterPropId.StoneCollectionBook);
        if (books <= 0) return;

        // 同编号的石头也各自独立，每本书从剩余节点中抽取一块。
        const stones = levelNode.children.filter(node =>
            node.active && (node.name === "TH10005" || node.name === "TH10006"));
        for (let i = 0; i < books && stones.length > 0; i++) {
            const index = Math.floor(Math.random() * stones.length);
            this.bonusStones.add(stones.splice(index, 1)[0]);
        }
    }

    private _mineralConfig: { [key: string]: TreasureHunterMineralItem } = null;
    private _minerals: { [key: string]: Node } = null;

    loadLevelPrefab(onLoaded: (prefab: Prefab | null) => void) {
        const level = this.getLevelConfigNumber();
        const { MAX_PREFAB_LEVEL } = TreasureHunterGlobalContext;
        const path = level <= MAX_PREFAB_LEVEL
            ? `prefabs/level/level${level}`
            : `prefabs/loopLevel/level${level - MAX_PREFAB_LEVEL}`;
        TAssetManager.loadDir(path, "TreasureHunter", Prefab, (err, assets) => {
            if (err || !assets?.length) {
                ERROR(err ?? new Error(`关卡目录中没有预制体：${path}`));
                onLoaded(null);
                return;
            }
            const index = Math.floor(Math.random() * assets.length);
            onLoaded(assets[index] as Prefab);
        });
    }

    initMineralConfig() {
        if (this._mineralConfig) {
            return;
        }
        if (this._minerals == null) {
            TAssetManager.loadDir("prefabs/mineral", "TreasureHunter", (err, assets) => {
                if (err) {
                    return;
                }
                this._minerals = {};
                assets.forEach(asset => {
                    const key = asset.name;
                    const cargo = instantiate(asset as Prefab);
                    // 抓钩上展示的副本不参与场景碰撞。
                    for (const collider of cargo.getComponentsInChildren(Collider2D)) collider.destroy();
                    for (const body of cargo.getComponentsInChildren(RigidBody2D)) body.destroy();
                    this._minerals[key] = cargo;
                })
            })
        }
        this._mineralConfig = JSON.parse(JSON.stringify(TreasureHunterGlobalContext.config));
        this._mineralConfig["TH10007"].checkCb = this.randomWeight;
        this._mineralConfig["TH10007"].succCb = () => this.randomProps();

        const applyGemBonus = (item: TreasureHunterMineralItem) => {
            if (this.getPropsBykey(TreasureHunterPropId.GemGuide) <= 0) return item;
            return { ...item, value: item.value + 300 };
        };
        this._mineralConfig["TH10008"].checkCb = applyGemBonus;
        this._mineralConfig["TH10015"].checkCb = applyGemBonus;

        const fossilReward = (item: TreasureHunterMineralItem) => {
            if (this.getPropsBykey(TreasureHunterPropId.FossilCertificate) <= 0 || Math.random() >= 0.2) {
                return item.value;
            }
            return item.value * (15 + Math.floor(Math.random() * 16));
        };
        this._mineralConfig["TH10009"].succCb = fossilReward;
        this._mineralConfig["TH10010"].succCb = fossilReward;
    }

    getMineral(key: string) {
        const cargo = this._minerals?.[key];
        if (!cargo) return null;
        const ice = cargo.getChildByName("TH10013");
        if (ice) {
            const frozen = this.isCreatureFrozen(key);
            ice.active = frozen;
            cargo.getChildByName("mineral").getComponent(sp.Skeleton).paused = frozen;
        }
        return cargo;
    }

    getMsineralConfig(key: string, node?: Node) {
        const item = this._mineralConfig[key];
        if (!item) return null;
        const config = item.checkCb?.(item) ?? item;
        if (this.isCreatureFrozen(key)) return { ...config, value: config.value + 100 };
        return node && this.bonusStones.has(node) ? { ...config, value: config.value * 100 } : config;
    }

    getWinScore(level: number) {
        if (level < 10) {
            return 135 * level * level + 140 * level + 375;
        }
        return 12570 + 2705 * (level - 9);
    }

    randomWeight(mineralItem: TreasureHunterMineralItem): TreasureHunterMineralItem {
        return { ...mineralItem, weight: Math.random() * 10 };
    }

    randomProps(): MineralReward {
        const hasClover = this.getPropsBykey(TreasureHunterPropId.Clover) > 0;
        const hasStrength = this.getPropsBykey(TreasureHunterPropId.Strength) > 0;
        // 本关已有大力时，重复抽取概率降至原来的四分之一，差额全部转为积分。
        const bombChance = hasClover ? 0.24 : 0.20;
        const strengthChance = hasStrength ? bombChance / 4 : bombChance;
        const roll = Math.random();
        if (roll < strengthChance) return TreasureHunterPropId.Strength;
        if (roll < strengthChance + bombChance) return TreasureHunterPropId.Bomb;
        const minScore = hasClover ? 200 : 50;
        return minScore + Math.floor(Math.random() * (900 - minScore + 1));
    }

    collectMineral(item: TreasureHunterMineralItem): string | number {
        const reward = item.succCb?.(item) ?? item.value;
        if (reward === TreasureHunterPropId.Strength) {
            this.updatePropsBykey(reward, 1);
            return "I'm strong.";
        }
        if (reward === TreasureHunterPropId.Bomb) {
            this.updatePropsBykey(reward, this.getBombCount() + 1);
            return "炸弹 +1";
        }
        this.addScore(reward);
        return reward;
    }

    clearMineralConfig() {
        this.bonusStones.clear();
        this._mineralConfig = null;
        this._minerals = null;
    }
}
