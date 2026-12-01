
export interface MineralItem {
    weight: number,
    value: number,
    checkCb?: (mineralItem: MineralItem) => MineralItem,
    succCb?: (mineralItem: MineralItem) => void,
}