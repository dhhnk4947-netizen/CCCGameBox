import { BoxCollider2D, instantiate, Node, Prefab, RigidBody2D } from 'cc';
import { Singleton } from '../../../Common/Tea/Util/SingletonFactory';
import { TreasureHunterMineralItem } from './TreasureHunterMineralItem';
import TAssetManager from '../../../Common/Tea/Util/TAssetManager';
import { TreasureHunterGlobalContext } from '../TreasureHunterGlobalContext';
import { TreasureHunterLevelItem } from './TreasureHunterLevelItem';

@Singleton()
export class TreasureHunterConfig {
    private _mineralConfig: { [key: string]: TreasureHunterMineralItem } = null;
    private _levelConfig: TreasureHunterLevelItem[] = null;
    private _levels: { [key: string]: Node } = null;
    private _minerals: { [key: string]: Node } = null;

    initConfig(){
        this.initMineralConfig();
        this.initLevels();
    }

    initLevels(){
        if(this._levels == null){
            TAssetManager.loadDir("prefabs/level", "TreasureHunter", (err, assets) => {
                if (err) {
                    return;
                }
                this._levels = {};
                assets.forEach(asset => {
                    const key = asset.name;
                    this._levels[key] = instantiate(asset as Prefab);
                })
            })
        }
        this._levelConfig = JSON.parse(JSON.stringify(TreasureHunterGlobalContext.levels));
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
                    this._minerals[key] = instantiate(asset as Prefab);
                    this._minerals[key].getComponentInChildren(BoxCollider2D)?.destroy();
                    this._minerals[key].getComponentInChildren(RigidBody2D)?.destroy();
                })
            })
        }
        this._mineralConfig = JSON.parse(JSON.stringify(TreasureHunterGlobalContext.config));
        this._mineralConfig["TH10007"].checkCb = this.randomWeight;
        this._mineralConfig["TH10007"].succCb = this.randomProps;
    }

    getMineral(key: string){
        if(this._minerals == null){
            return null;
        }
        if (!this._minerals[key]) {
            return null;
        }
        return this._minerals[key];
    }

    getMsineralConfig(key: string) {
        if (!this._mineralConfig[key]) {
            return null;
        }
        const config: TreasureHunterMineralItem = this._mineralConfig[key].checkCb ? this._mineralConfig[key].checkCb(this._mineralConfig[key]) : this._mineralConfig[key];
        return config;
    }

    getLevel(key: string){
        return this._levels[key] || null;
    }

    getLevelConfig(level: number) {
        if (this._levelConfig.length < level) {
            return null;
        }
        return this._levelConfig[level - 1];
    }

    randomWeight(mineralItem: TreasureHunterMineralItem): TreasureHunterMineralItem {
        const result = JSON.parse(JSON.stringify(mineralItem))
        result.weight = Math.random() * 10;
        return result;
    }

    randomProps() {

    }

    clearMineralConfig(){
        this._mineralConfig = null;
        this._minerals = null;
        this._levelConfig = null;
        this._levels = null;
    }
}