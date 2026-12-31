export namespace PawParadeGlobalContext {
    export const LEVEL_COUNT = 30;
    export const HIDE_DIRECTION_KEY = 'PawParadeHideDirection';

    // 暂用效果图中的进度，尚未接入关卡存档。
    export const progress = { clearedLevels: 5 };

    export function currentLevel(): number {
        return Math.min(progress.clearedLevels + 1, LEVEL_COUNT);
    }

    export enum EventMsg {
        /** 参数为关卡编号，从 1 开始。 */
        START_GAME = 'PAW_PARADE_START_GAME',
        GO_HOME = 'PAW_PARADE_GO_HOME',
        GO_LEVELS = 'PAW_PARADE_GO_LEVELS',
        /** 参数依次为最高连击、奖励金币。 */
        LEVEL_WON = 'PAW_PARADE_LEVEL_WON',
        /** 参数依次为最高连击、剩余萌宠数量。 */
        LEVEL_FAILED = 'PAW_PARADE_LEVEL_FAILED',
    }
}
