import { _decorator, Node } from 'cc';
import { Path } from '../../Common/Tea/decorators/tea.decorators';
import GameItem from '../../Common/Tea/UI/GameItem';
import { GameMapper } from '../../Common/Tea/UI/GameMapper';
import { SCREEN_TYPE } from '../../Common/Tea/UI/UIPage';
const { ccclass } = _decorator;

@ccclass('PawAlley')
@GameMapper('PawAlley', 'main', SCREEN_TYPE.PORTRAIT)
export class PawAlley extends GameItem {
    @Path('base')
    base: Node = null;

    onMount(): void {
    }

    onShow(): void {
    }

    onInit(): void {
        this.base.active = true;
    }

    onHide(): void {
        this.base.active = false;
    }
}
