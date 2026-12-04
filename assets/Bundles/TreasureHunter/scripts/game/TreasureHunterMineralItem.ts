
export interface TreasureHunterMineralItem {
    weight: number,
    value: number,
    awaitTime?: number,
    checkCb?: (mineralItem: TreasureHunterMineralItem) => TreasureHunterMineralItem,
    succCb?: (mineralItem: TreasureHunterMineralItem) => void,
}