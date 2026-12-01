
export interface MineralItem {
    weight: number,
    value: number,
    awaitTime?: number,
    checkCb?: (mineralItem: MineralItem) => MineralItem,
    succCb?: (mineralItem: MineralItem) => void,
}