const propsConfig = {
    "20001": { name: "套钩绳索", desc: "提升抓钩收回速度" },
    "20002": { name: "炸弹", desc: "销毁抓钩上的矿物" },
    "20003": { name: "四叶草", desc: "据说这是幸运的象征" },
    "20004": { name: "宝石图鉴", desc: "增加宝石的价值" },
    "20005": { name: "石头收藏书", desc: "必定存在一个100倍价值的石头" },
    "20006": { name: "生物冷冻剂", desc: "冰冻所有生物并提升价值" },
    "20007": { name: "神秘盲盒", desc: "确实很神秘" },
    "20008": { name: "化石鉴定证书", desc: "骨头存在概率得到15-30倍价值" },
    "20009": { name: "蜗牛驯化手册", desc: "场景中只会存在钻石蜗牛" },
}

export default class TreasureHunterProps {
    private _propsCache: ITreasureHunterProps = {};

    updatePropsBykey(key: string, val: number) {
        this._propsCache[key] = val;
    }

    updateProps(props: ITreasureHunterProps) {
        this._propsCache = props;
    }

    addPropsBykey(key: string, val: number){
        this._propsCache[key] += val;
    }

    getPropsBykey(key: string){
        return this._propsCache[key] || 0;
    }

    getPropsConfigByKey(key: string){
        return propsConfig[key];
    }
}

interface ITreasureHunterProps { [key: string]: number }