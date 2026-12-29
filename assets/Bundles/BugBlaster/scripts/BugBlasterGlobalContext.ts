export namespace BugBlasterGlobalContext{
    export const DataKey = "BugBlasterData";

    export enum EventMsg{
        START_GAME = "BUG_BLASTER_START_GAME",
        STOP_GAME = "BUG_BLASTER_STOP_GAME",
    }

    export interface LevelConfig {
        scale: number;
        difficulty: number; // 末尾不打乱的组数，每组三张，至少保留一组。
        iconIds: number[]; // 每个编号代表三张同图标的牌，重复出现表示多组。
    }

    export interface cardItemData{
        count: number,
        childs: number[]
    }
}
