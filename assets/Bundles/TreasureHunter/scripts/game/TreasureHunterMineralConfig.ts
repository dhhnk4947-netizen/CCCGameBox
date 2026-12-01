import { BoxCollider2D, instantiate, Node, Prefab, RigidBody2D } from 'cc';
import { Singleton } from '../../../Common/Tea/Util/SingletonFactory';
import { MineralItem } from './MineralItem';
import TAssetManager from '../../../Common/Tea/Util/TAssetManager';

const config: { [key: string]: MineralItem } = {
    "TH10001": { weight: 10, value: 500 },
    "TH10002": { weight: 5, value: 250 },
    "TH10003": { weight: 2, value: 100 },
    "TH10004": { weight: 1, value: 50 },
    "TH10005": { weight: 6, value: 20 },
    "TH10006": { weight: 3, value: 11 },
    "TH10007": { weight: 0, value: 0 },
    "TH10008": { weight: 0.5, value: 600 },
    "TH10009": { weight: 2, value: 20 },
    "TH100010": { weight: 1, value: 7 },
    "TH100011": { weight: 0, value: 0, awaitTime: 1000 },
    "TH100012": { weight: 0.5, value: 1 },
    "TH100013": { weight: 0, value: 0 },
    "TH100014": { weight: 1, value: 2 },   // 蜗牛
    "TH100015": { weight: 1, value: 602 }, // 钻石蜗牛
    "TH100016": { weight: 1, value: 100 }, // 地精
    "TH100017": { weight: 1.5, value: 2 }, // 蝙蝠
};

@Singleton()
export class TreasureHunterMineralConfig {
    private _config: { [key: string]: MineralItem } = null;
    private _minerals: { [key: string]: Node } = null;

    initMineralConfig(isRefresh: boolean = false) {
        if (this._config && !isRefresh) {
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
        this._config = JSON.parse(JSON.stringify(config));
        this._config["TH10007"].checkCb = this.randomWeight;
        this._config["TH10007"].succCb = this.randomProps;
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

    getConfig(key: string) {
        if (!this._config[key]) {
            return null;
        }
        const config: MineralItem = this._config[key].checkCb ? this._config[key].checkCb(this._config[key]) : this._config[key];
        return config;
    }

    randomWeight(mineralItem: MineralItem): MineralItem {
        const result = JSON.parse(JSON.stringify(mineralItem))
        result.weight = Math.random() * 10;
        return result;
    }

    randomProps() {

    }

    clearMineralConfig(){
        this._config = null;
        this._minerals = null;
    }
}