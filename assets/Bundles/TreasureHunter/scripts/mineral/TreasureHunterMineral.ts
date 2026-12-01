import { _decorator, Component, Node } from 'cc';
import { MineralItem } from './MineralItem';
const { ccclass, property } = _decorator;

@ccclass('TreasureHunterMineral')
export class TreasureHunterMineral extends Component implements MineralItem{
    id: string;
    weight: number;
    value: number = 1;
    
    get speedMult(){
        return 1.0 / this.weight;
    }
}