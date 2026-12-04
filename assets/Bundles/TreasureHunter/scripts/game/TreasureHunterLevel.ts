import { _decorator, Component, Node } from 'cc';
import { TreasureHunterLevelItem } from './TreasureHunterLevelItem';
const { ccclass, property } = _decorator;

@ccclass('TreasureHunterLevel')
export class TreasureHunterLevel extends Component {
    _config: TreasureHunterLevelItem = null;
    init(config: TreasureHunterLevelItem){
        this._config = config;
    }
}