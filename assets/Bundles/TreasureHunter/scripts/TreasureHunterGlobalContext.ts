import { TreasureHunterMineralItem } from "./game/TreasureHunterMineralItem";

export namespace TreasureHunterGlobalContext {
    export enum EventMsg {
        RESTART_GAME = "TREASURE_HUNTER_INIT",
    }

    export const config: { [key: string]: TreasureHunterMineralItem } = {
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
        "TH10014": { weight: 1, value: 2 },   // 蜗牛
        "TH10015": { weight: 1, value: 602 }, // 钻石蜗牛
        "TH10016": { weight: 1, value: 100 }, // 地精
        "TH10017": { weight: 1.5, value: 2 }, // 蝙蝠
    };

    export const levels: LevelItem[] = [
        { configs: ["LEVEL_10001"], target_score: 650, time: 60 },
    ];

    export const DataKey = "TreasureHunterData";

    export interface IStorageData {
        currLevel: number,
        maxLevel: number,
        currScore: number,
        maxScore: number,
        props: { [key: string]: number }
    }

    export interface LevelItem {
        configs: string[],
        target_score: number,
        time: number
    }
}